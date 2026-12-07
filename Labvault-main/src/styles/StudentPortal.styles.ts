export const studentPortalStyles = {
  stepperRejectedWrap: 'flex items-center gap-2 text-xs text-slate-500',
  stepperRejectedText: 'font-medium text-red-700',
  stepperGrid: 'grid grid-cols-4 gap-1.5 sm:gap-2 pt-2',
  stepperStep: 'space-y-1 min-w-0',
  stepperBar: (overdueStep: boolean, done: boolean) =>
    `h-1.5 rounded-full transition-colors ${
      overdueStep ? 'bg-red-600' : done ? 'bg-[#315C43]' : 'bg-[#D5E1D2]'
    }`,
  stepperLabel: (overdueStep: boolean, done: boolean) =>
    `text-[10px] sm:text-[11px] font-medium truncate ${
      overdueStep ? 'text-red-700' : done ? 'text-[#193B2A]' : 'text-slate-400'
    }`,

  page: 'min-h-screen bg-[#F4F7F2] flex',
  mobileBackdrop: 'fixed inset-0 bg-[#193B2A]/50 z-30 lg:hidden',
  sidebar: (mobileMenuOpen: boolean) =>
    `fixed lg:sticky top-0 left-0 z-40 h-screen w-64 max-w-[85vw] bg-[#193B2A] text-[#F4F7F2] border-r border-[#315C43] flex flex-col justify-between overflow-y-auto transition-transform duration-150 ${
      mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
    }`,
  sidebarHeader: 'h-16 px-5 border-b border-[#315C43] flex items-center justify-between',
  sidebarBrand: 'flex items-center gap-3 min-w-0',
  sidebarLogo:
    'w-9 h-9 object-contain shrink-0 rounded-full bg-white p-0.5 ring-1 ring-[#8FAF91]/50',
  sidebarTitleWrap: 'min-w-0',
  sidebarTitle: 'font-display text-base font-bold tracking-tight text-white block leading-tight',
  sidebarSubtitle: 'text-[10.5px] text-[#8FAF91] block leading-tight',
  sidebarCloseBtn: 'lg:hidden p-1.5 text-[#D5E1D2] hover:text-white',
  navSection: 'px-4 py-5',
  navSectionLabel: 'px-2 text-xs font-medium text-[#8FAF91]',
  navList: 'mt-2.5 space-y-1',
  navIcon: 'w-4 h-4',
  navButton: (isActive: boolean) =>
    `w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
      isActive
        ? 'bg-[#315C43] text-white shadow-sm'
        : 'text-[#D5E1D2] hover:bg-[#315C43]/45 hover:text-white'
    }`,
  navButtonLeft: 'flex items-center gap-2.5',
  navCount: (isActive: boolean) =>
    `font-mono text-xs tabular-nums font-semibold px-1.5 py-0.5 rounded ${
      isActive ? 'bg-[#193B2A] text-[#F4F7F2]' : 'text-[#8FAF91]'
    }`,

  sidebarFooter: 'p-4 border-t border-[#315C43] bg-[#193B2A]',
  accountCard: 'p-3 rounded-lg bg-[#315C43]/35 border border-[#8FAF91]/25 mb-3',
  accountName: 'text-sm font-semibold text-white truncate',
  accountMeta: 'mt-0.5 font-mono text-xs text-[#D5E1D2] truncate',
  logoutBtn:
    'w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-[#F4F7F2] bg-[#315C43]/60 hover:bg-[#315C43] border border-[#8FAF91]/30 rounded-md transition-colors',

  contentCol: 'flex-1 min-w-0 flex flex-col',
  topHeader:
    'sticky top-0 z-20 h-14 sm:h-16 bg-white/95 backdrop-blur-xs border-b border-[#D5E1D2] px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4',
  topHeaderLeft: 'flex items-center gap-2 sm:gap-3 min-w-0',
  mobileMenuBtn: 'lg:hidden p-2 text-[#193B2A] hover:bg-[#F4F7F2] rounded-md border border-[#D5E1D2] shrink-0',
  breadcrumbWrap: 'flex items-center gap-2 text-sm truncate min-w-0',
  breadcrumbRole: 'text-[#8FAF91] hidden sm:inline',
  breadcrumbSep: 'text-[#D5E1D2] hidden sm:inline',
  breadcrumbTitle: 'font-display font-semibold text-[#193B2A] truncate text-sm sm:text-base',
  topHeaderRight: 'flex items-center gap-2 sm:gap-4 shrink-0',
  dateBadge:
    'hidden md:inline-flex items-center gap-1.5 font-mono text-xs text-[#315C43] tabular-nums whitespace-nowrap',
  requestBorrowTopBtn:
    'inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 text-xs font-semibold text-white bg-[#315C43] hover:bg-[#193B2A] disabled:bg-slate-300 disabled:cursor-not-allowed rounded-md transition-colors whitespace-nowrap shrink-0 shadow-xs',

  main: 'flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto space-y-5 sm:space-y-6',

  blockedAlert: 'p-4 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3',
  alertIconRed: 'w-5 h-5 text-red-700 shrink-0 mt-0.5',
  alertTitleRed: 'text-sm font-semibold text-red-900',
  alertTextRed: 'mt-0.5 text-xs text-red-800',
  overdueAlert:
    'p-4 bg-red-50 border border-red-300 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-3',
  overdueAlertLeft: 'flex items-start gap-3',
  overdueAlertBtn:
    'px-3.5 py-2 text-xs font-medium text-red-800 bg-white border border-red-300 hover:bg-red-100 rounded-md whitespace-nowrap shrink-0 self-start sm:self-auto',

  toast: (type: 'success' | 'error') =>
    `px-4 py-3 rounded-lg border flex items-center justify-between gap-4 text-xs font-medium shadow-xs ${
      type === 'success'
        ? 'bg-white border-[#8FAF91] text-[#193B2A]'
        : 'bg-red-50 border-red-200 text-red-800'
    }`,
  toastContent: 'flex items-center gap-2 min-w-0',
  toastIconSuccess: 'w-4 h-4 text-[#315C43] shrink-0',
  toastDismissBtn: 'p-1 hover:opacity-75 shrink-0',

  sectionStack: 'space-y-5 sm:space-y-6',
  sectionStackCompact: 'space-y-4 sm:space-y-5',
  heroCard: 'rounded-xl bg-[#193B2A] border border-[#315C43] text-white shadow-sm',
  heroInner: 'p-4 sm:p-6 lg:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-5 lg:gap-6',
  heroTextCol: 'max-w-xl',
  heroEyebrow: 'text-xs font-medium text-[#D5E1D2]',
  heroHeading: 'mt-1.5 font-display text-xl sm:text-2xl font-bold text-white text-balance',
  heroDesc: 'mt-2 text-xs sm:text-sm text-[#D5E1D2] leading-relaxed',
  heroStatsGrid: 'grid grid-cols-3 gap-2 sm:gap-3 w-full lg:w-auto shrink-0',
  heroStatBtn:
    'text-left bg-[#315C43]/65 hover:bg-[#315C43] border border-[#8FAF91]/35 rounded-lg px-2.5 sm:px-4 py-2.5 sm:py-3 transition-colors min-w-0',
  heroStatLabel: 'text-[10px] sm:text-[11px] text-[#D5E1D2] truncate',
  heroStatValueWhite: 'mt-1 font-mono text-lg sm:text-xl font-semibold text-white tabular-nums',
  heroStatValueAmber: 'mt-1 font-mono text-lg sm:text-xl font-semibold text-amber-200 tabular-nums',
  heroStatValueSage: 'mt-1 font-mono text-lg sm:text-xl font-semibold text-[#8FAF91] tabular-nums',

  filterCard: 'bg-white border border-[#D5E1D2] rounded-xl p-4 space-y-4 shadow-xs',
  filterTopRow: 'flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4',
  searchWrap: 'relative flex-1 max-w-md',
  searchIcon: 'w-4 h-4 text-[#8FAF91] absolute left-3 top-1/2 -translate-y-1/2',
  searchInput:
    'w-full pl-9 pr-4 py-2 text-sm bg-[#F4F7F2] border border-[#D5E1D2] rounded-md focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#315C43] focus:border-[#315C43]',
  filterRightControls: 'flex flex-wrap items-center justify-between md:justify-end gap-3 sm:gap-4',
  showingCount: 'text-xs text-slate-600 tabular-nums',
  showingCountStrong: 'font-semibold text-[#193B2A]',
  viewToggleWrap: 'inline-flex items-center p-1 bg-[#F4F7F2] border border-[#D5E1D2] rounded-md',
  viewToggleBtn: (active: boolean) =>
    `inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded transition-colors ${
      active ? 'bg-[#193B2A] text-white' : 'text-[#315C43] hover:text-[#193B2A]'
    }`,

  chipRow: 'flex flex-wrap items-center gap-1.5',
  chipBtn: (active: boolean) =>
    `px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
      active
        ? 'bg-[#193B2A] text-white'
        : 'bg-[#F4F7F2] text-[#315C43] hover:bg-[#D5E1D2]/70 hover:text-[#193B2A]'
    }`,

  emptyCard: 'bg-white border border-[#D5E1D2] rounded-xl p-12 text-center',
  emptyTitle: 'text-sm font-medium text-[#193B2A]',
  emptyDesc: 'mt-1 text-xs text-slate-500',
  emptyResetBtn:
    'mt-4 px-4 py-2 text-xs font-medium text-[#193B2A] bg-[#D5E1D2]/60 hover:bg-[#D5E1D2] rounded-md',
  emptyPrimaryBtn:
    'mt-4 px-4 py-2 text-xs font-medium text-white bg-[#315C43] hover:bg-[#193B2A] rounded-md',

  gridWrap: 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5',
  eqCard: (isDamaged: boolean) =>
    `group bg-white border rounded-xl overflow-hidden flex flex-col justify-between transition-all duration-150 hover:shadow-md hover:-translate-y-0.5 ${
      isDamaged ? 'border-red-200 bg-red-50/15' : 'border-[#D5E1D2] hover:border-[#8FAF91]'
    }`,
  eqThumbBtn: 'w-full block text-left relative border-b border-[#D5E1D2]/80 bg-[#F4F7F2] overflow-hidden',
  eqThumbImg: 'w-full h-44 transition-transform duration-200 group-hover:scale-[1.02]',
  eqThumbBadge:
    'absolute top-3 right-3 bg-white/95 backdrop-blur-xs border border-[#D5E1D2] rounded-md px-2.5 py-1 shadow-xs',
  eqCardBody: 'p-5',
  eqMeta: 'text-xs text-[#315C43] font-medium',
  eqMetaDot: 'mx-1.5 text-[#8FAF91]',
  eqTitleBtn:
    'mt-1.5 text-left font-display text-base font-bold text-[#193B2A] hover:text-[#315C43] leading-snug block',
  eqSpecs: 'mt-1 text-xs text-slate-600 line-clamp-1',
  eqLocation: 'mt-2 inline-flex items-center gap-1.5 text-xs text-slate-500',
  eqLocationIcon: 'w-3.5 h-3.5 text-[#8FAF91] shrink-0',

  eqFooter: 'px-5 pb-5 pt-3 border-t border-[#F4F7F2] space-y-3',
  stockHeader: 'flex items-center justify-between text-xs mb-1.5',
  stockLabel: 'text-slate-500',
  stockValue: 'font-mono tabular-nums font-semibold text-[#193B2A]',
  stockTrack: 'w-full h-1.5 bg-[#F4F7F2] rounded-full overflow-hidden',
  stockFill: (unborrowable: boolean, outOfStock: boolean) =>
    `h-full rounded-full transition-all ${
      unborrowable ? 'bg-red-400' : outOfStock ? 'bg-amber-500' : 'bg-[#315C43]'
    }`,
  eqActionRow: 'flex items-center gap-2',
  inspectBtn:
    'inline-flex items-center justify-center p-2.5 text-xs font-medium text-[#193B2A] bg-[#F4F7F2] hover:bg-[#D5E1D2] border border-[#D5E1D2] rounded-md transition-colors shrink-0',
  unborrowableBtn:
    'flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-medium text-red-800 bg-red-50 border border-red-200 rounded-md cursor-not-allowed',
  onWaitlistBox:
    'flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-md',
  joinWaitlistBtn:
    'flex-1 px-3.5 py-2.5 text-xs font-semibold text-amber-950 bg-amber-100 hover:bg-amber-200 disabled:opacity-50 disabled:cursor-not-allowed rounded-md transition-colors',
  borrowCardBtn:
    'flex-1 px-3.5 py-2.5 text-xs font-semibold text-white bg-[#315C43] hover:bg-[#193B2A] disabled:bg-slate-300 disabled:cursor-not-allowed rounded-md transition-colors',

  tableCard: 'bg-white border border-[#D5E1D2] rounded-xl overflow-hidden',
  tableCardShadow: 'bg-white border border-[#D5E1D2] rounded-xl overflow-hidden shadow-xs',
  tableCardHeader: 'px-5 py-4 border-b border-[#D5E1D2]',
  tableCardHeaderFlex: 'px-5 py-4 border-b border-[#D5E1D2] flex items-center justify-between',
  tableCardTitle: 'font-display text-sm font-semibold text-[#193B2A]',
  tableCardSubtitle: 'text-xs text-slate-500',
  tableScroll: 'overflow-x-auto',
  table: 'w-full min-w-[640px] text-left border-collapse',
  theadRow: 'border-b border-[#D5E1D2] bg-[#F4F7F2] text-xs font-semibold text-[#315C43]',
  th: 'py-3 px-4',
  thRight: 'py-3 px-4 text-right',
  tbody: 'divide-y divide-[#D5E1D2]/70 text-sm',
  catalogRow: (isDamaged: boolean) =>
    `hover:bg-[#F4F7F2]/70 transition-colors ${isDamaged ? 'bg-red-50/30' : ''}`,
  tdCompact: 'py-3 px-4',
  tdCompactCat: 'py-3 px-4 text-xs text-slate-700 whitespace-nowrap',
  tdCompactNowrap: 'py-3 px-4 whitespace-nowrap',
  tdCompactQty: 'py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap',
  tdCompactAction: 'py-3 px-4 text-right whitespace-nowrap',
  tableItemBtn: 'flex items-center gap-3 text-left',
  tableItemThumb: 'w-12 h-9 rounded border border-[#D5E1D2] shrink-0',
  tableItemTitle: 'font-medium text-[#193B2A] hover:underline',
  tableItemMeta: 'mt-0.5 text-xs text-slate-500',
  tableItemCode: 'font-mono text-[#315C43]',
  tableQtyValue: (unborrowable: boolean, outOfStock: boolean) =>
    `font-semibold ${
      unborrowable ? 'text-slate-400' : outOfStock ? 'text-amber-700' : 'text-[#193B2A]'
    }`,
  tableQtyTotal: 'text-xs text-slate-400',
  tableUnborrowableBadge:
    'inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-slate-500 bg-slate-100 rounded-md cursor-not-allowed',
  tableWaitlistBadge:
    'inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-md',
  tableJoinWaitlistBtn:
    'px-3.5 py-1.5 text-xs font-medium text-amber-900 bg-amber-100 hover:bg-amber-200 disabled:opacity-50 disabled:cursor-not-allowed rounded-md transition-colors',
  tableBorrowBtn:
    'px-3.5 py-1.5 text-xs font-medium text-white bg-[#315C43] hover:bg-[#193B2A] disabled:bg-slate-300 disabled:cursor-not-allowed rounded-md transition-colors',

  activeSection: 'space-y-3',
  activeGrid: 'grid grid-cols-1 md:grid-cols-2 gap-4',
  activeCard: (isOverdue: boolean) =>
    `rounded-xl border p-4 space-y-3 ${
      isOverdue ? 'bg-red-50/70 border-red-300' : 'bg-white border-[#D5E1D2]'
    }`,
  activeCardTop: 'flex items-start justify-between gap-3',
  activeCardLeft: 'flex items-center gap-3 min-w-0',
  activeCardThumb: 'w-12 h-10 rounded border border-[#D5E1D2] shrink-0',
  activeCardId: 'font-mono text-[11px] text-[#315C43]',
  activeCardTitle: 'text-sm font-semibold text-[#193B2A] truncate',
  activeCardDates: 'flex flex-wrap items-center justify-between gap-1 text-xs text-slate-600 font-mono tabular-nums',
  activeCardOverdue: 'font-sans font-semibold text-red-700',

  statusFilterCard:
    'bg-white border border-[#D5E1D2] rounded-xl p-4 flex flex-wrap items-center justify-between gap-4',
  requestCountText: 'text-xs text-slate-500 tabular-nums',
  requestRow: (isOverdue: boolean) =>
    isOverdue ? 'bg-red-50/80 hover:bg-red-50' : 'hover:bg-[#F4F7F2]/70',
  historyRow: (isOverdue: boolean) =>
    isOverdue ? 'bg-red-50/70' : 'hover:bg-[#F4F7F2]/70',
  tdId: 'py-3.5 px-4 font-mono text-xs font-medium text-[#315C43] whitespace-nowrap',
  tdIdPlain: 'py-3.5 px-4 font-mono text-xs text-[#315C43]',
  tdCell: 'py-3.5 px-4',
  tdTitle: 'font-medium text-[#193B2A]',
  tdSub: 'text-xs text-slate-500',
  tdQty: 'py-3.5 px-4 text-right font-mono tabular-nums',
  tdDate: 'py-3.5 px-4 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap',
  tdDateWrap: 'py-3.5 px-4 font-mono text-xs text-slate-700 tabular-nums',
  tdOverdueText: 'mt-0.5 font-sans font-semibold text-red-700',
  tdPurpose: 'py-3.5 px-4 text-xs text-slate-600 max-w-xs',
  tdPurposeLine: 'line-clamp-2',
  tdAdminNote: 'mt-1 text-red-700 font-medium',
  tdActionRight: 'py-3.5 px-4 text-right whitespace-nowrap',
  cancelBtn:
    'px-3 py-1.5 text-xs font-medium text-[#193B2A] bg-[#F4F7F2] border border-[#D5E1D2] hover:bg-[#D5E1D2] rounded-md',
  mutedDash: 'text-xs text-slate-400',

  waitlistCount: 'font-mono text-xs text-[#315C43] tabular-nums',
  waitlistEmpty: 'p-6 text-xs text-slate-500',
  waitlistList: 'divide-y divide-[#D5E1D2]/70',
  waitlistRow: 'px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3',
  waitlistTitleRow: 'flex flex-wrap items-center gap-2',
  waitlistTitle: 'text-sm font-medium text-[#193B2A]',
  waitlistStatus: (availableOrNotified: boolean) =>
    `text-xs font-medium ${availableOrNotified ? 'text-[#315C43]' : 'text-amber-700'}`,
  waitlistMeta: 'mt-0.5 text-xs text-slate-500 font-mono tabular-nums',
  waitlistActions: 'flex items-center gap-2 shrink-0',
  waitlistBorrowBtn:
    'px-3 py-1.5 text-xs font-medium text-white bg-[#315C43] hover:bg-[#193B2A] rounded-md',

  historyKpiGrid: 'grid grid-cols-1 sm:grid-cols-3 gap-4',
  historyKpiCard: 'bg-white border border-[#D5E1D2] rounded-xl p-5',
  historyKpiLabel: 'text-xs text-slate-500',
  historyKpiDark: 'mt-1 font-mono text-2xl font-semibold text-[#193B2A] tabular-nums',
  historyKpiGreen: 'mt-1 font-mono text-2xl font-semibold text-[#315C43] tabular-nums',
  historyKpiRed: 'mt-1 font-mono text-2xl font-semibold text-red-700 tabular-nums',
  historyEmpty: 'p-10 text-center text-xs text-slate-500',

  modalOverlay: 'fixed inset-0 z-50 bg-[#193B2A]/60 flex items-center justify-center p-3 sm:p-4',
  detailModalCard:
    'bg-white border border-[#D5E1D2] rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-xl',
  detailModalImgWrap: 'relative',
  detailModalImg: 'w-full h-44 sm:h-56 border-b border-[#D5E1D2]',
  detailCloseBtn:
    'absolute top-3 right-3 p-1.5 bg-white/90 hover:bg-white text-[#193B2A] rounded-full shadow-xs border border-[#D5E1D2]',
  detailBody: 'p-4 sm:p-6 space-y-4',
  detailHeaderRow: 'flex items-start justify-between gap-3 sm:gap-4',
  detailTitle: 'mt-1 font-display text-lg sm:text-xl font-bold text-[#193B2A]',
  detailSpecsGrid:
    'grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 bg-[#F4F7F2] border border-[#D5E1D2] rounded-lg text-xs',
  detailSpecLabel: 'text-slate-500',
  detailSpecVal: 'mt-0.5 font-medium text-[#193B2A] break-words',
  detailSpecMono: 'mt-0.5 font-mono font-semibold text-[#193B2A] tabular-nums',
  detailSpecGreen: 'mt-0.5 font-mono font-semibold text-[#315C43] tabular-nums',
  detailFooter: 'pt-2 flex flex-wrap items-center justify-end gap-2 sm:gap-3',
  detailCloseTextBtn:
    'px-4 py-2 text-xs font-medium text-[#193B2A] bg-[#F4F7F2] border border-[#D5E1D2] hover:bg-[#D5E1D2] rounded-md',
  detailDisabledBadge:
    'px-4 py-2 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-md',
  detailWaitlistBtn:
    'px-4 py-2 text-xs font-semibold text-amber-950 bg-amber-100 hover:bg-amber-200 disabled:opacity-50 rounded-md',
  detailBorrowBtn:
    'px-4 py-2 text-xs font-semibold text-white bg-[#315C43] hover:bg-[#193B2A] disabled:bg-slate-300 rounded-md',

  formModalCard:
    'bg-white border border-[#D5E1D2] rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-4 sm:p-6 shadow-xl',
  formModalHeader: 'flex items-center justify-between pb-4 border-b border-[#D5E1D2]',
  formModalTitle: 'font-display text-base font-semibold text-[#193B2A]',
  formModalSub: 'text-xs text-slate-500 mt-0.5',
  modalCloseBtn: 'p-1 text-slate-400 hover:text-[#193B2A]',
  modalForm: 'mt-5 space-y-4',
  fieldLabel: 'block text-xs font-medium text-[#193B2A] mb-1.5',
  selectInput:
    'w-full px-3 py-2 text-sm bg-white border border-[#D5E1D2] rounded-md focus:outline-none focus:ring-2 focus:ring-[#315C43]',
  threeColGrid: 'grid grid-cols-1 sm:grid-cols-3 gap-4',
  monoInput:
    'w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-[#D5E1D2] rounded-md focus:outline-none focus:ring-2 focus:ring-[#315C43]',
  dateInput:
    'w-full px-3 py-2 text-sm font-mono bg-white border border-[#D5E1D2] rounded-md focus:outline-none focus:ring-2 focus:ring-[#315C43]',
  plainMonoInput: 'w-full px-3 py-2 text-sm font-mono tabular-nums bg-white border border-[#D5E1D2] rounded-md',
  plainDateInput: 'w-full px-3 py-2 text-sm font-mono bg-white border border-[#D5E1D2] rounded-md',
  textareaInput:
    'w-full px-3 py-2 text-sm bg-white border border-[#D5E1D2] rounded-md focus:outline-none focus:ring-2 focus:ring-[#315C43]',
  plainTextareaInput: 'w-full px-3 py-2 text-sm bg-white border border-[#D5E1D2] rounded-md',
  fieldHint: 'mt-1 text-xs text-slate-500 tabular-nums',
  modalFooter: 'pt-3 border-t border-[#D5E1D2] flex flex-wrap items-center justify-end gap-2 sm:gap-3',
  modalCancelBtn:
    'px-4 py-2 text-xs font-medium text-[#193B2A] bg-[#F4F7F2] border border-[#D5E1D2] hover:bg-[#D5E1D2] rounded-md',
  modalSubmitBtn:
    'px-4 py-2 text-xs font-medium text-white bg-[#315C43] hover:bg-[#193B2A] rounded-md',

  icon35: 'w-3.5 h-3.5',
  icon4: 'w-4 h-4',
  icon4Red: 'w-3.5 h-3.5 text-red-600',
};
