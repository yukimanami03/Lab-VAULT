import React, { useMemo, useState } from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  History,
  Layers,
  LayoutGrid,
  List,
  LogOut,
  MapPin,
  Menu,
  Package,
  Plus,
  Search,
  ShieldAlert,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useLab } from '../context/LabContext';
import { addDays, EQUIPMENT_CATEGORIES, getDaysOverdue } from '../data/seedData';
import { studentPortalStyles as s } from '../styles/StudentPortal.styles';
import { BorrowRequest, Equipment, EquipmentCategory, RequestStatus } from '../types/lab';
import { EquipmentThumbnail } from './EquipmentThumbnail';
import { ConfirmDialog } from './ConfirmDialog';
import { PaginationBar } from './PaginationBar';
import { ConditionLabel, RequestStatusLabel } from './StatusLabel';
import { validateMeaningfulText } from '../utils/validation';
import DEPT_LOGO_PATH from '../assets/images/CS_logo_01db0e1e.png';

type StudentTab = 'catalog' | 'requests' | 'history';
type CatalogViewMode = 'grid' | 'table';

interface PendingStudentConfirm {
  title: string;
  message: string;
  details?: { label: string; value: string }[];
  confirmLabel: string;
  variant?: 'primary' | 'danger' | 'warning';
  action: () => Promise<void>;
}

const STUDENT_PAGE_SIZE = 10;

function RequestLifecycleStepper({ status }: { status: BorrowRequest['status'] }) {
  const steps = ['Submitted', 'Approved', 'Borrowed', 'Returned'] as const;
  let activeIndex = 0;
  if (status === 'Approved') activeIndex = 1;
  if (status === 'Borrowed' || status === 'Overdue') activeIndex = 2;
  if (status === 'Returned') activeIndex = 3;
  const isRejected = status === 'Rejected' || status === 'Cancelled';
  const isOverdue = status === 'Overdue';

  if (isRejected) {
    return (
      <div className={s.stepperRejectedWrap}>
        <span className={s.stepperRejectedText}>
          {status === 'Cancelled' ? 'Request cancelled' : 'Declined during review'}
        </span>
      </div>
    );
  }

  return (
    <div className={s.stepperGrid}>
      {steps.map((label, idx) => {
        const done = idx <= activeIndex;
        const overdueStep = isOverdue && idx === 2;
        return (
          <div key={label} className={s.stepperStep}>
            <div className={s.stepperBar(overdueStep, done)} />
            <p className={s.stepperLabel(overdueStep, done)}>
              {overdueStep ? 'Overdue' : label}
            </p>
          </div>
        );
      })}
    </div>
  );
}

