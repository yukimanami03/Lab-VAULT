import React, { useMemo, useState } from 'react';
import {
  AlertOctagon,
  BarChart3,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardList,
  Download,
  Edit3,
  Eye,
  EyeOff,
  ImagePlus,
  KeyRound,
  LayoutDashboard,
  LayoutGrid,
  List,
  LogOut,
  Menu,
  Package,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useLab } from '../context/LabContext';
import { getDaysOverdue } from '../data/seedData';
import {
  BorrowRequest,
  Equipment,
  EquipmentCategory,
  EquipmentCondition,
  RequestStatus,
  StudentAccount,
} from '../types/lab';
import { EquipmentThumbnail } from './EquipmentThumbnail';
import { ConfirmDialog } from './ConfirmDialog';
import { PaginationBar } from './PaginationBar';
import { AccountStatusLabel, ConditionLabel, RequestStatusLabel } from './StatusLabel';
import { adminPortalStyles as s } from '../styles/AdminPortal.styles';
import {
  validateAssetCode,
  validateFullName,
  validateMeaningfulText,
  validatePassword,
  validateRoleTitle,
  validateUsername,
} from '../utils/validation';
import DEPT_LOGO_PATH from '../assets/images/CS_logo_01db0e1e.png';

type AdminTab = 'dashboard' | 'requests' | 'overdue' | 'equipment' | 'students' | 'reports' | 'settings';

interface PendingAdminConfirm {
  title: string;
  message: string;
  details?: { label: string; value: string }[];
  confirmLabel: string;
  variant?: 'primary' | 'danger' | 'warning';
  action: () => Promise<void>;
}

const REQUESTS_PAGE_SIZE = 10;
const EQUIPMENT_PAGE_SIZE = 10;
const STUDENTS_PAGE_SIZE = 10;
const LOGS_PAGE_SIZE = 10;

function InventoryRingGauge({
  available,
  borrowed,
  total,
}: {
  available: number;
  borrowed: number;
  total: number;
}) {
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const safeTotal = Math.max(1, total);
  const availFrac = Math.min(1, available / safeTotal);
  const borrowFrac = Math.min(1 - availFrac, borrowed / safeTotal);

  const availLen = availFrac * circumference;
  const borrowLen = borrowFrac * circumference;
  const availPct = Math.round((available / safeTotal) * 100);

  return (
    <div className={s.gaugeWrap}>
      <div className={s.gaugeSvgWrap}>
        <svg viewBox="0 0 100 100" className={s.gaugeSvg}>
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke="#D5E1D2"
            strokeWidth="10"
          />
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke="#315C43"
            strokeWidth="10"
            strokeDasharray={`${availLen} ${circumference}`}
            strokeLinecap="butt"
          />
          <circle
            cx="50"
            cy="50"
            r={radius}
            fill="none"
            stroke="#193B2A"
            strokeWidth="10"
            strokeDasharray={`${borrowLen} ${circumference}`}
            strokeDashoffset={-availLen}
            strokeLinecap="butt"
          />
        </svg>
        <div className={s.gaugeCenter}>
          <span className={s.gaugePercent}>
            {availPct}%
          </span>
          <span className={s.gaugeReady}>Ready</span>
        </div>
      </div>

      <div className={s.gaugeLegendList}>
        <div className={s.gaugeLegendRow}>
          <span className={s.gaugeLegendLabelWrap}>
            <span className={s.gaugeDotAvailable} />
            <span>Available</span>
          </span>
          <span className={s.gaugeLegendValue}>{available}</span>
        </div>
        <div className={s.gaugeLegendRow}>
          <span className={s.gaugeLegendLabelWrap}>
            <span className={s.gaugeDotBorrowed} />
            <span>Borrowed</span>
          </span>
          <span className={s.gaugeLegendValue}>{borrowed}</span>
        </div>
        <div className={s.gaugeLegendRow}>
          <span className={s.gaugeLegendLabelWrap}>
            <span className={s.gaugeDotMaint} />
            <span>Maint. / Other</span>
          </span>
          <span className={s.gaugeLegendValueMuted}>
            {Math.max(0, total - available - borrowed)}
          </span>
        </div>
      </div>
    </div>
  );
}