export function StudentPortal() {
  const {
    todayStr,
    currentStudent,
    equipment,
    requests,
    waitlist,
    notify,
    logout,
    submitBorrowRequest,
    cancelPendingRequest,
    joinWaitlist,
    leaveWaitlist,
  } = useLab();

  const [activeTab, setActiveTab] = useState<StudentTab>('catalog');
  const [catalogView, setCatalogView] = useState<CatalogViewMode>('grid');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | EquipmentCategory>('All');
  const [catalogPage, setCatalogPage] = useState(1);

  const [statusFilter, setStatusFilter] = useState<'All' | RequestStatus>('All');
  const [reqPage, setReqPage] = useState(1);
  const [historyPage, setHistoryPage] = useState(1);

  const [detailItem, setDetailItem] = useState<Equipment | null>(null);

  const [borrowModalOpen, setBorrowModalOpen] = useState(false);
  const [borrowEqId, setBorrowEqId] = useState('');
  const [borrowQty, setBorrowQty] = useState(1);
  const [borrowDate, setBorrowDate] = useState(todayStr);
  const [returnDate, setReturnDate] = useState(addDays(new Date(), 3));
  const [borrowPurpose, setBorrowPurpose] = useState('');

  const [waitlistModalItem, setWaitlistModalItem] = useState<Equipment | null>(null);

  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [confirmState, setConfirmState] = useState<PendingStudentConfirm | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  if (!currentStudent) return null;

  const myRequests = useMemo(
    () => requests.filter((r) => r.studentId === currentStudent.studentId),
    [requests, currentStudent.studentId]
  );

  const myActiveRequests = useMemo(
    () =>
      myRequests.filter((r) =>
        ['Pending', 'Approved', 'Borrowed', 'Overdue'].includes(r.status)
      ),
    [myRequests]
  );

  const myOverdueRequests = useMemo(
    () => myRequests.filter((r) => r.status === 'Overdue'),
    [myRequests]
  );

  const myPendingCount = useMemo(
    () => myRequests.filter((r) => r.status === 'Pending').length,
    [myRequests]
  );

  const myBorrowedCount = useMemo(
    () => myRequests.filter((r) => r.status === 'Borrowed' || r.status === 'Overdue').length,
    [myRequests]
  );

  const myWaitlist = useMemo(
    () => waitlist.filter((w) => w.studentId === currentStudent.studentId),
    [waitlist, currentStudent.studentId]
  );

  const myHistory = useMemo(
    () =>
      myRequests.filter((r) =>
        ['Returned', 'Rejected', 'Cancelled', 'Overdue', 'Borrowed'].includes(r.status)
      ),
    [myRequests]
  );

  const borrowableEquipment = useMemo(
    () => equipment.filter((e) => ['Good', 'Fair'].includes(e.condition) && e.availableQuantity > 0),
    [equipment]
  );

  const availableCategories = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const cat of [...EQUIPMENT_CATEGORIES, ...equipment.map((e) => e.category)]) {
      const clean = cat.trim();
      if (!clean) continue;
      const key = clean.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        list.push(clean);
      }
    }
    return list;
  }, [equipment]);

  const filteredEquipment = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return equipment.filter((item) => {
      const matchCat =
        selectedCategory === 'All' ||
        item.category.toLowerCase() === selectedCategory.toLowerCase();
      const matchQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.assetCode.toLowerCase().includes(q) ||
        item.specs.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [equipment, searchQuery, selectedCategory]);

  const catalogPageSize = catalogView === 'grid' ? 9 : STUDENT_PAGE_SIZE;

  const paginatedEquipment = useMemo(() => {
    const totalPages = Math.max(1, Math.ceil(filteredEquipment.length / catalogPageSize));
    const safePage = Math.min(catalogPage, totalPages);
    const start = (safePage - 1) * catalogPageSize;
    return filteredEquipment.slice(start, start + catalogPageSize);
  }, [filteredEquipment, catalogPage, catalogPageSize]);

  const filteredMyRequests = useMemo(() => {
    if (statusFilter === 'All') return myRequests;
    return myRequests.filter((r) => r.status === statusFilter);
  }, [myRequests, statusFilter]);

  const paginatedMyRequests = useMemo(() => {
    const totalPages = Math.max(1, Math.ceil(filteredMyRequests.length / STUDENT_PAGE_SIZE));
    const safePage = Math.min(reqPage, totalPages);
    const start = (safePage - 1) * STUDENT_PAGE_SIZE;
    return filteredMyRequests.slice(start, start + STUDENT_PAGE_SIZE);
  }, [filteredMyRequests, reqPage]);

  const paginatedHistory = useMemo(() => {
    const totalPages = Math.max(1, Math.ceil(myHistory.length / STUDENT_PAGE_SIZE));
    const safePage = Math.min(historyPage, totalPages);
    const start = (safePage - 1) * STUDENT_PAGE_SIZE;
    return myHistory.slice(start, start + STUDENT_PAGE_SIZE);
  }, [myHistory, historyPage]);

  const selectedBorrowEquipment = useMemo(
    () => equipment.find((e) => e.id === borrowEqId) ?? null,
    [equipment, borrowEqId]
  );

  const pushNotice = (type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    notify(type, text);
  };

  const runConfirmed = async () => {
    if (!confirmState) return;
    setConfirmBusy(true);
    try {
      await confirmState.action();
    } finally {
      setConfirmBusy(false);
      setConfirmState(null);
    }
  };

  const openBorrowModal = (eq?: Equipment) => {
    const target = eq ?? borrowableEquipment[0];
    if (!target) {
      pushNotice('error', 'No borrowable equipment currently in stock.');
      return;
    }
    setDetailItem(null);
    setBorrowEqId(target.id);
    setBorrowQty(1);
    setBorrowDate(todayStr);
    setReturnDate(addDays(new Date(), 3));
    setBorrowPurpose('');
    setBorrowModalOpen(true);
  };

  const openWaitlistModal = (eq: Equipment) => {
    setDetailItem(null);
    setWaitlistModalItem(eq);
  };

  const handleSubmitBorrow = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBorrowEquipment) {
      pushNotice('error', 'Please select an equipment item.');
      return;
    }
    if (!borrowDate || borrowDate < todayStr) {
      pushNotice('error', 'Borrow date cannot be in the past.');
      return;
    }
    if (!returnDate || returnDate < borrowDate) {
      pushNotice('error', 'Return date must be on or after the borrow date.');
      return;
    }
    const purposeCheck = validateMeaningfulText(borrowPurpose, 'Borrow Purpose', 5, 255);
    if (!purposeCheck.valid) {
      pushNotice('error', purposeCheck.message || 'Please enter a valid coursework or lab purpose.');
      return;
    }

    const cleanPurpose = borrowPurpose.trim().replace(/\s+/g, ' ');
    setConfirmState({
      title: 'Confirm Borrow Request',
      message: 'Submit this equipment borrow request for Lab Custodian review?',
      details: [
        { label: 'Equipment', value: selectedBorrowEquipment.name },
        { label: 'Quantity', value: `${borrowQty} unit(s)` },
        { label: 'Schedule', value: `${borrowDate} → ${returnDate}` },
        { label: 'Purpose', value: cleanPurpose },
      ],
      confirmLabel: 'Submit Request',
      action: async () => {
        const res = await submitBorrowRequest({
          equipmentId: borrowEqId,
          quantity: borrowQty,
          borrowDate,
          returnDate,
          purpose: cleanPurpose,
        });
        pushNotice(res.ok ? 'success' : 'error', res.message);
        if (res.ok) {
          setBorrowModalOpen(false);
          setActiveTab('requests');
        }
      },
    });
  };

  const handleSubmitWaitlist = (e: React.FormEvent) => {
    e.preventDefault();
    if (!waitlistModalItem) return;

    const targetItem = waitlistModalItem;
    setConfirmState({
      title: 'Confirm Waitlist Entry',
      message: 'Join the priority queue to be notified when this equipment becomes available?',
      details: [
        { label: 'Equipment', value: targetItem.name },
      ],
      confirmLabel: 'Join Waitlist',
      action: async () => {
        const res = await joinWaitlist({
          equipmentId: targetItem.id,
        });
        pushNotice(res.ok ? 'success' : 'error', res.message);
        if (res.ok) {
          setWaitlistModalItem(null);
          setActiveTab('requests');
        }
      },
    });
  };

  const requestCancelPending = (req: BorrowRequest) => {
    setConfirmState({
      title: 'Cancel Borrow Request',
      message: 'Are you sure you want to cancel this pending borrow request?',
      details: [
        { label: 'Request ID', value: req.id },
        { label: 'Equipment', value: `${req.quantity}× ${req.equipmentName}` },
        { label: 'Dates', value: `${req.borrowDate} → ${req.returnDate}` },
      ],
      confirmLabel: 'Cancel Request',
      variant: 'danger',
      action: async () => {
        const res = await cancelPendingRequest(req.id);
        pushNotice(res.ok ? 'success' : 'error', res.message);
      },
    });
  };

  const requestLeaveWaitlist = (entryId: string, equipmentName: string) => {
    setConfirmState({
      title: 'Leave Equipment Waitlist',
      message: 'Remove yourself from the waitlist queue for this equipment?',
      details: [{ label: 'Equipment', value: equipmentName }],
      confirmLabel: 'Leave Waitlist',
      variant: 'warning',
      action: async () => {
        const res = await leaveWaitlist(entryId);
        pushNotice(res.ok ? 'success' : 'error', res.message);
      },
    });
  };

  const requestStudentLogout = () => {
    setConfirmState({
      title: 'Confirm Logout',
      message: 'Sign out of the LabVault Student Portal?',
      details: [
        { label: 'Student', value: `${currentStudent.fullName} (${currentStudent.studentId})` },
      ],
      confirmLabel: 'Logout',
      variant: 'warning',
      action: async () => {
        await logout();
      },
    });
  };

  const navItems: { id: StudentTab; label: string; icon: React.ReactNode; count?: number }[] = [
    { id: 'catalog', label: 'Equipment Catalog', icon: <Package className={s.navIcon} /> },
    {
      id: 'requests',
      label: 'My Requests',
      icon: <Layers className={s.navIcon} />,
      count: myActiveRequests.length,
    },
    { id: 'history', label: 'Borrow History', icon: <History className={s.navIcon} /> },
  ];

  const tabTitles: Record<StudentTab, string> = {
    catalog: 'Equipment Catalog',
    requests: 'My Requests & Waitlist',
    history: 'Borrow History',
  };

  return (
    <div className={s.page}>
      {mobileMenuOpen && (
        <div className={s.mobileBackdrop} onClick={() => setMobileMenuOpen(false)} />
      )}

      <aside className={s.sidebar(mobileMenuOpen)}>
        <div>
          <div className={s.sidebarHeader}>
            <div className={s.sidebarBrand}>
              <img
                src={DEPT_LOGO_PATH}
                alt="WMSU - ESU Pagadian Department of Computer Science Logo"
                referrerPolicy="no-referrer"
                className={s.sidebarLogo}
              />
              <div className={s.sidebarTitleWrap}>
                <span className={s.sidebarTitle}>LabVault</span>
                <span className={s.sidebarSubtitle}>WMSU - ESU Pagadian · Computer Science</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className={s.sidebarCloseBtn}
              aria-label="Close navigation"
            >
              <X className={s.icon4} />
            </button>
          </div>

          <div className={s.navSection}>
            <p className={s.navSectionLabel}>Student Portal</p>
            <nav className={s.navList}>
              {navItems.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={s.navButton(isActive)}
                  >
                    <span className={s.navButtonLeft}>
                      {item.icon}
                      <span>{item.label}</span>
                    </span>
                    {typeof item.count === 'number' && item.count > 0 && (
                      <span className={s.navCount(isActive)}>{item.count}</span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        <div className={s.sidebarFooter}>
          <div className={s.accountCard}>
            <p className={s.accountName}>{currentStudent.fullName}</p>
            <p className={s.accountMeta}>
              {currentStudent.studentId} · {currentStudent.courseYear}
            </p>
          </div>
          <button type="button" onClick={requestStudentLogout} className={s.logoutBtn}>
            <LogOut className={s.icon35} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <div className={s.contentCol}>
        <header className={s.topHeader}>
          <div className={s.topHeaderLeft}>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className={s.mobileMenuBtn}
              aria-label="Open navigation"
            >
              <Menu className={s.icon4} />
            </button>
            <div className={s.breadcrumbWrap}>
              <span className={s.breadcrumbRole}>Student</span>
              <span className={s.breadcrumbSep}>/</span>
              <h1 className={s.breadcrumbTitle}>{tabTitles[activeTab]}</h1>
            </div>
          </div>

          <div className={s.topHeaderRight}>
            <span className={s.dateBadge}>
              <Calendar className={s.icon35} />
              {todayStr}
            </span>
            <button
              type="button"
              disabled={currentStudent.isBlocked}
              onClick={() => openBorrowModal()}
              className={s.requestBorrowTopBtn}
            >
              <Plus className={s.icon35} />
              <span>Request Borrow</span>
            </button>
          </div>
        </header>

        <main className={s.main}>
          {currentStudent.isBlocked && (
            <div role="alert" className={s.blockedAlert}>
              <ShieldAlert className={s.alertIconRed} />
              <div>
                <h2 className={s.alertTitleRed}>Borrowing Privileges Blocked</h2>
                <p className={s.alertTextRed}>
                  {currentStudent.blockedReason ||
                    'Your account has been restricted by the Lab Administrator due to an overdue item.'}{' '}
                  Please return outstanding equipment and coordinate with the Lab Custodian to lift this block.
                </p>
              </div>
            </div>
          )}

          {myOverdueRequests.length > 0 && (
            <div role="alert" className={s.overdueAlert}>
              <div className={s.overdueAlertLeft}>
                <AlertOctagon className={s.alertIconRed} />
                <div>
                  <h2 className={s.alertTitleRed}>
                    Overdue Equipment Detected ({myOverdueRequests.length})
                  </h2>
                  <p className={s.alertTextRed}>
                    You have borrowed equipment past its scheduled return date. Return it immediately to avoid account blocking.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveTab('requests');
                  setStatusFilter('Overdue');
                }}
                className={s.overdueAlertBtn}
              >
                View Overdue Items
              </button>
            </div>
          )}

          <AnimatePresence>
            {toast && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.15 }}
                className={s.toast(toast.type)}
              >
                <span className={s.toastContent}>
                  {toast.type === 'success' && <CheckCircle2 className={s.toastIconSuccess} />}
                  <span>{toast.text}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setToast(null)}
                  className={s.toastDismissBtn}
                  aria-label="Dismiss notification"
                >
                  <X className={s.icon35} />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {activeTab === 'catalog' && (
            <motion.section
              key="tab-catalog"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className={s.sectionStack}
            >
              <div className={s.heroCard}>
                <div className={s.heroInner}>
                  <div className={s.heroTextCol}>
                    <p className={s.heroEyebrow}>
                      WMSU - ESU Pagadian · Department of Computer Science Laboratory
                    </p>
                    <h2 className={s.heroHeading}>
                      Welcome back, {currentStudent.fullName}
                    </h2>
                    <p className={s.heroDesc}>
                      Browse available lab hardware, inspect full equipment specifications, request units for your coursework, or join the waitlist when stock hits zero.
                    </p>
                  </div>

                  <div className={s.heroStatsGrid}>
                    <button
                      type="button"
                      onClick={() => setActiveTab('requests')}
                      className={s.heroStatBtn}
                    >
                      <p className={s.heroStatLabel}>Active Borrows</p>
                      <p className={s.heroStatValueWhite}>{myBorrowedCount}</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('requests');
                        setStatusFilter('Pending');
                      }}
                      className={s.heroStatBtn}
                    >
                      <p className={s.heroStatLabel}>Pending</p>
                      <p className={s.heroStatValueAmber}>{myPendingCount}</p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('requests')}
                      className={s.heroStatBtn}
                    >
                      <p className={s.heroStatLabel}>Waitlist</p>
                      <p className={s.heroStatValueSage}>{myWaitlist.length}</p>
                    </button>
                  </div>
                </div>
              </div>

              <div className={s.filterCard}>
                <div className={s.filterTopRow}>
                  <div className={s.searchWrap}>
                    <Search className={s.searchIcon} />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setCatalogPage(1);
                      }}
                      placeholder="Search equipment by name, asset code, or specs..."
                      className={s.searchInput}
                    />
                  </div>
                  <div className={s.filterRightControls}>
                    <p className={s.showingCount}>
                      Showing <span className={s.showingCountStrong}>{filteredEquipment.length}</span> of{' '}
                      {equipment.length} items
                    </p>
                    <div className={s.viewToggleWrap}>
                      <button
                        type="button"
                        onClick={() => {
                          setCatalogView('grid');
                          setCatalogPage(1);
                        }}
                        className={s.viewToggleBtn(catalogView === 'grid')}
                      >
                        <LayoutGrid className={s.icon35} />
                        <span>Grid</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCatalogView('table');
                          setCatalogPage(1);
                        }}
                        className={s.viewToggleBtn(catalogView === 'table')}
                      >
                        <List className={s.icon35} />
                        <span>Table</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div className={s.chipRow}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('All');
                      setCatalogPage(1);
                    }}
                    className={s.chipBtn(selectedCategory === 'All')}
                  >
                    All Categories
                  </button>
                  {availableCategories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setSelectedCategory(cat);
                        setCatalogPage(1);
                      }}
                      className={s.chipBtn(selectedCategory === cat)}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {filteredEquipment.length === 0 ? (
                <div className={s.emptyCard}>
                  <p className={s.emptyTitle}>No matching equipment found</p>
                  <p className={s.emptyDesc}>
                    Try clearing your search query or switching category filters.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedCategory('All');
                      setCatalogPage(1);
                    }}
                    className={s.emptyResetBtn}
                  >
                    Reset Filters
                  </button>
                </div>
              ) : catalogView === 'grid' ? (
                <div className={s.sectionStackCompact}>
                  <div className={s.gridWrap}>
                    {paginatedEquipment.map((item) => {
                      const onWaitlist = myWaitlist.find((w) => w.equipmentId === item.id);
                      const isDamaged = item.condition === 'Damaged';
                      const isRepair = item.condition === 'Under Repair';
                      const unborrowable = isDamaged || isRepair;
                      const outOfStock = item.availableQuantity === 0;
                      const stockPct =
                        item.totalQuantity > 0
                          ? Math.round((item.availableQuantity / item.totalQuantity) * 100)
                          : 0;

                      return (
                        <article key={item.id} className={s.eqCard(isDamaged)}>
                          <div>
                            <button
                              type="button"
                              onClick={() => setDetailItem(item)}
                              className={s.eqThumbBtn}
                            >
                              <EquipmentThumbnail
                                category={item.category}
                                name={item.name}
                                imageUrl={item.imageUrl}
                                className={s.eqThumbImg}
                              />
                              <div className={s.eqThumbBadge}>
                                <ConditionLabel condition={item.condition} />
                              </div>
                            </button>

                            <div className={s.eqCardBody}>
                              <p className={s.eqMeta}>
                                <span className="font-mono">{item.assetCode}</span>
                                <span className={s.eqMetaDot} aria-hidden="true">·</span>
                                <span>{item.category}</span>
                              </p>
                              <button
                                type="button"
                                onClick={() => setDetailItem(item)}
                                className={s.eqTitleBtn}
                              >
                                {item.name}
                              </button>
                              <p className={s.eqSpecs}>{item.specs}</p>
                              <p className={s.eqLocation}>
                                <MapPin className={s.eqLocationIcon} />
                                <span>{item.location}</span>
                              </p>
                            </div>
                          </div>

                          <div className={s.eqFooter}>
                            <div>
                              <div className={s.stockHeader}>
                                <span className={s.stockLabel}>Available Stock</span>
                                <span className={s.stockValue}>
                                  {item.availableQuantity} / {item.totalQuantity} units
                                </span>
                              </div>
                              <div className={s.stockTrack}>
                                <div
                                  className={s.stockFill(unborrowable, outOfStock)}
                                  style={{ width: `${unborrowable ? 100 : stockPct}%` }}
                                />
                              </div>
                            </div>

                            <div className={s.eqActionRow}>
                              <button
                                type="button"
                                onClick={() => setDetailItem(item)}
                                aria-label={`Inspect ${item.name}`}
                                className={s.inspectBtn}
                              >
                                <Eye className={s.icon4} />
                              </button>

                              {unborrowable ? (
                                <button type="button" disabled className={s.unborrowableBtn}>
                                  <AlertTriangle className={s.icon35} />
                                  <span>
                                    {isDamaged ? 'Damaged · Cannot Borrow' : 'Under Repair'}
                                  </span>
                                </button>
                              ) : outOfStock ? (
                                onWaitlist ? (
                                  <div className={s.onWaitlistBox}>
                                    <Clock className={s.icon35} />
                                    <span>On Waitlist ({onWaitlist.status})</span>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={currentStudent.isBlocked}
                                    onClick={() => openWaitlistModal(item)}
                                    className={s.joinWaitlistBtn}
                                  >
                                    Join Waitlist (0 Left)
                                  </button>
                                )
                              ) : (
                                <button
                                  type="button"
                                  disabled={currentStudent.isBlocked}
                                  onClick={() => openBorrowModal(item)}
                                  className={s.borrowCardBtn}
                                >
                                  Request to Borrow
                                </button>
                              )}
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                  <div className={s.tableCardShadow}>
                    <PaginationBar
                      currentPage={catalogPage}
                      totalItems={filteredEquipment.length}
                      pageSize={catalogPageSize}
                      onPageChange={setCatalogPage}
                      itemLabel="equipment items"
                    />
                  </div>
                </div>
              ) : (
                <div className={s.tableCardShadow}>
                  <div className={s.tableScroll}>
                    <table className={s.table}>
                      <thead>
                        <tr className={s.theadRow}>
                          <th className={s.th}>Equipment</th>
                          <th className={s.th}>Category</th>
                          <th className={s.th}>Condition</th>
                          <th className={s.thRight}>Available Qty</th>
                          <th className={s.thRight}>Action</th>
                        </tr>
                      </thead>
                      <tbody className={s.tbody}>
                        {paginatedEquipment.map((item) => {
                          const onWaitlist = myWaitlist.find((w) => w.equipmentId === item.id);
                          const isDamaged = item.condition === 'Damaged';
                          const isRepair = item.condition === 'Under Repair';
                          const unborrowable = isDamaged || isRepair;
                          const outOfStock = item.availableQuantity === 0;

                          return (
                            <tr key={item.id} className={s.catalogRow(isDamaged)}>
                              <td className={s.tdCompact}>
                                <button
                                  type="button"
                                  onClick={() => setDetailItem(item)}
                                  className={s.tableItemBtn}
                                >
                                  <EquipmentThumbnail
                                    category={item.category}
                                    name={item.name}
                                    imageUrl={item.imageUrl}
                                    className={s.tableItemThumb}
                                  />
                                  <div>
                                    <div className={s.tableItemTitle}>{item.name}</div>
                                    <div className={s.tableItemMeta}>
                                      <span className={s.tableItemCode}>{item.assetCode}</span>
                                      <span className="mx-1.5" aria-hidden="true">·</span>
                                      <span>{item.location}</span>
                                    </div>
                                  </div>
                                </button>
                              </td>
                              <td className={s.tdCompactCat}>{item.category}</td>
                              <td className={s.tdCompactNowrap}>
                                <ConditionLabel condition={item.condition} />
                              </td>
                              <td className={s.tdCompactQty}>
                                <span className={s.tableQtyValue(unborrowable, outOfStock)}>
                                  {item.availableQuantity}
                                </span>
                                <span className={s.tableQtyTotal}> / {item.totalQuantity}</span>
                              </td>
                              <td className={s.tdCompactAction}>
                                {unborrowable ? (
                                  <span className={s.tableUnborrowableBadge}>
                                    <AlertTriangle className={s.icon4Red} />
                                    <span>
                                      {isDamaged ? 'Damaged · Cannot Borrow' : 'Under Repair'}
                                    </span>
                                  </span>
                                ) : outOfStock ? (
                                  onWaitlist ? (
                                    <span className={s.tableWaitlistBadge}>
                                      <Clock className={s.icon35} />
                                      <span>On Waitlist</span>
                                    </span>
                                  ) : (
                                    <button
                                      type="button"
                                      disabled={currentStudent.isBlocked}
                                      onClick={() => openWaitlistModal(item)}
                                      className={s.tableJoinWaitlistBtn}
                                    >
                                      Join Waitlist
                                    </button>
                                  )
                                ) : (
                                  <button
                                    type="button"
                                    disabled={currentStudent.isBlocked}
                                    onClick={() => openBorrowModal(item)}
                                    className={s.tableBorrowBtn}
                                  >
                                    Request Borrow
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  <PaginationBar
                    currentPage={catalogPage}
                    totalItems={filteredEquipment.length}
                    pageSize={catalogPageSize}
                    onPageChange={setCatalogPage}
                    itemLabel="equipment items"
                  />
                </div>
              )}
            </motion.section>
          )}

          {activeTab === 'requests' && (
            <motion.section
              key="tab-requests"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className={s.sectionStack}
            >
              {myActiveRequests.length > 0 && (
                <div className={s.activeSection}>
                  <h2 className={s.tableCardTitle}>
                    Active Request Progress ({myActiveRequests.length})
                  </h2>
                  <div className={s.activeGrid}>
                    {myActiveRequests.map((req) => {
                      const daysLate =
                        req.status === 'Overdue' ? getDaysOverdue(req.returnDate, todayStr) : 0;
                      return (
                        <div key={req.id} className={s.activeCard(req.status === 'Overdue')}>
                          <div className={s.activeCardTop}>
                            <div className={s.activeCardLeft}>
                              <EquipmentThumbnail
                                category={req.equipmentCategory}
                                name={req.equipmentName}
                                imageUrl={
                                  equipment.find((eq) => eq.id === req.equipmentId)?.imageUrl
                                }
                                className={s.activeCardThumb}
                              />
                              <div className="min-w-0">
                                <p className={s.activeCardId}>
                                  {req.id} · Qty {req.quantity}
                                </p>
                                <h3 className={s.activeCardTitle}>{req.equipmentName}</h3>
                              </div>
                            </div>
                            <RequestStatusLabel status={req.status} />
                          </div>

                          <RequestLifecycleStepper status={req.status} />

                          <div className={s.activeCardDates}>
                            <span>
                              {req.borrowDate} → {req.returnDate}
                            </span>
                            {req.status === 'Overdue' && (
                              <span className={s.activeCardOverdue}>{daysLate}d overdue</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className={s.statusFilterCard}>
                <div className={s.chipRow}>
                  {(
                    ['All', 'Pending', 'Approved', 'Borrowed', 'Overdue', 'Returned', 'Rejected', 'Cancelled'] as const
                  ).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => {
                        setStatusFilter(st);
                        setReqPage(1);
                      }}
                      className={s.chipBtn(statusFilter === st)}
                    >
                      {st}
                    </button>
                  ))}
                </div>
                <span className={s.requestCountText}>
                  {filteredMyRequests.length} request{filteredMyRequests.length === 1 ? '' : 's'}
                </span>
              </div>

              <div className={s.tableCard}>
                {filteredMyRequests.length === 0 ? (
                  <div className={s.emptyCard}>
                    <p className={s.emptyTitle}>No requests in this view</p>
                    <p className={s.emptyDesc}>
                      Submit a new borrow request from the Equipment Catalog to track approvals here.
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveTab('catalog')}
                      className={s.emptyPrimaryBtn}
                    >
                      Browse Equipment
                    </button>
                  </div>
                ) : (
                  <>
                    <div className={s.tableScroll}>
                      <table className={s.table}>
                        <thead>
                          <tr className={s.theadRow}>
                            <th className={s.th}>Request ID</th>
                            <th className={s.th}>Equipment</th>
                            <th className={s.thRight}>Qty</th>
                            <th className={s.th}>Borrow – Return</th>
                            <th className={s.th}>Purpose</th>
                            <th className={s.th}>Status</th>
                            <th className={s.thRight}>Action</th>
                          </tr>
                        </thead>
                        <tbody className={s.tbody}>
                          {paginatedMyRequests.map((req) => {
                            const daysLate =
                              req.status === 'Overdue' ? getDaysOverdue(req.returnDate, todayStr) : 0;
                            return (
                              <tr key={req.id} className={s.requestRow(req.status === 'Overdue')}>
                                <td className={s.tdId}>{req.id}</td>
                                <td className={s.tdCell}>
                                  <div className={s.tdTitle}>{req.equipmentName}</div>
                                  <div className={s.tdSub}>{req.equipmentCategory}</div>
                                </td>
                                <td className={s.tdQty}>{req.quantity}</td>
                                <td className={s.tdDate}>
                                  <div>
                                    {req.borrowDate} → {req.returnDate}
                                  </div>
                                  {req.status === 'Overdue' && (
                                    <div className={s.tdOverdueText}>
                                      {daysLate} day{daysLate === 1 ? '' : 's'} overdue
                                    </div>
                                  )}
                                </td>
                                <td className={s.tdPurpose}>
                                  <p className={s.tdPurposeLine}>{req.purpose}</p>
                                  {req.adminNote && (
                                    <p className={s.tdAdminNote}>Admin note: {req.adminNote}</p>
                                  )}
                                </td>
                                <td className={s.tdCompactNowrap}>
                                  <RequestStatusLabel status={req.status} />
                                </td>
                                <td className={s.tdActionRight}>
                                  {req.status === 'Pending' ? (
                                    <button
                                      type="button"
                                      onClick={() => requestCancelPending(req)}
                                      className={s.cancelBtn}
                                    >
                                      Cancel
                                    </button>
                                  ) : (
                                    <span className={s.mutedDash}>—</span>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                    <PaginationBar
                      currentPage={reqPage}
                      totalItems={filteredMyRequests.length}
                      pageSize={STUDENT_PAGE_SIZE}
                      onPageChange={setReqPage}
                      itemLabel="requests"
                    />
                  </>
                )}
              </div>

              <div className={s.tableCard}>
                <div className={s.tableCardHeaderFlex}>
                  <div>
                    <h2 className={s.tableCardTitle}>My Waitlist Queue</h2>
                    <p className={s.tableCardSubtitle}>
                      You are automatically notified when zero-stock equipment is returned in Good condition.
                    </p>
                  </div>
                  <span className={s.waitlistCount}>{myWaitlist.length} queued</span>
                </div>
                {myWaitlist.length === 0 ? (
                  <div className={s.waitlistEmpty}>
                    You are not currently on any waitlist. When an equipment item has 0 available stock, click “Join Waitlist” in the catalog.
                  </div>
                ) : (
                  <div className={s.waitlistList}>
                    {myWaitlist.map((entry) => {
                      const eq = equipment.find((e) => e.id === entry.equipmentId);
                      const canBorrowNow = Boolean(
                        eq &&
                          ['Good', 'Fair'].includes(eq.condition) &&
                          eq.availableQuantity > 0
                      );
                      return (
                        <div key={entry.id} className={s.waitlistRow}>
                          <div>
                            <div className={s.waitlistTitleRow}>
                              <span className={s.waitlistTitle}>{entry.equipmentName}</span>
                              <span className={s.waitlistStatus(Boolean(canBorrowNow || entry.status === 'Notified'))}>
                                · {canBorrowNow || entry.isAvailableNow ? 'Available Now' : entry.status}
                              </span>
                            </div>
                            <p className={s.waitlistMeta}>
                              Queue position {entry.position ?? '—'} · Joined {entry.joinedAt}
                            </p>
                          </div>
                          <div className={s.waitlistActions}>
                            {canBorrowNow && eq && !currentStudent.isBlocked && (
                              <button
                                type="button"
                                onClick={() => openBorrowModal(eq)}
                                className={s.waitlistBorrowBtn}
                              >
                                Request Borrow Now
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                requestLeaveWaitlist(entry.id, entry.equipmentName)
                              }
                              className={s.cancelBtn}
                            >
                              Leave Waitlist
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </motion.section>
          )}

          {activeTab === 'history' && (
            <motion.section
              key="tab-history"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className={s.sectionStackCompact}
            >
              <div className={s.historyKpiGrid}>
                <div className={s.historyKpiCard}>
                  <p className={s.historyKpiLabel}>Total Transactions</p>
                  <p className={s.historyKpiDark}>{myRequests.length}</p>
                </div>
                <div className={s.historyKpiCard}>
                  <p className={s.historyKpiLabel}>Returned On Record</p>
                  <p className={s.historyKpiGreen}>
                    {myRequests.filter((r) => r.status === 'Returned').length}
                  </p>
                </div>
                <div className={s.historyKpiCard}>
                  <p className={s.historyKpiLabel}>Overdue / Rejected</p>
                  <p className={s.historyKpiRed}>
                    {
                      myRequests.filter((r) => r.status === 'Overdue' || r.status === 'Rejected')
                        .length
                    }
                  </p>
                </div>
              </div>

              <div className={s.tableCard}>
                <div className={s.tableCardHeader}>
                  <h2 className={s.tableCardTitle}>Complete Borrow History</h2>
                </div>
                {myHistory.length === 0 ? (
                  <div className={s.historyEmpty}>No borrow history recorded yet.</div>
                ) : (
                  <>
                    <div className={s.tableScroll}>
                      <table className={s.table}>
                        <thead>
                          <tr className={s.theadRow}>
                            <th className={s.th}>Ref ID</th>
                            <th className={s.th}>Equipment</th>
                            <th className={s.thRight}>Qty</th>
                            <th className={s.th}>Borrowed</th>
                            <th className={s.th}>Due / Returned</th>
                            <th className={s.th}>Return Condition</th>
                            <th className={s.th}>Status</th>
                          </tr>
                        </thead>
                        <tbody className={s.tbody}>
                          {paginatedHistory.map((req) => (
                            <tr key={req.id} className={s.historyRow(req.status === 'Overdue')}>
                              <td className={s.tdIdPlain}>{req.id}</td>
                              <td className={s.tdCell}>
                                <div className={s.tdTitle}>{req.equipmentName}</div>
                                <div className={s.tdSub}>{req.purpose}</div>
                              </td>
                              <td className={s.tdQty}>{req.quantity}</td>
                              <td className={s.tdDateWrap}>{req.borrowedAt || req.borrowDate}</td>
                              <td className={s.tdDateWrap}>
                                {req.returnedAt ? `Returned ${req.returnedAt}` : `Due ${req.returnDate}`}
                              </td>
                              <td className={s.tdCell}>
                                {req.returnCondition ? (
                                  <ConditionLabel condition={req.returnCondition} />
                                ) : (
                                  <span className={s.mutedDash}>—</span>
                                )}
                              </td>
                              <td className={s.tdCell}>
                                <RequestStatusLabel status={req.status} />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <PaginationBar
                      currentPage={historyPage}
                      totalItems={myHistory.length}
                      pageSize={STUDENT_PAGE_SIZE}
                      onPageChange={setHistoryPage}
                      itemLabel="records"
                    />
                  </>
                )}
              </div>
            </motion.section>
          )}
        </main>
      </div>

      <AnimatePresence>
        {detailItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className={s.modalOverlay}
            role="dialog"
            aria-modal="true"
            onClick={() => setDetailItem(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className={s.detailModalCard}
            >
              <div className={s.detailModalImgWrap}>
                <EquipmentThumbnail
                  category={detailItem.category}
                  name={detailItem.name}
                  imageUrl={detailItem.imageUrl}
                  className={s.detailModalImg}
                />
                <button
                  type="button"
                  onClick={() => setDetailItem(null)}
                  className={s.detailCloseBtn}
                  aria-label="Close detail preview"
                >
                  <X className={s.icon4} />
                </button>
              </div>
              <div className={s.detailBody}>
                <div className={s.detailHeaderRow}>
                  <div>
                    <p className={s.eqMeta}>
                      <span className="font-mono">{detailItem.assetCode}</span>
                      <span className={s.eqMetaDot}>·</span>
                      <span>{detailItem.category}</span>
                    </p>
                    <h2 className={s.detailTitle}>{detailItem.name}</h2>
                  </div>
                  <ConditionLabel condition={detailItem.condition} />
                </div>

                <div className={s.detailSpecsGrid}>
                  <div>
                    <p className={s.detailSpecLabel}>Specifications</p>
                    <p className={s.detailSpecVal}>{detailItem.specs}</p>
                  </div>
                  <div>
                    <p className={s.detailSpecLabel}>Storage Location</p>
                    <p className={s.detailSpecVal}>{detailItem.location}</p>
                  </div>
                  <div>
                    <p className={s.detailSpecLabel}>Available Stock</p>
                    <p className={s.detailSpecMono}>
                      {detailItem.availableQuantity} / {detailItem.totalQuantity} units
                    </p>
                  </div>
                  <div>
                    <p className={s.detailSpecLabel}>Waitlist Queue</p>
                    <p className={s.detailSpecGreen}>
                      {waitlist.filter((w) => w.equipmentId === detailItem.id).length} student(s)
                    </p>
                  </div>
                </div>

                <div className={s.detailFooter}>
                  <button
                    type="button"
                    onClick={() => setDetailItem(null)}
                    className={s.detailCloseTextBtn}
                  >
                    Close
                  </button>
                  {!['Good', 'Fair'].includes(detailItem.condition) ? (
                    <span className={s.detailDisabledBadge}>
                      {detailItem.condition} · Not Borrowable
                    </span>
                  ) : detailItem.availableQuantity === 0 ? (
                    <button
                      type="button"
                      disabled={currentStudent.isBlocked}
                      onClick={() => openWaitlistModal(detailItem)}
                      className={s.detailWaitlistBtn}
                    >
                      Join Waitlist
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={currentStudent.isBlocked}
                      onClick={() => openBorrowModal(detailItem)}
                      className={s.detailBorrowBtn}
                    >
                      Request to Borrow
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {borrowModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className={s.modalOverlay}
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className={s.formModalCard}
            >
              <div className={s.formModalHeader}>
                <h2 className={s.formModalTitle}>Request to Borrow Equipment</h2>
                <button
                  type="button"
                  onClick={() => setBorrowModalOpen(false)}
                  className={s.modalCloseBtn}
                >
                  <X className={s.icon4} />
                </button>
              </div>

              <form onSubmit={handleSubmitBorrow} className={s.modalForm}>
                <div>
                  <label className={s.fieldLabel}>Equipment Item</label>
                  <select
                    value={borrowEqId}
                    onChange={(e) => {
                      setBorrowEqId(e.target.value);
                      setBorrowQty(1);
                    }}
                    required
                    className={s.selectInput}
                  >
                    {borrowableEquipment.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name} ({item.availableQuantity} available · {item.category})
                      </option>
                    ))}
                  </select>
                </div>

                <div className={s.threeColGrid}>
                  <div>
                    <label className={s.fieldLabel}>Quantity</label>
                    <input
                      type="number"
                      min={1}
                      max={selectedBorrowEquipment?.availableQuantity ?? 1}
                      required
                      value={borrowQty}
                      onChange={(e) => setBorrowQty(Number(e.target.value))}
                      className={s.monoInput}
                    />
                    {selectedBorrowEquipment && (
                      <p className={s.fieldHint}>Max: {selectedBorrowEquipment.availableQuantity}</p>
                    )}
                  </div>

                  <div>
                    <label className={s.fieldLabel}>Borrow Date</label>
                    <input
                      type="date"
                      required
                      min={todayStr}
                      value={borrowDate}
                      onChange={(e) => setBorrowDate(e.target.value)}
                      className={s.dateInput}
                    />
                  </div>

                  <div>
                    <label className={s.fieldLabel}>Return Date</label>
                    <input
                      type="date"
                      required
                      min={borrowDate || todayStr}
                      value={returnDate}
                      onChange={(e) => setReturnDate(e.target.value)}
                      className={s.dateInput}
                    />
                  </div>
                </div>

                <div>
                  <label className={s.fieldLabel}>Purpose / Coursework Details</label>
                  <textarea
                    rows={3}
                    required
                    value={borrowPurpose}
                    onChange={(e) => setBorrowPurpose(e.target.value)}
                    placeholder="Specify subject code, lab activity, or project purpose..."
                    className={s.textareaInput}
                  />
                </div>

                <div className={s.modalFooter}>
                  <button
                    type="button"
                    onClick={() => setBorrowModalOpen(false)}
                    className={s.modalCancelBtn}
                  >
                    Cancel
                  </button>
                  <button type="submit" className={s.modalSubmitBtn}>
                    Submit Borrow Request
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {waitlistModalItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className={s.modalOverlay}
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className={s.formModalCard}
            >
              <div className={s.formModalHeader}>
                <div>
                  <h2 className={s.formModalTitle}>Join Equipment Waitlist</h2>
                  <p className={s.formModalSub}>
                    {waitlistModalItem.name} · Currently 0 available
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setWaitlistModalItem(null)}
                  className={s.modalCloseBtn}
                >
                  <X className={s.icon4} />
                </button>
              </div>

              <form onSubmit={handleSubmitWaitlist} className={s.modalForm}>
                <p className={s.formModalSub}>
                  Join the queue for this equipment. You can enter the quantity, dates, and purpose
                  when you submit a borrow request after it becomes available.
                </p>

                <div className={s.modalFooter}>
                  <button
                    type="button"
                    onClick={() => setWaitlistModalItem(null)}
                    className={s.modalCancelBtn}
                  >
                    Cancel
                  </button>
                  <button type="submit" className={s.modalSubmitBtn}>
                    Confirm Waitlist Entry
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title ?? ''}
        message={confirmState?.message ?? ''}
        details={confirmState?.details}
        confirmLabel={confirmState?.confirmLabel}
        variant={confirmState?.variant}
        busy={confirmBusy}
        onConfirm={() => void runConfirmed()}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
}