export function AdminPortal() {
  const {
    todayStr,
    currentAdmin,
    categories,
    students,
    equipment,
    requests,
    waitlist,
    logs,
    notify,
    logout,
    approveRequest,
    rejectRequest,
    markAsBorrowed,
    markAsReturned,
    addEquipment,
    editEquipment,
    deleteEquipment,
    toggleBlockStudent,
    deleteStudent,
    updateAdminProfile,
    updateAdminCredentials,
    runOverdueDetection,
  } = useLab();

  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [confirmState, setConfirmState] = useState<PendingAdminConfirm | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const [reqFilter, setReqFilter] = useState<'All' | 'Waitlist' | RequestStatus>('All');
  const [reqSearch, setReqSearch] = useState('');
  const [reqPage, setReqPage] = useState(1);
  const [overduePage, setOverduePage] = useState(1);
  const [eqSearch, setEqSearch] = useState('');
  const [eqCategoryFilter, setEqCategoryFilter] = useState<'All' | EquipmentCategory>('All');
  const [eqViewMode, setEqViewMode] = useState<'grid' | 'table'>('table');
  const [eqPage, setEqPage] = useState(1);
  const [studentSearch, setStudentSearch] = useState('');
  const [studentPage, setStudentPage] = useState(1);
  const [reportSearch, setReportSearch] = useState('');
  const [reportStatus, setReportStatus] = useState<'All' | RequestStatus>('All');
  const [reportPage, setReportPage] = useState(1);
  const [logPage, setLogPage] = useState(1);

  const [rejectTarget, setRejectTarget] = useState<BorrowRequest | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const [returnTarget, setReturnTarget] = useState<BorrowRequest | null>(null);
  const [returnCondition, setReturnCondition] = useState<EquipmentCondition>('Good');
  const [returnNote, setReturnNote] = useState('');

  const [eqModalOpen, setEqModalOpen] = useState(false);
  const [editingEq, setEditingEq] = useState<Equipment | null>(null);
  const [eqAssetCode, setEqAssetCode] = useState('');
  const [eqName, setEqName] = useState('');
  const [eqCategory, setEqCategory] = useState<EquipmentCategory>('Microcontrollers');
  const [eqSpecs, setEqSpecs] = useState('');
  const [eqTotalQty, setEqTotalQty] = useState(1);
  const [eqAvailQty, setEqAvailQty] = useState(1);
  const [eqCondition, setEqCondition] = useState<EquipmentCondition>('Good');
  const [eqLocation, setEqLocation] = useState('');
  const [eqImageUrl, setEqImageUrl] = useState('');
  const [eqImageError, setEqImageError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Equipment | null>(null);
  const [blockTarget, setBlockTarget] = useState<{
    student: StudentAccount;
    reason?: string;
    overdueCount?: number;
  } | null>(null);
  const [deleteStudentTarget, setDeleteStudentTarget] = useState<{
    student: StudentAccount;
    activeCount: number;
    overdueCount: number;
  } | null>(null);

  const [custFullName, setCustFullName] = useState(currentAdmin?.fullName ?? '');
  const [custTitle, setCustTitle] = useState(currentAdmin?.title ?? '');
  const [custUsername, setCustUsername] = useState(currentAdmin?.username ?? '');

  const [credCurrentPw, setCredCurrentPw] = useState('');
  const [credNewUsername, setCredNewUsername] = useState(currentAdmin?.username ?? '');
  const [credNewPw, setCredNewPw] = useState('');
  const [credConfirmPw, setCredConfirmPw] = useState('');
  const [showCredCurrentPw, setShowCredCurrentPw] = useState(false);
  const [showCredNewPw, setShowCredNewPw] = useState(false);
  const [showCredConfirmPw, setShowCredConfirmPw] = useState(false);

  if (!currentAdmin) return null;

  const kpis = useMemo(() => {
    const totalUnits = equipment.reduce((sum, e) => sum + e.totalQuantity, 0);
    const availableUnits = equipment.reduce(
      (sum, e) => (e.condition === 'Good' ? sum + e.availableQuantity : sum),
      0
    );
    const borrowedUnits = requests
      .filter((r) => r.status === 'Borrowed' || r.status === 'Overdue')
      .reduce((sum, r) => sum + r.quantity, 0);
    const pendingCount = requests.filter((r) => r.status === 'Pending').length;
    const overdueCount = requests.filter((r) => r.status === 'Overdue').length;
    const utilizationPct = totalUnits > 0 ? Math.round((borrowedUnits / totalUnits) * 100) : 0;

    return {
      totalUnits,
      totalItems: equipment.length,
      availableUnits,
      borrowedUnits,
      pendingCount,
      overdueCount,
      utilizationPct,
    };
  }, [equipment, requests]);

  const reportMetrics = useMemo(() => {
    const total = requests.length;
    const returned = requests.filter((r) => r.status === 'Returned').length;
    const rejected = requests.filter((r) => r.status === 'Rejected').length;
    const overdue = requests.filter((r) => r.status === 'Overdue').length;
    const reviewed = total - requests.filter((r) => r.status === 'Pending').length;
    const approvalRate =
      reviewed > 0 ? Math.round(((reviewed - rejected) / reviewed) * 100) : 100;
    return { total, returned, rejected, overdue, approvalRate };
  }, [requests]);

  const availableCategories = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const cat of [...categories, ...equipment.map((e) => e.category)]) {
      const clean = cat.trim();
      if (!clean) continue;
      const key = clean.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        list.push(clean);
      }
    }
    return list;
  }, [categories, equipment]);

  const categoryBreakdown = useMemo(() => {
    return availableCategories.map((cat) => {
      const items = equipment.filter((e) => e.category.toLowerCase() === cat.toLowerCase());
      const total = items.reduce((s, e) => s + e.totalQuantity, 0);
      const avail = items.reduce(
        (s, e) => (e.condition === 'Good' ? s + e.availableQuantity : s),
        0
      );
      const availPct = total > 0 ? Math.round((avail / total) * 100) : 0;
      return {
        category: cat,
        models: items.length,
        total,
        avail,
        availPct,
      };
    });
  }, [availableCategories, equipment]);

  const pendingRequests = useMemo(
    () => requests.filter((r) => r.status === 'Pending'),
    [requests]
  );

  const overdueRequests = useMemo(
    () => requests.filter((r) => r.status === 'Overdue'),
    [requests]
  );

  const filteredRequests = useMemo(() => {
    const q = reqSearch.trim().toLowerCase();
    return requests.filter((r) => {
      const stOk = reqFilter === 'All' || (reqFilter !== 'Waitlist' && r.status === reqFilter);
      const qOk =
        !q ||
        r.id.toLowerCase().includes(q) ||
        r.studentName.toLowerCase().includes(q) ||
        r.studentId.toLowerCase().includes(q) ||
        r.equipmentName.toLowerCase().includes(q);
      return stOk && qOk;
    });
  }, [requests, reqFilter, reqSearch]);

  const filteredWaitlist = useMemo(() => {
    const q = reqSearch.trim().toLowerCase();
    return waitlist.filter(
      (entry) =>
        !q ||
        entry.studentName.toLowerCase().includes(q) ||
        entry.studentId.toLowerCase().includes(q) ||
        entry.equipmentName.toLowerCase().includes(q)
    );
  }, [waitlist, reqSearch]);

  const filteredEquipment = useMemo(() => {
    const q = eqSearch.trim().toLowerCase();
    return equipment.filter((e) => {
      const catOk =
        eqCategoryFilter === 'All' ||
        e.category.toLowerCase() === eqCategoryFilter.toLowerCase();
      const qOk =
        !q ||
        e.name.toLowerCase().includes(q) ||
        e.assetCode.toLowerCase().includes(q) ||
        e.location.toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [equipment, eqSearch, eqCategoryFilter]);

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.studentId.toLowerCase().includes(q) ||
        s.fullName.toLowerCase().includes(q) ||
        s.courseYear.toLowerCase().includes(q)
    );
  }, [students, studentSearch]);

  const filteredReportRequests = useMemo(() => {
    const q = reportSearch.trim().toLowerCase();
    return requests.filter((r) => {
      const stOk = reportStatus === 'All' || r.status === reportStatus;
      const qOk =
        !q ||
        r.id.toLowerCase().includes(q) ||
        r.studentName.toLowerCase().includes(q) ||
        r.studentId.toLowerCase().includes(q) ||
        r.equipmentName.toLowerCase().includes(q);
      return stOk && qOk;
    });
  }, [requests, reportSearch, reportStatus]);

  const paginatedRequests = useMemo(() => {
    const totalPages = Math.max(1, Math.ceil(filteredRequests.length / REQUESTS_PAGE_SIZE));
    const safePage = Math.min(reqPage, totalPages);
    const start = (safePage - 1) * REQUESTS_PAGE_SIZE;
    return filteredRequests.slice(start, start + REQUESTS_PAGE_SIZE);
  }, [filteredRequests, reqPage]);

  const paginatedWaitlist = useMemo(() => {
    const totalPages = Math.max(1, Math.ceil(filteredWaitlist.length / REQUESTS_PAGE_SIZE));
    const safePage = Math.min(reqPage, totalPages);
    const start = (safePage - 1) * REQUESTS_PAGE_SIZE;
    return filteredWaitlist.slice(start, start + REQUESTS_PAGE_SIZE);
  }, [filteredWaitlist, reqPage]);

  const eqPageSize = eqViewMode === 'grid' ? 9 : EQUIPMENT_PAGE_SIZE;

  const paginatedEquipment = useMemo(() => {
    const totalPages = Math.max(1, Math.ceil(filteredEquipment.length / eqPageSize));
    const safePage = Math.min(eqPage, totalPages);
    const start = (safePage - 1) * eqPageSize;
    return filteredEquipment.slice(start, start + eqPageSize);
  }, [filteredEquipment, eqPage, eqPageSize]);

  const paginatedOverdueRequests = useMemo(() => {
    const totalPages = Math.max(1, Math.ceil(overdueRequests.length / REQUESTS_PAGE_SIZE));
    const safePage = Math.min(overduePage, totalPages);
    const start = (safePage - 1) * REQUESTS_PAGE_SIZE;
    return overdueRequests.slice(start, start + REQUESTS_PAGE_SIZE);
  }, [overdueRequests, overduePage]);

  const paginatedStudents = useMemo(() => {
    const totalPages = Math.max(1, Math.ceil(filteredStudents.length / STUDENTS_PAGE_SIZE));
    const safePage = Math.min(studentPage, totalPages);
    const start = (safePage - 1) * STUDENTS_PAGE_SIZE;
    return filteredStudents.slice(start, start + STUDENTS_PAGE_SIZE);
  }, [filteredStudents, studentPage]);

  const paginatedReportRequests = useMemo(() => {
    const totalPages = Math.max(1, Math.ceil(filteredReportRequests.length / REQUESTS_PAGE_SIZE));
    const safePage = Math.min(reportPage, totalPages);
    const start = (safePage - 1) * REQUESTS_PAGE_SIZE;
    return filteredReportRequests.slice(start, start + REQUESTS_PAGE_SIZE);
  }, [filteredReportRequests, reportPage]);

  const paginatedLogs = useMemo(() => {
    const totalPages = Math.max(1, Math.ceil(logs.length / LOGS_PAGE_SIZE));
    const safePage = Math.min(logPage, totalPages);
    const start = (safePage - 1) * LOGS_PAGE_SIZE;
    return logs.slice(start, start + LOGS_PAGE_SIZE);
  }, [logs, logPage]);

  const openAddEquipment = () => {
    setEditingEq(null);
    setEqAssetCode('');
    setEqName('');
    setEqCategory(availableCategories[0] ?? '');
    setEqSpecs('');
    setEqTotalQty(1);
    setEqAvailQty(1);
    setEqCondition('Good');
    setEqLocation('Main Computer Lab');
    setEqImageUrl('');
    setEqImageError('');
    setEqModalOpen(true);
  };

  const openEditEquipment = (eq: Equipment) => {
    setEditingEq(eq);
    setEqAssetCode(eq.assetCode);
    setEqName(eq.name);
    setEqCategory(eq.category);
    setEqSpecs(eq.specs);
    setEqTotalQty(eq.totalQuantity);
    setEqAvailQty(eq.availableQuantity);
    setEqCondition(eq.condition);
    setEqLocation(eq.location);
    setEqImageUrl(eq.imageUrl ?? '');
    setEqImageError('');
    setEqModalOpen(true);
  };

  const handleEquipmentImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setEqImageError('Please select a valid image file (PNG, JPG, WebP).');
      return;
    }
    setEqImageError('');

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 640;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setEqImageError('Could not process the selected image.');
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL('image/jpeg', 0.82);
        setEqImageUrl(compressed);
      };
      img.onerror = () => {
        setEqImageError('Could not read the selected image file.');
      };
      if (typeof reader.result === 'string') {
        img.src = reader.result;
      }
    };
    reader.onerror = () => {
      setEqImageError('Failed to read the selected file.');
    };
    reader.readAsDataURL(file);
  };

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

  const requestRunOverdueScan = () => {
    setConfirmState({
      title: 'Run Overdue Equipment Scan',
      message: `Scan all currently borrowed equipment and flag any item due before ${todayStr} as Overdue?`,
      confirmLabel: 'Run Scan',
      variant: 'warning',
      action: async () => {
        const result = await runOverdueDetection();
        if (!result.ok) {
          pushNotice('error', result.message);
          return;
        }
        pushNotice(
          'success',
          result.count > 0
            ? `Overdue scan complete: ${result.count} overdue record(s) found; affected students were blocked.`
            : `Overdue scan complete: ${overdueRequests.length} overdue record(s) currently active.`
        );
      },
    });
  };

  const requestApproveBorrow = (req: BorrowRequest) => {
    setConfirmState({
      title: 'Approve Borrow Request',
      message: 'Reserve the requested units and approve this student borrow request?',
      details: [
        { label: 'Request ID', value: req.id },
        { label: 'Student', value: `${req.studentName} (${req.studentId})` },
        { label: 'Equipment', value: `${req.quantity}× ${req.equipmentName}` },
        { label: 'Schedule', value: `${req.borrowDate} → ${req.returnDate}` },
      ],
      confirmLabel: 'Approve Request',
      action: async () => {
        const res = await approveRequest(req.id);
        pushNotice(res.ok ? 'success' : 'error', res.message);
      },
    });
  };

  const requestMarkBorrowed = (req: BorrowRequest) => {
    setConfirmState({
      title: 'Release Equipment & Mark Borrowed',
      message: 'Confirm that this equipment has been handed over to the student?',
      details: [
        { label: 'Request ID', value: req.id },
        { label: 'Student', value: `${req.studentName} (${req.studentId})` },
        { label: 'Equipment', value: `${req.quantity}× ${req.equipmentName}` },
        { label: 'Due Date', value: req.returnDate },
      ],
      confirmLabel: 'Mark as Borrowed',
      action: async () => {
        const res = await markAsBorrowed(req.id);
        pushNotice(res.ok ? 'success' : 'error', res.message);
      },
    });
  };

  const requestAdminLogout = () => {
    setConfirmState({
      title: 'Confirm Admin Logout',
      message: 'Sign out of the LabVault Administrator Console?',
      details: [{ label: 'Custodian', value: `${currentAdmin.fullName} (${currentAdmin.title})` }],
      confirmLabel: 'Logout',
      variant: 'warning',
      action: async () => {
        await logout();
      },
    });
  };

  const handleSaveEquipment = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = eqAssetCode.trim().toUpperCase();
    const cleanName = eqName.trim().replace(/\s+/g, ' ');
    const resolvedCategory = eqCategory.trim().replace(/\s+/g, ' ');
    const cleanSpecs = eqSpecs.trim().replace(/\s+/g, ' ');
    const cleanLoc = eqLocation.trim().replace(/\s+/g, ' ');

    const codeCheck = validateAssetCode(cleanCode);
    if (!codeCheck.valid) {
      pushNotice('error', codeCheck.message || 'Invalid Asset Code.');
      return;
    }
    const catCheck = validateMeaningfulText(resolvedCategory, 'Category', 2, 80);
    if (!catCheck.valid) {
      pushNotice('error', catCheck.message || 'Invalid Equipment Category.');
      return;
    }
    const nameCheck = validateMeaningfulText(cleanName, 'Equipment Name', 3, 120);
    if (!nameCheck.valid) {
      pushNotice('error', nameCheck.message || 'Invalid Equipment Name.');
      return;
    }
    const specsCheck = validateMeaningfulText(cleanSpecs, 'Specifications', 4, 500);
    if (!specsCheck.valid) {
      pushNotice('error', specsCheck.message || 'Invalid Specifications.');
      return;
    }
    const locCheck = validateMeaningfulText(cleanLoc, 'Storage Location', 3, 120);
    if (!locCheck.valid) {
      pushNotice('error', locCheck.message || 'Invalid Storage Location.');
      return;
    }
    if (!Number.isFinite(eqTotalQty) || eqTotalQty < (editingEq ? 0 : 1) || eqTotalQty > 10000) {
      pushNotice('error', 'Enter a valid Total Quantity.');
      return;
    }
    const targetEditing = editingEq;
    setConfirmState({
      title: targetEditing ? 'Confirm Equipment Update' : 'Confirm New Equipment',
      message: targetEditing
        ? 'Save the updated equipment details to the lab inventory?'
        : 'Add this new equipment item to the lab inventory?',
      details: [
        { label: 'Asset Code', value: cleanCode },
        { label: 'Name', value: cleanName },
        { label: 'Category', value: resolvedCategory },
        { label: 'Stock', value: targetEditing ? `${eqAvailQty} available / ${eqTotalQty} total` : `${eqTotalQty} units` },
        { label: 'Condition', value: eqCondition },
      ],
      confirmLabel: targetEditing ? 'Save Changes' : 'Add Equipment',
      action: async () => {
        const res = targetEditing
          ? await editEquipment(targetEditing.id, {
              assetCode: cleanCode,
              name: cleanName,
              category: resolvedCategory,
              specs: cleanSpecs,
              totalQuantity: eqTotalQty,
              condition: eqCondition,
              location: cleanLoc,
              imageUrl: eqImageUrl,
            })
          : await addEquipment({
              assetCode: cleanCode,
              name: cleanName,
              category: resolvedCategory,
              specs: cleanSpecs,
              totalQuantity: eqTotalQty,
              condition: eqCondition,
              location: cleanLoc,
              imageUrl: eqImageUrl,
            });
        pushNotice(res.ok ? 'success' : 'error', res.message);
        if (res.ok) setEqModalOpen(false);
      },
    });
  };

  const handleConfirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;
    const noteCheck = validateMeaningfulText(rejectReason, 'Rejection reason', 4, 200);
    if (!noteCheck.valid) {
      pushNotice('error', noteCheck.message || 'Enter a valid rejection reason.');
      return;
    }
    const res = await rejectRequest(rejectTarget.id, rejectReason);
    pushNotice(res.ok ? 'success' : 'error', res.message);
    if (res.ok) {
      setRejectTarget(null);
      setRejectReason('');
    }
  };

  const handleConfirmReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnTarget) return;
    if (returnNote.trim()) {
      const noteCheck = validateMeaningfulText(returnNote, 'Inspection Note', 3, 255);
      if (!noteCheck.valid) {
        pushNotice('error', noteCheck.message || 'Provide a valid inspection note or leave it blank.');
        return;
      }
    }
    const res = await markAsReturned(returnTarget.id, returnCondition, returnNote.trim());
    pushNotice(res.ok ? 'success' : 'error', res.message);
    if (res.ok) {
      setReturnTarget(null);
      setReturnCondition('Good');
      setReturnNote('');
    }
  };

  const performExportCSV = () => {
    const headers = [
      'Request ID',
      'Student ID',
      'Student Name',
      'Equipment',
      'Category',
      'Quantity',
      'Borrow Date',
      'Return Date',
      'Returned At',
      'Return Condition',
      'Status',
      'Purpose',
    ];
    const rows = filteredReportRequests.map((r) => [
      r.id,
      r.studentId,
      `"${r.studentName.replace(/"/g, '""')}"`,
      `"${r.equipmentName.replace(/"/g, '""')}"`,
      `"${r.equipmentCategory}"`,
      r.quantity,
      r.borrowDate,
      r.returnDate,
      r.returnedAt || '',
      r.returnCondition || '',
      r.status,
      `"${r.purpose.replace(/"/g, '""')}"`,
    ]);
    const csv = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `labvault-report-${todayStr}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    pushNotice('success', `Exported ${filteredReportRequests.length} transactions to CSV.`);
  };

  const handleExportCSV = () => {
    setConfirmState({
      title: 'Confirm CSV Report Export',
      message: 'Download the filtered borrowing transaction report as a CSV file?',
      details: [
        { label: 'Records', value: `${filteredReportRequests.length} transaction(s)` },
        { label: 'File Name', value: `labvault-report-${todayStr}.csv` },
      ],
      confirmLabel: 'Download CSV',
      action: async () => {
        performExportCSV();
      },
    });
  };

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode; badge?: number; danger?: boolean }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard className={s.navIcon} /> },
    {
      id: 'requests',
      label: 'Borrow Requests',
      icon: <ClipboardList className={s.navIcon} />,
      badge: kpis.pendingCount,
    },
    {
      id: 'overdue',
      label: 'Overdue List',
      icon: <AlertOctagon className={s.navIcon} />,
      badge: kpis.overdueCount,
      danger: true,
    },
    { id: 'equipment', label: 'Equipment', icon: <Package className={s.navIcon} /> },
    { id: 'students', label: 'Student List', icon: <Users className={s.navIcon} /> },
    { id: 'reports', label: 'Reports & History', icon: <BarChart3 className={s.navIcon} /> },
    { id: 'settings', label: 'Settings', icon: <Settings className={s.navIcon} /> },
  ];

  const tabTitles: Record<AdminTab, string> = {
    dashboard: 'Lab Operations Overview',
    requests: 'Borrow Requests & Checkout',
    overdue: 'Overdue Monitoring List',
    equipment: 'Equipment Inventory Management',
    students: 'Registered Student Directory',
    reports: 'Transaction History & Reports',
    settings: 'Custodian & Portal Settings',
  };

  return (
    <div className={s.page}>
      {mobileMenuOpen && (
        <div
          className={s.mobileBackdrop}
          onClick={() => setMobileMenuOpen(false)}
        />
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
                <span className={s.sidebarTitle}>
                  LabVault
                </span>
                <span className={s.sidebarSubtitle}>
                  WMSU - ESU Pagadian · Computer Science
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className={s.sidebarCloseBtn}
              aria-label="Close navigation"
            >
              <X className={s.iconMd} />
            </button>
          </div>

          <div className={s.navSection}>
            <p className={s.navSectionLabel}>Admin Console</p>
            <nav className={s.navList}>
              {navItems.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      if (item.id === 'settings') {
                        setCustFullName(currentAdmin.fullName);
                        setCustTitle(currentAdmin.title);
                        setCustUsername(currentAdmin.username);
                        setCredNewUsername(currentAdmin.username);
                        setCredCurrentPw('');
                        setCredNewPw('');
                        setCredConfirmPw('');
                      }
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={s.navButton(isActive, item.danger, item.badge)}
                  >
                    <span className={s.navButtonLeft}>
                      {item.icon}
                      <span>{item.label}</span>
                    </span>
                    {typeof item.badge === 'number' && item.badge > 0 && (
                      <span className={s.navBadge(isActive, item.danger)}>
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        <div className={s.sidebarFooter}>
          <div className={s.accountCard}>
            <p className={s.accountName}>{currentAdmin.fullName}</p>
            <p className={s.accountTitle}>{currentAdmin.title}</p>
          </div>
          <button
            type="button"
            onClick={requestAdminLogout}
            className={s.logoutBtn}
          >
            <LogOut className={s.iconSm} />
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
              <Menu className={s.iconMd} />
            </button>
            <div className={s.breadcrumbWrap}>
              <span className={s.breadcrumbRole}>Admin</span>
              <span className={s.breadcrumbSep}>/</span>
              <h1 className={s.breadcrumbTitle}>
                {tabTitles[activeTab]}
              </h1>
            </div>
          </div>

          <div className={s.topHeaderRight}>
            <span className={s.dateBadge}>
              <Calendar className={s.iconSm} />
              {todayStr}
            </span>
            <button
              type="button"
              onClick={openAddEquipment}
              className={s.addEquipmentTopBtn}
            >
              <Plus className={s.iconSm} />
              <span>Add Equipment</span>
            </button>
          </div>
        </header>

        <main className={s.main}>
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
                  <X className={s.iconSm} />
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          {activeTab === 'dashboard' && (
            <motion.section
              key="admin-dashboard"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className={s.sectionStack}
            >
              <div className={s.heroCard}>
                <div className={s.heroInner}>
                  <div>
                    <p className={s.heroEyebrow}>
                      WMSU - ESU Pagadian · Department of Computer Science · Custodian Console
                    </p>
                    <h2 className={s.heroHeading}>
                      Laboratory Inventory &amp; Borrowing Control
                    </h2>
                    <p className={s.heroDesc}>
                      Active inventory utilization is{' '}
                      <span className={s.heroUtilPct}>
                        {kpis.utilizationPct}%
                      </span>{' '}
                      across {kpis.totalUnits} total hardware units.
                    </p>
                  </div>

                  <div className={s.heroActions}>
                    <button
                      type="button"
                      onClick={requestRunOverdueScan}
                      className={s.scanBtn}
                    >
                      <RefreshCw className={s.iconSm} />
                      <span>Run Overdue Scan</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className={s.kpiGrid}>
                <button
                  type="button"
                  onClick={() => setActiveTab('equipment')}
                  className={s.kpiCard}
                >
                  <p className={s.kpiLabel}>Total Equipment</p>
                  <p className={s.kpiValueForest}>
                    {kpis.totalUnits}
                  </p>
                  <p className={s.kpiSubtle}>
                    {kpis.totalItems} catalog models
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('equipment')}
                  className={s.kpiCard}
                >
                  <p className={s.kpiLabel}>Available</p>
                  <p className={s.kpiValueMoss}>
                    {kpis.availableUnits}
                  </p>
                  <p className={s.kpiSubtext}>Ready for borrowing</p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('requests');
                    setReqFilter('Borrowed');
                  }}
                  className={s.kpiCard}
                >
                  <p className={s.kpiLabel}>Borrowed</p>
                  <p className={s.kpiValueForest}>
                    {kpis.borrowedUnits}
                  </p>
                  <p className={s.kpiSubtext}>Units checked out</p>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('requests');
                    setReqFilter('Pending');
                  }}
                  className={s.kpiCard}
                >
                  <p className={s.kpiLabel}>Pending</p>
                  <p className={s.kpiValueAmber}>
                    {kpis.pendingCount}
                  </p>
                  <p className={s.kpiSubtext}>Awaiting review</p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('overdue')}
                  className={s.kpiOverdueCard(kpis.overdueCount > 0)}
                >
                  <p className={s.kpiOverdueLabel(kpis.overdueCount > 0)}>
                    Overdue
                  </p>
                  <p className={s.kpiOverdueValue(kpis.overdueCount > 0)}>
                    {kpis.overdueCount}
                  </p>
                  <p className={s.kpiOverdueSub(kpis.overdueCount > 0)}>
                    Auto-detected past due
                  </p>
                </button>
              </div>

              {overdueRequests.length > 0 && (
                <div className={s.overduePanel}>
                  <div className={s.overduePanelHeader}>
                    <div className={s.overduePanelTitleWrap}>
                      <AlertOctagon className={s.overduePanelIcon} />
                      <h2 className={s.overduePanelTitle}>
                        Overdue Equipment Alert ({overdueRequests.length})
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('overdue')}
                      className={s.overduePanelLink}
                    >
                      Open Overdue List
                    </button>
                  </div>
                  <div className={s.overduePanelList}>
                    {overdueRequests.map((req) => {
                      const daysLate = getDaysOverdue(req.returnDate, todayStr);
                      const student = students.find((s) => s.studentId === req.studentId);
                      return (
                        <div
                          key={req.id}
                          className={s.overduePanelRow}
                        >
                          <div>
                            <div className={s.overdueRowTitleWrap}>
                              <span>{req.equipmentName}</span>
                              <span className={s.overdueRowMetaRed}>
                                ({req.quantity}x · {daysLate}d overdue)
                              </span>
                            </div>
                            <p className={s.overdueRowSub}>
                              {req.studentName} ({req.studentId}) · Due {req.returnDate}
                              {student?.isBlocked ? ' · Account Blocked' : ''}
                            </p>
                          </div>
                          <div className={s.overdueRowActions}>
                            <button
                              type="button"
                              onClick={() => {
                                setReturnTarget(req);
                                setReturnCondition('Good');
                              }}
                              className={s.btnRedSolid}
                            >
                              Mark Returned
                            </button>
                            {student && (
                              <button
                                type="button"
                                onClick={() =>
                                  setBlockTarget({
                                    student,
                                    reason: student.isBlocked
                                      ? undefined
                                      : `Overdue item: ${req.equipmentName} (due ${req.returnDate})`,
                                    overdueCount: requests.filter(
                                      (r) =>
                                        r.studentId === student.studentId &&
                                        r.status === 'Overdue'
                                    ).length,
                                  })
                                }
                                className={s.btnRedOutline}
                              >
                                {student.isBlocked ? 'Unblock' : 'Block Student'}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className={s.splitGrid}>
                <div className={s.pendingCol}>
                  <div className={s.cardHeaderRow}>
                    <h2 className={s.cardTitle}>
                      Pending Borrow Requests ({pendingRequests.length})
                    </h2>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('requests');
                        setReqFilter('Pending');
                      }}
                      className={s.cardHeaderLink}
                    >
                      Manage All Requests
                    </button>
                  </div>
                  {pendingRequests.length === 0 ? (
                    <div className={s.emptyBoxSm}>
                      All borrow requests have been reviewed.
                    </div>
                  ) : (
                    <div className={s.pendingList}>
                      {pendingRequests.slice(0, 5).map((req) => (
                        <div
                          key={req.id}
                          className={s.pendingRow}
                        >
                          <div className={s.pendingRowLeft}>
                            <EquipmentThumbnail
                              category={req.equipmentCategory}
                              name={req.equipmentName}
                              imageUrl={equipment.find((eq) => eq.id === req.equipmentId)?.imageUrl}
                              className={s.pendingThumb}
                            />
                            <div className={s.pendingInfoWrap}>
                              <div className={s.pendingTitleRow}>
                                <span className={s.pendingId}>
                                  {req.id}
                                </span>
                                <span className={s.pendingEquipName}>
                                  {req.equipmentName}
                                </span>
                                <span className={s.pendingQty}>
                                  ×{req.quantity}
                                </span>
                              </div>
                              <p className={s.pendingStudentMeta}>
                                {req.studentName} ({req.studentId}) ·{' '}
                                <span className={s.pendingDateSpan}>
                                  {req.borrowDate} → {req.returnDate}
                                </span>
                              </p>
                              <p className={s.pendingPurpose}>
                                {req.purpose}
                              </p>
                            </div>
                          </div>
                          <div className={s.pendingActions}>
                            <button
                              type="button"
                              onClick={() => requestApproveBorrow(req)}
                              className={s.btnApproveSm}
                            >
                              <Check className={s.iconSm} />
                              <span>Approve</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setRejectTarget(req);
                                setRejectReason('');
                              }}
                              className={s.btnRejectSm}
                            >
                              Reject
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className={s.insightsCol}>
                  <div className={s.insightCard}>
                    <h2 className={s.insightCardTitleMb}>
                      Fleet Availability Breakdown
                    </h2>
                    <InventoryRingGauge
                      available={kpis.availableUnits}
                      borrowed={kpis.borrowedUnits}
                      total={kpis.totalUnits}
                    />
                  </div>

                  <div className={s.insightCard}>
                    <h2 className={s.cardTitle}>
                      Stock Availability by Category
                    </h2>
                    <div className={s.categoryList}>
                      {categoryBreakdown.map((cat) => (
                        <div key={cat.category}>
                          <div className={s.categoryHeader}>
                            <span className={s.categoryName}>{cat.category}</span>
                            <span className={s.categoryCount}>
                              {cat.avail}/{cat.total} avail
                            </span>
                          </div>
                          <div className={s.progressTrack}>
                            <div
                              className={s.progressFill}
                              style={{ width: `${cat.availPct}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className={s.conditionCard}>
                    <div>
                      <h2 className={s.cardTitle}>
                        Equipment Condition Status
                      </h2>
                      <p className={s.conditionDesc}>
                        Damaged and Under Repair items are locked from borrowing.
                      </p>
                      <div className={s.conditionList}>
                        {(['Good', 'Fair', 'Damaged', 'Under Repair'] as EquipmentCondition[]).map((cond) => {
                          const count = equipment.filter((e) => e.condition === cond).length;
                          return (
                            <div
                              key={cond}
                              className={s.conditionRow}
                            >
                              <ConditionLabel condition={cond} />
                              <span className={s.conditionCount}>
                                {count} item{count === 1 ? '' : 's'}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className={s.waitlistSection}>
                      <div className={s.waitlistHeader}>
                        <span className={s.waitlistTitle}>Waitlist Demand</span>
                        <span className={s.waitlistBadge}>
                          {waitlist.length} waiting
                        </span>
                      </div>
                      {waitlist.length > 0 && (
                        <ul className={s.waitlistUl}>
                          {waitlist.slice(0, 3).map((w) => (
                            <li key={w.id} className={s.waitlistLi}>
                              <span className={s.waitlistName}>{w.equipmentName}</span>
                              <span className={s.waitlistStudentId}>{w.studentId}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </motion.section>
          )}

          {activeTab === 'requests' && (
            <motion.section
              key="admin-requests"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className={s.sectionStackCompact}
            >
              <div className={s.filterCard}>
                <div className={s.filterRowSpread}>
                  <div className={s.searchWrapSm}>
                    <Search className={s.searchIcon} />
                    <input
                      type="text"
                      value={reqSearch}
                      onChange={(e) => {
                        setReqSearch(e.target.value);
                        setReqPage(1);
                      }}
                      placeholder="Search request, student, or equipment..."
                      className={s.searchInput}
                    />
                  </div>
                  <span className={s.recordCount}>
                    {reqFilter === 'Waitlist' ? filteredWaitlist.length : filteredRequests.length}{' '}
                    record{(reqFilter === 'Waitlist' ? filteredWaitlist.length : filteredRequests.length) === 1 ? '' : 's'}
                  </span>
                </div>

                <div className={s.pillFilterRow}>
                  {(
                    ['All', 'Pending', 'Approved', 'Borrowed', 'Overdue', 'Returned', 'Rejected', 'Cancelled', 'Waitlist'] as const
                  ).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => {
                        setReqFilter(st);
                        setReqPage(1);
                      }}
                      className={s.pillFilterBtn(reqFilter === st)}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div className={s.tableCard}>
                {reqFilter === 'Waitlist' && (
                  filteredWaitlist.length === 0 ? (
                    <div className={s.emptyBoxSm}>
                      No students are currently waiting for equipment matching this search.
                    </div>
                  ) : (
                    <>
                      <div className={s.tableScroll}>
                        <table className={s.table}>
                          <thead>
                            <tr className={s.theadRow}>
                              <th className={s.th}>Queue</th>
                              <th className={s.th}>Student</th>
                              <th className={s.th}>Equipment</th>
                              <th className={s.th}>Joined</th>
                              <th className={s.th}>Availability</th>
                            </tr>
                          </thead>
                          <tbody className={s.tbody}>
                            {paginatedWaitlist.map((entry) => (
                              <tr key={entry.id} className={s.equipTableRow}>
                                <td className={s.tdId}>#{entry.position}</td>
                                <td className={s.tdPad}>
                                  <div className={s.cellPrimaryText}>{entry.studentName}</div>
                                  <div className={s.cellMonoSub}>{entry.studentId}</div>
                                </td>
                                <td className={s.tdPad}>
                                  <div className={s.cellPrimaryText}>{entry.equipmentName}</div>
                                </td>
                                <td className={s.tdDates}>
                                  {new Date(entry.joinedAt).toLocaleString()}
                                </td>
                                <td className={s.tdStatus}>
                                  <span
                                    className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${
                                      entry.isAvailableNow
                                        ? 'bg-[#F4F7F2] text-[#315C43]'
                                        : 'bg-amber-50 text-amber-800'
                                    }`}
                                  >
                                    {entry.isAvailableNow ? 'Available now' : 'Waiting'}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <PaginationBar
                        currentPage={reqPage}
                        totalItems={filteredWaitlist.length}
                        pageSize={REQUESTS_PAGE_SIZE}
                        onPageChange={setReqPage}
                        itemLabel="waitlist entries"
                      />
                    </>
                  )
                )}
                {reqFilter !== 'Waitlist' && (filteredRequests.length === 0 ? (
                  <div className={s.emptyBoxSm}>
                    No borrow requests match this search or status filter.
                  </div>
                ) : (
                  <>
                    <div className={s.tableScroll}>
                      <table className={s.table}>
                        <thead>
                          <tr className={s.theadRow}>
                            <th className={s.th}>ID</th>
                            <th className={s.th}>Student</th>
                            <th className={s.th}>Equipment</th>
                            <th className={s.thRight}>Qty</th>
                            <th className={s.th}>Dates</th>
                            <th className={s.th}>Status</th>
                            <th className={s.thRight}>Workflow Action</th>
                          </tr>
                        </thead>
                        <tbody className={s.tbody}>
                          {paginatedRequests.map((req) => (
                          <tr
                            key={req.id}
                            className={s.requestRow(req.status === 'Overdue')}
                          >
                            <td className={s.tdId}>
                              {req.id}
                            </td>
                            <td className={s.tdPad}>
                              <div className={s.cellPrimaryText}>{req.studentName}</div>
                              <div className={s.cellMonoSub}>{req.studentId}</div>
                            </td>
                            <td className={s.tdPad}>
                              <div className={s.cellPrimaryText}>{req.equipmentName}</div>
                              <div className={s.cellSubClamp}>{req.purpose}</div>
                            </td>
                            <td className={s.tdPadRightNum}>
                              {req.quantity}
                            </td>
                            <td className={s.tdDates}>
                              {req.borrowDate} → {req.returnDate}
                            </td>
                            <td className={s.tdStatus}>
                              <RequestStatusLabel status={req.status} />
                            </td>
                            <td className={s.tdActionRight}>
                              {req.status === 'Pending' && (
                                <div className={s.inlineActions}>
                                  <button
                                    type="button"
                                    onClick={() => requestApproveBorrow(req)}
                                    className={s.btnApproveTable}
                                  >
                                    Approve
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setRejectTarget(req);
                                      setRejectReason('');
                                    }}
                                    className={s.btnRejectTable}
                                  >
                                    Reject
                                  </button>
                                </div>
                              )}
                              {req.status === 'Approved' && (
                                <button
                                  type="button"
                                  onClick={() => requestMarkBorrowed(req)}
                                  className={s.btnApproveTable}
                                >
                                  Mark as Borrowed
                                </button>
                              )}
                              {(req.status === 'Borrowed' || req.status === 'Overdue') && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setReturnTarget(req);
                                    setReturnCondition('Good');
                                    setReturnNote('');
                                  }}
                                  className={s.btnReturnTable(req.status === 'Overdue')}
                                >
                                  Mark as Returned
                                </button>
                              )}
                              {(req.status === 'Returned' || req.status === 'Rejected') && (
                                <span className={s.completedText}>Completed</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <PaginationBar
                    currentPage={reqPage}
                    totalItems={filteredRequests.length}
                    pageSize={REQUESTS_PAGE_SIZE}
                    onPageChange={setReqPage}
                    itemLabel="requests"
                  />
                  </>
                ))}
              </div>
            </motion.section>
          )}

          {activeTab === 'overdue' && (
            <motion.section
              key="admin-overdue"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className={s.sectionStackCompact}
            >
              <div className={s.overdueBanner}>
                <div className={s.overdueBannerLeft}>
                  <AlertOctagon className={s.overdueBannerIcon} />
                  <div>
                    <h2 className={s.overdueBannerTitle}>
                      Overdue Monitoring &amp; Auto-Detection
                    </h2>
                    <p className={s.overdueBannerDesc}>
                      Any active Borrowed record with a return date earlier than {todayStr} is automatically flagged as Overdue.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={requestRunOverdueScan}
                  className={s.overdueScanBtn}
                >
                  <RefreshCw className={s.iconSm} />
                  <span>Run Auto-Detect Scan</span>
                </button>
              </div>

              <div className={s.tableCardRed}>
                {overdueRequests.length === 0 ? (
                  <div className={s.emptyBoxLg}>
                    <p className={s.emptyTitle}>No overdue equipment</p>
                    <p className={s.emptySubtitle}>
                      All currently borrowed items are within their return schedule.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className={s.tableScroll}>
                      <table className={s.table}>
                        <thead>
                          <tr className={s.theadRowRed}>
                            <th className={s.th}>Ref ID</th>
                            <th className={s.th}>Student</th>
                            <th className={s.th}>Equipment</th>
                            <th className={s.thRight}>Qty</th>
                            <th className={s.th}>Due Date</th>
                            <th className={s.thRight}>Days Overdue</th>
                            <th className={s.thRight}>Actions</th>
                          </tr>
                        </thead>
                        <tbody className={s.tbodyRed}>
                          {paginatedOverdueRequests.map((req) => {
                          const daysLate = getDaysOverdue(req.returnDate, todayStr);
                          const student = students.find((s) => s.studentId === req.studentId);
                          return (
                            <tr key={req.id} className={s.overdueTableRow}>
                              <td className={s.tdOverdueId}>
                                {req.id}
                              </td>
                              <td className={s.tdPad}>
                                <div className={s.overdueStudentName}>{req.studentName}</div>
                                <div className={s.overdueStudentId}>
                                  {req.studentId}
                                  {student?.isBlocked ? ' · BLOCKED' : ''}
                                </div>
                              </td>
                              <td className={s.tdPad}>
                                <div className={s.overdueEquipName}>{req.equipmentName}</div>
                                <div className={s.overduePurpose}>{req.purpose}</div>
                              </td>
                              <td className={s.tdOverdueQty}>
                                {req.quantity}
                              </td>
                              <td className={s.tdOverdueDue}>
                                {req.returnDate}
                              </td>
                              <td className={s.tdOverdueDays}>
                                {daysLate} day{daysLate === 1 ? '' : 's'}
                              </td>
                              <td className={s.tdActionRight}>
                                <div className={s.inlineActions}>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setReturnTarget(req);
                                      setReturnCondition('Good');
                                      setReturnNote('');
                                    }}
                                    className={s.btnRedSolid}
                                  >
                                    Mark Returned
                                  </button>
                                  {student && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setBlockTarget({
                                          student,
                                          reason: student.isBlocked
                                            ? undefined
                                            : `Overdue ${req.equipmentName} (${daysLate}d late)`,
                                          overdueCount: requests.filter(
                                            (r) =>
                                              r.studentId === student.studentId &&
                                              r.status === 'Overdue'
                                          ).length,
                                        })
                                      }
                                      className={s.btnRedOutline}
                                    >
                                      {student.isBlocked ? 'Unblock' : 'Block Student'}
                                    </button>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  <PaginationBar
                    currentPage={overduePage}
                    totalItems={overdueRequests.length}
                    pageSize={REQUESTS_PAGE_SIZE}
                    onPageChange={setOverduePage}
                    itemLabel="overdue records"
                    variant="danger"
                  />
                  </>
                )}
              </div>
            </motion.section>
          )}

          {activeTab === 'equipment' && (
            <motion.section
              key="admin-equipment"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className={s.sectionStackCompact}
            >
              <div className={s.filterCard}>
                <div className={s.equipToolbarTop}>
                  <div className={s.searchWrapMd}>
                    <Search className={s.searchIcon} />
                    <input
                      type="text"
                      value={eqSearch}
                      onChange={(e) => {
                        setEqSearch(e.target.value);
                        setEqPage(1);
                      }}
                      placeholder="Search by name, asset code, or location..."
                      className={s.searchInput}
                    />
                  </div>
                  <div className={s.equipToolbarRight}>
                    <p className={s.showingText}>
                      Showing <span className={s.showingStrong}>{filteredEquipment.length}</span> of{' '}
                      {equipment.length}
                    </p>
                    <div className={s.viewToggleWrap}>
                      <button
                        type="button"
                        onClick={() => {
                          setEqViewMode('grid');
                          setEqPage(1);
                        }}
                        className={s.viewToggleBtn(eqViewMode === 'grid')}
                      >
                        <LayoutGrid className={s.iconSm} />
                        <span>Grid</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEqViewMode('table');
                          setEqPage(1);
                        }}
                        className={s.viewToggleBtn(eqViewMode === 'table')}
                      >
                        <List className={s.iconSm} />
                        <span>Table</span>
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={openAddEquipment}
                      className={s.btnAddNewEquip}
                    >
                      <Plus className={s.iconSm} />
                      <span>Add New Equipment</span>
                    </button>
                  </div>
                </div>

                <div className={s.pillFilterRow}>
                  <button
                    type="button"
                    onClick={() => {
                      setEqCategoryFilter('All');
                      setEqPage(1);
                    }}
                    className={s.catFilterBtn(eqCategoryFilter === 'All')}
                  >
                    All
                  </button>
                  {availableCategories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setEqCategoryFilter(cat);
                        setEqPage(1);
                      }}
                      className={s.catFilterBtn(eqCategoryFilter === cat)}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {filteredEquipment.length === 0 ? (
                <div className={s.emptyEquipCard}>
                  <p className={s.emptyTitle}>
                    {equipment.length === 0 ? 'No equipment in database yet' : 'No matching equipment found'}
                  </p>
                  <p className={s.emptySubtitle}>
                    {equipment.length === 0
                      ? 'Add hardware items to start building the lab inventory.'
                      : 'Try adjusting your search query or switching category filters.'}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2 mt-4">
                    {(eqSearch || eqCategoryFilter !== 'All') && (
                      <button
                        type="button"
                        onClick={() => {
                          setEqSearch('');
                          setEqCategoryFilter('All');
                          setEqPage(1);
                        }}
                        className={s.resetFilterBtn}
                      >
                        Reset Filters
                      </button>
                    )}
                  </div>
                </div>
              ) : eqViewMode === 'grid' ? (
                <div className={s.equipGridWrap}>
                  <div className={s.equipGrid}>
                    {paginatedEquipment.map((item) => {
                    const wlCount = waitlist.filter((w) => w.equipmentId === item.id).length;
                    const isDamaged = item.condition !== 'Good';
                    return (
                      <article
                        key={item.id}
                        className={s.equipCard(isDamaged)}
                      >
                        <div>
                          <div className={s.equipCardThumbWrap}>
                            <EquipmentThumbnail
                              category={item.category}
                              name={item.name}
                              imageUrl={item.imageUrl}
                              className={s.equipCardThumb}
                            />
                            <div className={s.equipConditionBadge}>
                              <ConditionLabel condition={item.condition} />
                            </div>
                          </div>

                          <div className={s.equipCardBody}>
                            <p className={s.equipCardMeta}>
                              <span className={s.equipCardCode}>{item.assetCode}</span>
                              <span className={s.equipCardDot} aria-hidden="true">·</span>
                              <span>{item.category}</span>
                            </p>
                            <h3 className={s.equipCardTitle}>
                              {item.name}
                            </h3>
                            <p className={s.equipCardSpecs}>{item.specs}</p>
                            <p className={s.equipCardLocation}>{item.location}</p>
                          </div>
                        </div>

                        <div className={s.equipCardFooter}>
                          <div className={s.equipCardStats}>
                            <span className={s.equipCardStatLabel}>
                              Available:{' '}
                              <span className={s.equipCardStatStrong}>
                                {item.availableQuantity}
                              </span>
                              <span className={s.equipCardStatSlash}>
                                /{item.totalQuantity}
                              </span>
                            </span>
                            <span className={s.equipCardStatLabel}>
                              Waitlist:{' '}
                              <span className={s.equipCardStatStrong}>
                                {wlCount}
                              </span>
                            </span>
                          </div>

                          <div className={s.equipCardBtns}>
                            <button
                              type="button"
                              onClick={() => openEditEquipment(item)}
                              className={s.btnEditGrid}
                            >
                              <Edit3 className={s.iconSm} />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(item)}
                              className={s.btnDeleteGrid}
                            >
                              <Trash2 className={s.iconSm} />
                              <span>Delete</span>
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                  </div>
                  <div className={s.tableCard}>
                    <PaginationBar
                      currentPage={eqPage}
                      totalItems={filteredEquipment.length}
                      pageSize={eqPageSize}
                      onPageChange={setEqPage}
                      itemLabel="equipment items"
                    />
                  </div>
                </div>
              ) : (
                <div className={s.tableCard}>
                  <div className={s.tableScroll}>
                    <table className={s.table}>
                      <thead>
                        <tr className={s.theadRow}>
                          <th className={s.th}>Asset &amp; Name</th>
                          <th className={s.th}>Category</th>
                          <th className={s.th}>Condition</th>
                          <th className={s.thRight}>Available / Total</th>
                          <th className={s.thRight}>Waitlist</th>
                          <th className={s.thRight}>Manage</th>
                        </tr>
                      </thead>
                      <tbody className={s.tbody}>
                        {paginatedEquipment.map((item) => {
                          const wlCount = waitlist.filter((w) => w.equipmentId === item.id).length;
                          return (
                            <tr key={item.id} className={s.equipTableRow}>
                              <td className={s.tdEquipCell}>
                                <div className={s.equipTableItemWrap}>
                                  <EquipmentThumbnail
                                    category={item.category}
                                    name={item.name}
                                    imageUrl={item.imageUrl}
                                    className={s.equipTableThumb}
                                  />
                                  <div>
                                    <div className={s.cellPrimaryText}>{item.name}</div>
                                    <div className={s.equipTableSub}>
                                      <span className={s.equipTableCode}>{item.assetCode}</span>
                                      <span className={s.equipTableDot} aria-hidden="true">·</span>
                                      <span>{item.location}</span>
                                    </div>
                                  </div>
                                </div>
                              </td>
                              <td className={s.tdEquipCat}>
                                {item.category}
                              </td>
                              <td className={s.tdEquipCond}>
                                <ConditionLabel condition={item.condition} />
                              </td>
                              <td className={s.tdEquipStock}>
                                <span className={s.equipStockAvail}>
                                  {item.availableQuantity}
                                </span>
                                <span className={s.equipStockTotal}> / {item.totalQuantity}</span>
                              </td>
                              <td className={s.tdEquipWaitlist}>
                                {wlCount}
                              </td>
                              <td className={s.tdEquipManage}>
                                <div className={s.inlineActions}>
                                  <button
                                    type="button"
                                    onClick={() => openEditEquipment(item)}
                                    className={s.btnEditTable}
                                  >
                                    <Edit3 className={s.iconSm} />
                                    <span>Edit</span>
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setDeleteTarget(item)}
                                    className={s.btnDeleteTable}
                                  >
                                    <Trash2 className={s.iconSm} />
                                    <span>Delete</span>
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                  <PaginationBar
                    currentPage={eqPage}
                    totalItems={filteredEquipment.length}
                    pageSize={EQUIPMENT_PAGE_SIZE}
                    onPageChange={setEqPage}
                    itemLabel="equipment items"
                  />
                </div>
              )}
            </motion.section>
          )}

          {activeTab === 'students' && (
            <motion.section
              key="admin-students"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className={s.sectionStackCompact}
            >
              <div className={s.studentsHeaderCard}>
                <div>
                  <h2 className={s.cardTitle}>
                    Registered Students ({filteredStudents.length})
                  </h2>
                  <p className={s.studentsHeaderSub}>
                    Manage student accounts. Block students with overdue items or delete accounts from the roster.
                  </p>
                </div>
                <div className={s.searchWrapStudents}>
                  <Search className={s.searchIcon} />
                  <input
                    type="text"
                    value={studentSearch}
                    onChange={(e) => {
                      setStudentSearch(e.target.value);
                      setStudentPage(1);
                    }}
                    placeholder="Search student ID, name, or course..."
                    className={s.searchInput}
                  />
                </div>
              </div>

              <div className={s.tableCard}>
                {filteredStudents.length === 0 ? (
                  <div className={s.emptyBoxSm}>
                    No students match this search query.
                  </div>
                ) : (
                  <>
                    <div className={s.tableScroll}>
                      <table className={s.table}>
                        <thead>
                          <tr className={s.theadRow}>
                            <th className={s.th}>Student ID</th>
                            <th className={s.th}>Full Name</th>
                            <th className={s.th}>Course &amp; Year</th>
                            <th className={s.thRight}>Active Borrows</th>
                            <th className={s.thRight}>Overdue Count</th>
                            <th className={s.th}>Account Status</th>
                            <th className={s.thRight}>Actions</th>
                          </tr>
                        </thead>
                        <tbody className={s.tbody}>
                          {paginatedStudents.map((stu) => {
                        const stuReqs = requests.filter((r) => r.studentId === stu.studentId);
                        const activeCount = stuReqs.filter(
                          (r) => r.status === 'Borrowed' || r.status === 'Approved'
                        ).length;
                        const overdueCount = stuReqs.filter((r) => r.status === 'Overdue').length;

                        return (
                          <tr
                            key={stu.id}
                            className={s.studentRow(overdueCount > 0)}
                          >
                            <td className={s.tdStudentId}>
                              {stu.studentId}
                            </td>
                            <td className={s.tdPad}>
                              <div className={s.cellPrimaryText}>{stu.fullName}</div>
                              {stu.isBlocked && stu.blockedReason && (
                                <div className={s.studentBlockedReason}>{stu.blockedReason}</div>
                              )}
                            </td>
                            <td className={s.tdStudentCourse}>{stu.courseYear}</td>
                            <td className={s.tdPadRightNum}>
                              {activeCount}
                            </td>
                            <td className={s.tdStudentOverdue(overdueCount)}>
                              {overdueCount}
                            </td>
                            <td className={s.tdPad}>
                              <AccountStatusLabel isBlocked={stu.isBlocked} />
                            </td>
                            <td className={s.tdActionRight}>
                              <div className={s.inlineActions}>
                                {stu.isBlocked ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setBlockTarget({
                                        student: stu,
                                        overdueCount,
                                      })
                                    }
                                    className={s.btnUnblockStudent}
                                  >
                                    <ShieldCheck className={s.iconSmMoss} />
                                    <span>Unblock</span>
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setBlockTarget({
                                        student: stu,
                                        reason:
                                          overdueCount > 0
                                            ? `Blocked due to ${overdueCount} overdue equipment item(s).`
                                            : 'Restricted by Lab Admin.',
                                        overdueCount,
                                      })
                                    }
                                    className={s.btnBlockStudent(overdueCount)}
                                  >
                                    <ShieldAlert className={s.iconSm} />
                                    <span>
                                      {overdueCount > 0 ? 'Block (Has Overdue)' : 'Block Student'}
                                    </span>
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDeleteStudentTarget({
                                      student: stu,
                                      activeCount,
                                      overdueCount,
                                    })
                                  }
                                  className={s.btnDeleteTable}
                                >
                                  <Trash2 className={s.iconSm} />
                                  <span>Delete</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <PaginationBar
                  currentPage={studentPage}
                  totalItems={filteredStudents.length}
                  pageSize={STUDENTS_PAGE_SIZE}
                  onPageChange={setStudentPage}
                  itemLabel="students"
                />
                </>
                )}
              </div>
            </motion.section>
          )}

          {activeTab === 'reports' && (
            <motion.section
              key="admin-reports"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className={s.sectionStack}
            >
              <div className={s.reportKpiGrid}>
                <div className={s.reportKpiCard}>
                  <p className={s.kpiLabel}>Total Transactions</p>
                  <p className={s.reportKpiValueForest}>
                    {reportMetrics.total}
                  </p>
                </div>
                <div className={s.reportKpiCard}>
                  <p className={s.kpiLabel}>Approval Rate</p>
                  <p className={s.reportKpiValueMoss}>
                    {reportMetrics.approvalRate}%
                  </p>
                </div>
                <div className={s.reportKpiCard}>
                  <p className={s.kpiLabel}>Returned Items</p>
                  <p className={s.reportKpiValueForest}>
                    {reportMetrics.returned}
                  </p>
                </div>
                <div className={s.reportKpiCard}>
                  <p className={s.kpiLabel}>Overdue Incidents</p>
                  <p className={s.reportKpiValueRed}>
                    {reportMetrics.overdue}
                  </p>
                </div>
              </div>

              <div className={s.reportFilterBar}>
                <div className={s.reportFilterInputs}>
                  <div className={s.searchWrapSm}>
                    <Search className={s.searchIcon} />
                    <input
                      type="text"
                      value={reportSearch}
                      onChange={(e) => {
                        setReportSearch(e.target.value);
                        setReportPage(1);
                      }}
                      placeholder="Filter by ID, student, or equipment..."
                      className={s.searchInputPlain}
                    />
                  </div>
                  <select
                    value={reportStatus}
                    onChange={(e) => {
                      setReportStatus(e.target.value as 'All' | RequestStatus);
                      setReportPage(1);
                    }}
                    className={s.selectInputSm}
                  >
                    <option value="All">All Statuses</option>
                    <option value="Pending">Pending</option>
                    <option value="Approved">Approved</option>
                    <option value="Borrowed">Borrowed</option>
                    <option value="Overdue">Overdue</option>
                    <option value="Returned">Returned</option>
                    <option value="Rejected">Rejected</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>

                <div className={s.reportExportActions}>
                  <button
                    type="button"
                    onClick={handleExportCSV}
                    className={s.btnExportCsv}
                  >
                    <Download className={s.iconSm} />
                    <span>Export CSV Report</span>
                  </button>
                </div>
              </div>

              <div className={s.tableCard}>
                <div className={s.cardHeaderRow}>
                  <h2 className={s.cardTitle}>
                    Borrowing Transaction Report ({filteredReportRequests.length})
                  </h2>
                </div>
                {filteredReportRequests.length === 0 ? (
                  <div className={s.emptyBoxSm}>
                    No borrowing transactions match this filter.
                  </div>
                ) : (
                  <>
                    <div className={s.tableScroll}>
                      <table className={s.table}>
                        <thead>
                          <tr className={s.theadRow}>
                            <th className={s.th}>Ref ID</th>
                            <th className={s.th}>Student</th>
                            <th className={s.th}>Equipment</th>
                            <th className={s.thRight}>Qty</th>
                            <th className={s.th}>Borrow – Due</th>
                            <th className={s.th}>Return Condition</th>
                            <th className={s.th}>Status</th>
                          </tr>
                        </thead>
                        <tbody className={s.tbody}>
                          {paginatedReportRequests.map((r) => (
                            <tr
                              key={r.id}
                              className={s.reportRow(r.status === 'Overdue')}
                            >
                              <td className={s.tdReportId}>{r.id}</td>
                              <td className={s.tdReportCell}>
                                <span className={s.cellPrimaryText}>{r.studentName}</span>
                                <span className={s.reportStudentIdInline}>
                                  {r.studentId}
                                </span>
                              </td>
                              <td className={s.tdReportEquip}>{r.equipmentName}</td>
                              <td className={s.tdReportQty}>{r.quantity}</td>
                              <td className={s.tdReportDates}>
                                {r.borrowDate} → {r.returnDate}
                              </td>
                              <td className={s.tdReportCell}>
                                {r.returnCondition ? (
                                  <ConditionLabel condition={r.returnCondition} />
                                ) : (
                                  <span className={s.reportDash}>—</span>
                                )}
                              </td>
                              <td className={s.tdReportCell}>
                                <RequestStatusLabel status={r.status} />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <PaginationBar
                      currentPage={reportPage}
                      totalItems={filteredReportRequests.length}
                      pageSize={REQUESTS_PAGE_SIZE}
                      onPageChange={setReportPage}
                      itemLabel="transactions"
                    />
                  </>
                )}
              </div>

              <div className={s.tableCard}>
                <div className={s.cardHeaderRow}>
                  <h2 className={s.cardTitle}>
                    System Activity Audit Trail ({logs.length})
                  </h2>
                </div>
                {logs.length === 0 ? (
                  <div className={s.auditEmpty}>
                    No activity logs recorded yet.
                  </div>
                ) : (
                  <>
                    <div className={s.auditList}>
                      {paginatedLogs.map((log) => (
                        <div
                          key={log.id}
                          className={s.auditRow}
                        >
                          <div className={s.auditSummary}>{log.summary}</div>
                          <div className={s.auditMeta}>
                            {log.actor} · {log.timestamp}
                          </div>
                        </div>
                      ))}
                    </div>
                    <PaginationBar
                      currentPage={logPage}
                      totalItems={logs.length}
                      pageSize={LOGS_PAGE_SIZE}
                      onPageChange={setLogPage}
                      itemLabel="log entries"
                    />
                  </>
                )}
              </div>
            </motion.section>
          )}

          {activeTab === 'settings' && (
            <motion.section
              key="admin-settings"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className={s.sectionStack}
            >
              <div className={s.settingsGrid}>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const cleanFullName = custFullName.trim().replace(/\s+/g, ' ');
                    const cleanTitle = custTitle.trim().replace(/\s+/g, ' ');
                    const cleanUsername = custUsername.trim().toLowerCase();

                    const nameCheck = validateFullName(cleanFullName, 'Custodian Full Name');
                    if (!nameCheck.valid) {
                      pushNotice('error', nameCheck.message || 'Invalid Custodian Full Name.');
                      return;
                    }
                    const titleCheck = validateRoleTitle(cleanTitle);
                    if (!titleCheck.valid) {
                      pushNotice('error', titleCheck.message || 'Invalid Role / Position Title.');
                      return;
                    }
                    const usernameCheck = validateUsername(cleanUsername);
                    if (!usernameCheck.valid) {
                      pushNotice('error', usernameCheck.message || 'Invalid Custodian Handle.');
                      return;
                    }

                    setConfirmState({
                      title: 'Confirm Custodian Profile Update',
                      message: 'Save these updates to your Laboratory Custodian profile?',
                      details: [
                        { label: 'Full Name', value: cleanFullName },
                        { label: 'Role / Title', value: cleanTitle },
                        { label: 'Handle', value: `@${cleanUsername}` },
                      ],
                      confirmLabel: 'Save Profile',
                      action: async () => {
                        const res = await updateAdminProfile({
                          fullName: cleanFullName,
                          title: cleanTitle,
                          username: cleanUsername,
                        });
                        pushNotice(res.ok ? 'success' : 'error', res.message);
                      },
                    });
                  }}
                  className={s.settingsCard}
                >
                  <div className={s.settingsCardHeader}>
                    <div className={s.settingsIconBox}>
                      <UserCheck className={s.settingsIcon} />
                    </div>
                    <div>
                      <h2 className={s.cardTitle}>
                        Active Laboratory Custodian
                      </h2>
                      <p className={s.settingsSub}>
                        Update the assigned custodian&apos;s display name, title, or handle.
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className={s.fieldLabel}>
                      Custodian Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={custFullName}
                      onChange={(e) => setCustFullName(e.target.value)}
                      placeholder="e.g., Engr. Marco Villanueva"
                      className={s.fieldInput}
                    />
                  </div>

                  <div>
                    <label className={s.fieldLabel}>
                      Role / Position Title
                    </label>
                    <input
                      type="text"
                      required
                      value={custTitle}
                      onChange={(e) => setCustTitle(e.target.value)}
                      placeholder="e.g., Lead Lab Custodian"
                      className={s.fieldInput}
                    />
                  </div>

                  <div>
                    <label className={s.fieldLabel}>
                      Custodian Handle
                    </label>
                    <input
                      type="text"
                      required
                      value={custUsername}
                      onChange={(e) => setCustUsername(e.target.value)}
                      placeholder="admin"
                      className={s.fieldInputMono}
                    />
                  </div>

                  <div className={s.settingsSubmitWrap}>
                    <button
                      type="submit"
                      className={s.btnSaveProfile}
                    >
                      Save Custodian Profile
                    </button>
                  </div>
                </form>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!credCurrentPw || credCurrentPw.trim().length === 0 || /\s/.test(credCurrentPw)) {
                      pushNotice('error', 'Enter your current password without spaces.');
                      return;
                    }
                    const cleanNewUsername = credNewUsername.trim().toLowerCase();
                    const uCheck = validateUsername(cleanNewUsername);
                    if (!uCheck.valid) {
                      pushNotice('error', uCheck.message || 'Invalid admin username.');
                      return;
                    }
                    const pwCheck = validatePassword(credNewPw);
                    if (!pwCheck.valid) {
                      pushNotice('error', pwCheck.message || 'Invalid new password.');
                      return;
                    }
                    if (credNewPw !== credConfirmPw) {
                      pushNotice('error', 'New password and confirmation do not match.');
                      return;
                    }

                    setConfirmState({
                      title: 'Confirm Admin Credential Change',
                      message: 'Update your Admin Console login username and password?',
                      details: [
                        { label: 'Current Username', value: `@${currentAdmin.username}` },
                        { label: 'New Username', value: `@${cleanNewUsername}` },
                      ],
                      confirmLabel: 'Update Credentials',
                      variant: 'warning',
                      action: async () => {
                        const res = await updateAdminCredentials({
                          currentPassword: credCurrentPw,
                          newUsername: cleanNewUsername,
                          newPassword: credNewPw,
                        });
                        pushNotice(res.ok ? 'success' : 'error', res.message);
                        if (res.ok) {
                          setCredCurrentPw('');
                          setCredNewPw('');
                          setCredConfirmPw('');
                          setCustUsername(cleanNewUsername);
                        }
                      },
                    });
                  }}
                  className={s.settingsCard}
                >
                  <div className={s.settingsCardHeader}>
                    <div className={s.settingsIconBox}>
                      <KeyRound className={s.settingsIcon} />
                    </div>
                    <div>
                      <h2 className={s.cardTitle}>
                        Admin Login Credentials
                      </h2>
                      <p className={s.settingsSub}>
                        Change your administrator sign-in username and password (no spaces allowed).
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className={s.fieldLabel}>
                      Admin Sign-In Username
                    </label>
                    <input
                      type="text"
                      required
                      value={credNewUsername}
                      onChange={(e) => setCredNewUsername(e.target.value)}
                      placeholder="custodian_admin"
                      className={s.fieldInputMono}
                    />
                  </div>

                  <div>
                    <label className={s.fieldLabel}>
                      Current Password
                    </label>
                    <div className={s.passwordWrap}>
                      <input
                        type={showCredCurrentPw ? 'text' : 'password'}
                        required
                        value={credCurrentPw}
                        onChange={(e) => setCredCurrentPw(e.target.value)}
                        placeholder="Enter current password"
                        autoComplete="current-password"
                        className={s.passwordInput}
                      />
                      <button
                        type="button"
                        onClick={() => setShowCredCurrentPw((prev) => !prev)}
                        className={s.passwordToggle}
                        aria-label={showCredCurrentPw ? 'Hide current password' : 'Show current password'}
                      >
                        {showCredCurrentPw ? <EyeOff className={s.iconMd} /> : <Eye className={s.iconMd} />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className={s.fieldLabel}>
                      New Password
                    </label>
                    <div className={s.passwordWrap}>
                      <input
                        type={showCredNewPw ? 'text' : 'password'}
                        required
                        value={credNewPw}
                        onChange={(e) => setCredNewPw(e.target.value)}
                        placeholder="Min 8 chars, letters + numbers, no spaces"
                        autoComplete="new-password"
                        className={s.passwordInput}
                      />
                      <button
                        type="button"
                        onClick={() => setShowCredNewPw((prev) => !prev)}
                        className={s.passwordToggle}
                        aria-label={showCredNewPw ? 'Hide new password' : 'Show new password'}
                      >
                        {showCredNewPw ? <EyeOff className={s.iconMd} /> : <Eye className={s.iconMd} />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className={s.fieldLabel}>
                      Confirm New Password
                    </label>
                    <div className={s.passwordWrap}>
                      <input
                        type={showCredConfirmPw ? 'text' : 'password'}
                        required
                        value={credConfirmPw}
                        onChange={(e) => setCredConfirmPw(e.target.value)}
                        placeholder="Re-enter new password"
                        autoComplete="new-password"
                        className={s.passwordInput}
                      />
                      <button
                        type="button"
                        onClick={() => setShowCredConfirmPw((prev) => !prev)}
                        className={s.passwordToggle}
                        aria-label={showCredConfirmPw ? 'Hide confirm password' : 'Show confirm password'}
                      >
                        {showCredConfirmPw ? <EyeOff className={s.iconMd} /> : <Eye className={s.iconMd} />}
                      </button>
                    </div>
                  </div>

                  <div className={s.settingsSubmitWrap}>
                    <button
                      type="submit"
                      className={s.btnUpdatePw}
                    >
                      Update Login Credentials
                    </button>
                  </div>
                </form>
              </div>
            </motion.section>
          )}
        </main>
      </div>

      <AnimatePresence>
        {rejectTarget && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className={s.modalBackdrop}
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className={s.modalCardMd}
            >
              <h2 className={s.modalTitle}>
                Reject Borrow Request ({rejectTarget.id})
              </h2>
              <p className={s.modalSub}>
                {rejectTarget.studentName} requested {rejectTarget.quantity}× {rejectTarget.equipmentName}.
              </p>
              <form onSubmit={handleConfirmReject} className={s.modalForm}>
                <div>
                  <label className={s.fieldLabel}>
                    Reason for Rejection
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="Enter reason (e.g., Reserved for class lab exam, quantity limit)..."
                    className={s.modalInput}
                  />
                </div>
                <div className={s.modalActions}>
                  <button
                    type="button"
                    onClick={() => setRejectTarget(null)}
                    className={s.btnModalCancel}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className={s.btnModalDanger}
                  >
                    Confirm Rejection
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {returnTarget && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className={s.modalBackdrop}
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className={s.modalCardMd}
            >
              <h2 className={s.modalTitle}>
                Confirm Equipment Return ({returnTarget.id})
              </h2>
              <p className={s.modalSub}>
                Inspect {returnTarget.quantity}× {returnTarget.equipmentName} returned by{' '}
                {returnTarget.studentName}.
              </p>
              <form onSubmit={handleConfirmReturn} className={s.modalForm}>
                <div>
                  <label className={s.fieldLabel}>
                    Returned Equipment Condition
                  </label>
                  <select
                    value={returnCondition}
                    onChange={(e) => setReturnCondition(e.target.value as EquipmentCondition)}
                    className={s.modalSelect}
                  >
                    <option value="Good">Good (Restores borrowable stock)</option>
                    <option value="Fair">Fair</option>
                    <option value="Damaged">Damaged (Locks item from borrowing)</option>
                    <option value="Under Repair">Under Repair (Locks item for maintenance)</option>
                  </select>
                </div>
                <div>
                  <label className={s.fieldLabel}>
                    Inspection Note (Optional)
                  </label>
                  <input
                    type="text"
                    value={returnNote}
                    onChange={(e) => setReturnNote(e.target.value)}
                    placeholder="e.g., All cables & accessories intact"
                    className={s.modalInput}
                  />
                </div>
                <div className={s.modalActions}>
                  <button
                    type="button"
                    onClick={() => setReturnTarget(null)}
                    className={s.btnModalCancel}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className={s.btnModalPrimary}
                  >
                    Mark as Returned
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {eqModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className={s.modalBackdrop}
            role="dialog"
            aria-modal="true"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className={s.modalCardEquip}
            >
              <div className={s.modalHeaderRow}>
                <h2 className={s.modalTitle}>
                  {editingEq ? `Edit Equipment (${editingEq.assetCode})` : 'Add New Lab Equipment'}
                </h2>
                <button
                  type="button"
                  onClick={() => setEqModalOpen(false)}
                  className={s.modalCloseBtn}
                >
                  <X className={s.iconMd} />
                </button>
              </div>

              <form onSubmit={handleSaveEquipment} className={s.modalFormSpacious}>
                <div className={s.photoBox}>
                  <div className={s.photoHeader}>
                    <span className={s.photoTitle}>
                      <ImagePlus className={s.photoTitleIcon} />
                      Equipment Photo
                    </span>
                    {eqImageUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          setEqImageUrl('');
                          setEqImageError('');
                        }}
                        className={s.photoRemoveBtn}
                      >
                        Remove Custom Photo
                      </button>
                    )}
                  </div>

                  <div className={s.photoBody}>
                    <EquipmentThumbnail
                      category={eqCategory || 'Equipment'}
                      name={eqName || eqCategory || 'Equipment'}
                      imageUrl={eqImageUrl || undefined}
                      className={s.photoPreview}
                    />
                    <div className={s.photoControls}>
                      <label className={s.photoUploadLabel}>
                        <Upload className={s.iconSm} />
                        <span>{eqImageUrl ? 'Change Photo' : 'Upload Photo'}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleEquipmentImageUpload}
                          className={s.srOnly}
                        />
                      </label>
                      <input
                        type="url"
                        value={eqImageUrl.startsWith('data:') ? '' : eqImageUrl}
                        onChange={(e) => {
                          setEqImageError('');
                          setEqImageUrl(e.target.value);
                        }}
                        placeholder="Or paste an image URL (https://...)"
                        className={s.photoUrlInput}
                      />
                      <p className={s.photoHint}>
                        {eqImageUrl.startsWith('data:')
                          ? 'Custom uploaded photo ready. Default category image is used if removed.'
                          : 'Optional: upload a photo of new equipment or leave blank for category default.'}
                      </p>
                      {eqImageError && <p className={s.photoError}>{eqImageError}</p>}
                    </div>
                  </div>
                </div>

                <div className={s.equipModalGrid2}>
                  <div>
                    <label className={s.fieldLabel}>
                      Asset Code
                    </label>
                    <input
                      type="text"
                      required
                      value={eqAssetCode}
                      onChange={(e) => setEqAssetCode(e.target.value)}
                      placeholder="LAB-LAP-09"
                      className={s.modalInputMono}
                    />
                  </div>
                  <div>
                    <label className={s.fieldLabel}>
                      Category
                    </label>
                    <select
                      value={eqCategory}
                      onChange={(e) => setEqCategory(e.target.value)}
                      className={s.modalSelect}
                    >
                      {availableCategories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className={s.fieldLabel}>
                    Equipment Name
                  </label>
                  <input
                    type="text"
                    required
                    value={eqName}
                    onChange={(e) => setEqName(e.target.value)}
                    placeholder="e.g., Dell Latitude 5440"
                    className={s.modalInput}
                  />
                </div>

                <div>
                  <label className={s.fieldLabel}>
                    Specifications
                  </label>
                  <input
                    type="text"
                    required
                    value={eqSpecs}
                    onChange={(e) => setEqSpecs(e.target.value)}
                    placeholder="e.g., Core i7 · 16GB RAM · 512GB SSD"
                    className={s.modalInput}
                  />
                </div>

                <div className={s.equipModalGrid3}>
                  <div>
                    <label className={s.fieldLabel}>
                      Total Qty
                    </label>
                    <input
                      type="number"
                      min={editingEq ? 0 : 1}
                      required
                      value={eqTotalQty}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setEqTotalQty(val);
                        if (!editingEq) setEqAvailQty(val);
                      }}
                      className={s.modalInputNum}
                    />
                  </div>
                  {editingEq && (
                    <div>
                      <label className={s.fieldLabel}>
                        Available Qty (calculated)
                      </label>
                      <input
                        type="number"
                        value={eqAvailQty}
                        readOnly
                        className={s.modalInputNum}
                      />
                      <p className="mt-1 text-xs text-slate-500">
                        Availability is calculated from approved and borrowed requests.
                      </p>
                    </div>
                  )}
                  <div className={editingEq ? '' : 'sm:col-span-2'}>
                    <label className={s.fieldLabel}>
                      Condition
                    </label>
                    <select
                      value={eqCondition}
                      onChange={(e) => setEqCondition(e.target.value as EquipmentCondition)}
                      className={s.modalSelect}
                    >
                      <option value="Good">Good</option>
                      <option value="Fair">Fair</option>
                      <option value="Damaged">Damaged (Not Borrowable)</option>
                      <option value="Under Repair">Under Repair (Not Borrowable)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className={s.fieldLabel}>
                    Storage Location
                  </label>
                  <input
                    type="text"
                    required
                    value={eqLocation}
                    onChange={(e) => setEqLocation(e.target.value)}
                    placeholder="Rack A1 · Lab 201"
                    className={s.modalInput}
                  />
                </div>

                <div className={s.modalActionsBordered}>
                  <button
                    type="button"
                    onClick={() => setEqModalOpen(false)}
                    className={s.btnModalCancel}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className={s.btnModalMoss}
                  >
                    {editingEq ? 'Save Changes' : 'Add Equipment'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {deleteTarget && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className={s.modalBackdrop}
            role="dialog"
            aria-modal="true"
            onClick={() => setDeleteTarget(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className={s.modalCardMdDanger}
            >
              <div className={s.modalConfirmHeaderRow}>
                <div className={s.modalConfirmTitleRow}>
                  <div className={s.dangerIconBox}>
                    <AlertOctagon className={s.iconLgRed} />
                  </div>
                  <div>
                    <h2 className={s.modalTitle}>
                      Confirm Equipment Deletion
                    </h2>
                    <p className={s.modalSubRelaxed}>
                      Are you sure you want to permanently remove this equipment from the laboratory inventory?
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  className={s.modalCloseBtn}
                  aria-label="Close confirmation"
                >
                  <X className={s.iconMd} />
                </button>
              </div>

              <div className={s.deletePreviewBox}>
                <EquipmentThumbnail
                  category={deleteTarget.category}
                  name={deleteTarget.name}
                  imageUrl={deleteTarget.imageUrl}
                  className={s.deletePreviewThumb}
                />
                <div className={s.deletePreviewInfo}>
                  <p className={s.deletePreviewTitle}>
                    {deleteTarget.name}
                  </p>
                  <p className={s.deletePreviewMeta}>
                    <span className={s.equipTableCode}>{deleteTarget.assetCode}</span>
                    <span className={s.equipTableDot} aria-hidden="true">·</span>
                    <span>{deleteTarget.category}</span>
                    <span className={s.equipTableDot} aria-hidden="true">·</span>
                    <span className={s.pendingDateSpan}>
                      {deleteTarget.availableQuantity}/{deleteTarget.totalQuantity} units
                    </span>
                  </p>
                </div>
              </div>

              <p className={s.dangerNotice}>
                This action cannot be undone and will also clear any pending waitlist entries for this item.
              </p>

              <div className={s.modalConfirmActionsBordered}>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(null)}
                  className={s.btnModalCancelTransition}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const res = await deleteEquipment(deleteTarget.id);
                    pushNotice(res.ok ? 'success' : 'error', res.message);
                    setDeleteTarget(null);
                  }}
                  className={s.btnModalDangerIcon}
                >
                  <Trash2 className={s.iconSm} />
                  <span>Delete Equipment</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {blockTarget && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className={s.modalBackdrop}
            role="dialog"
            aria-modal="true"
            onClick={() => setBlockTarget(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className={s.modalCardBlock(blockTarget.student.isBlocked)}
            >
              <div className={s.modalConfirmHeaderRow}>
                <div className={s.modalConfirmTitleRow}>
                  <div className={s.blockIconBox(blockTarget.student.isBlocked)}>
                    {blockTarget.student.isBlocked ? (
                      <ShieldCheck className={s.iconLgMoss} />
                    ) : (
                      <ShieldAlert className={s.iconLgRed} />
                    )}
                  </div>
                  <div>
                    <h2 className={s.modalTitle}>
                      {blockTarget.student.isBlocked
                        ? 'Confirm Student Unblock'
                        : 'Confirm Student Block'}
                    </h2>
                    <p className={s.modalSubRelaxed}>
                      {blockTarget.student.isBlocked
                        ? 'Are you sure you want to unblock this student and restore their borrowing privileges?'
                        : 'Are you sure you want to block this student from submitting new borrow requests?'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setBlockTarget(null)}
                  className={s.modalCloseBtn}
                  aria-label="Close confirmation"
                >
                  <X className={s.iconMd} />
                </button>
              </div>

              <div className={s.blockStudentBox}>
                <p className={s.blockStudentTitle}>
                  {blockTarget.student.fullName}
                </p>
                <p className={s.blockStudentMeta}>
                  <span className={s.equipTableCode}>{blockTarget.student.studentId}</span>
                  <span className={s.equipTableDot} aria-hidden="true">·</span>
                  <span>{blockTarget.student.courseYear}</span>
                  {typeof blockTarget.overdueCount === 'number' && blockTarget.overdueCount > 0 && (
                    <>
                      <span className={s.equipTableDot} aria-hidden="true">·</span>
                      <span className={s.blockStudentOverdue}>
                        {blockTarget.overdueCount} overdue
                      </span>
                    </>
                  )}
                </p>
                {blockTarget.student.isBlocked && blockTarget.student.blockedReason && (
                  <p className={s.blockReasonCurrent}>
                    Current reason: {blockTarget.student.blockedReason}
                  </p>
                )}
              </div>

              {!blockTarget.student.isBlocked ? (
                <div className={s.blockReasonWrap}>
                  <div>
                    <label className={s.fieldLabel}>
                      Reason (optional)
                    </label>
                    <input
                      type="text"
                      value={blockTarget.reason ?? ''}
                      onChange={(e) =>
                        setBlockTarget((prev) =>
                          prev ? { ...prev, reason: e.target.value } : null
                        )
                      }
                      placeholder="e.g., Overdue laboratory equipment"
                      className={s.blockReasonInput}
                    />
                  </div>
                  <p className={s.dangerNotice}>
                    Blocking prevents new borrow requests and waitlist signups until you unblock this account.
                  </p>
                </div>
              ) : (
                <p className={s.mossNotice}>
                  Unblocking immediately restores equipment borrowing and waitlist access for this student.
                </p>
              )}

              <div className={s.modalConfirmActionsBordered}>
                <button
                  type="button"
                  onClick={() => setBlockTarget(null)}
                  className={s.btnModalCancelTransition}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const res = await toggleBlockStudent(
                      blockTarget.student.studentId,
                      blockTarget.student.isBlocked
                        ? undefined
                        : blockTarget.reason?.trim() || 'Restricted by Lab Admin.'
                    );
                    pushNotice(res.ok ? 'success' : 'error', res.message);
                    setBlockTarget(null);
                  }}
                  className={s.btnBlockConfirm(blockTarget.student.isBlocked)}
                >
                  {blockTarget.student.isBlocked ? (
                    <>
                      <ShieldCheck className={s.iconSm} />
                      <span>Unblock Student</span>
                    </>
                  ) : (
                    <>
                      <ShieldAlert className={s.iconSm} />
                      <span>Block Student</span>
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {deleteStudentTarget && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className={s.modalBackdrop}
            role="dialog"
            aria-modal="true"
            onClick={() => setDeleteStudentTarget(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className={s.modalCardMdDanger}
            >
              <div className={s.modalConfirmHeaderRow}>
                <div className={s.modalConfirmTitleRow}>
                  <div className={s.dangerIconBox}>
                    <AlertOctagon className={s.iconLgRed} />
                  </div>
                  <div>
                    <h2 className={s.modalTitle}>
                      Confirm Student Deletion
                    </h2>
                    <p className={s.modalSubRelaxed}>
                      Are you sure you want to permanently delete this student account from the laboratory roster?
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDeleteStudentTarget(null)}
                  className={s.modalCloseBtn}
                  aria-label="Close confirmation"
                >
                  <X className={s.iconMd} />
                </button>
              </div>

              <div className={s.blockStudentBox}>
                <p className={s.blockStudentTitle}>
                  {deleteStudentTarget.student.fullName}
                </p>
                <p className={s.blockStudentMeta}>
                  <span className={s.equipTableCode}>{deleteStudentTarget.student.studentId}</span>
                  <span className={s.equipTableDot} aria-hidden="true">·</span>
                  <span>{deleteStudentTarget.student.courseYear}</span>
                  {deleteStudentTarget.activeCount > 0 && (
                    <>
                      <span className={s.equipTableDot} aria-hidden="true">·</span>
                      <span className={s.pendingDateSpan}>
                        {deleteStudentTarget.activeCount} active
                      </span>
                    </>
                  )}
                  {deleteStudentTarget.overdueCount > 0 && (
                    <>
                      <span className={s.equipTableDot} aria-hidden="true">·</span>
                      <span className={s.blockStudentOverdue}>
                        {deleteStudentTarget.overdueCount} overdue
                      </span>
                    </>
                  )}
                </p>
              </div>

              <p className={s.dangerNotice}>
                {deleteStudentTarget.activeCount > 0 || deleteStudentTarget.overdueCount > 0
                  ? 'This student currently has active or overdue equipment records and cannot be deleted until all items are returned.'
                  : 'This action cannot be undone and will remove their login access along with any pending requests or waitlist entries.'}
              </p>

              <div className={s.modalConfirmActionsBordered}>
                <button
                  type="button"
                  onClick={() => setDeleteStudentTarget(null)}
                  className={s.btnModalCancelTransition}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const res = await deleteStudent(deleteStudentTarget.student.studentId);
                    pushNotice(res.ok ? 'success' : 'error', res.message);
                    setDeleteStudentTarget(null);
                  }}
                  className={s.btnModalDangerIcon}
                >
                  <Trash2 className={s.iconSm} />
                  <span>Delete Student</span>
                </button>
              </div>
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
