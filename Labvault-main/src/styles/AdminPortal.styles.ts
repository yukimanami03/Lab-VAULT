export const adminPortalStyles = {
  gaugeWrap: 'flex flex-col sm:flex-row items-center gap-4 sm:gap-5',
  gaugeSvgWrap: 'relative w-28 h-28 shrink-0',
  gaugeSvg: 'w-full h-full -rotate-90',
  gaugeCenter: 'absolute inset-0 flex flex-col items-center justify-center text-center',
  gaugePercent: 'font-mono text-lg font-bold text-[#193B2A] tabular-nums leading-none',
  gaugeReady: 'text-[10px] text-slate-500 mt-0.5',
  gaugeLegendList: 'space-y-2 text-xs w-full sm:flex-1',
  gaugeLegendRow: 'flex items-center justify-between',
  gaugeLegendLabelWrap: 'flex items-center gap-2 text-slate-700',
  gaugeDotAvailable: 'w-2.5 h-2.5 rounded-xs bg-[#315C43]',
  gaugeDotBorrowed: 'w-2.5 h-2.5 rounded-xs bg-[#193B2A]',
  gaugeDotMaint: 'w-2.5 h-2.5 rounded-xs bg-[#D5E1D2]',
  gaugeLegendValue: 'font-mono font-semibold text-[#193B2A] tabular-nums',
  gaugeLegendValueMuted: 'font-mono font-semibold text-slate-600 tabular-nums',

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
  navButton: (isActive: boolean, danger?: boolean, badge?: number) =>
    `w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
      isActive
        ? danger
          ? 'bg-red-700 text-white shadow-sm'
          : 'bg-[#315C43] text-white shadow-sm'
        : danger && (badge ?? 0) > 0
        ? 'text-red-200 hover:bg-red-900/50 hover:text-white'
        : 'text-[#D5E1D2] hover:bg-[#315C43]/45 hover:text-white'
    }`,
  navButtonLeft: 'flex items-center gap-2.5',
  navBadge: (isActive: boolean, danger?: boolean) =>
    `font-mono text-xs tabular-nums font-semibold px-1.5 py-0.5 rounded ${
      danger
        ? 'bg-red-600 text-white'
        : isActive
        ? 'bg-[#193B2A] text-[#F4F7F2]'
        : 'text-[#8FAF91]'
    }`,

  sidebarFooter: 'p-4 border-t border-[#315C43]',
  accountCard: 'p-3 rounded-lg bg-[#315C43]/35 border border-[#8FAF91]/25 mb-3',
  accountName: 'text-sm font-semibold text-white truncate',
  accountTitle: 'mt-0.5 text-xs text-[#D5E1D2] truncate',
  logoutBtn:
    'w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-[#F4F7F2] bg-[#315C43]/60 hover:bg-[#315C43] border border-[#8FAF91]/30 rounded-md transition-colors',

  contentCol: 'flex-1 min-w-0 flex flex-col',
  topHeader:
    'sticky top-0 z-20 h-14 sm:h-16 bg-white/95 backdrop-blur-xs border-b border-[#D5E1D2] px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4',
  topHeaderLeft: 'flex items-center gap-2 sm:gap-3 min-w-0',
  mobileMenuBtn:
    'lg:hidden p-2 text-[#193B2A] hover:bg-[#F4F7F2] rounded-md border border-[#D5E1D2] shrink-0',
  breadcrumbWrap: 'flex items-center gap-2 text-sm truncate min-w-0',
  breadcrumbRole: 'text-[#8FAF91] hidden sm:inline',
  breadcrumbSep: 'text-[#D5E1D2] hidden sm:inline',
  breadcrumbTitle: 'font-display font-semibold text-[#193B2A] truncate text-sm sm:text-base',
  topHeaderRight: 'flex items-center gap-2 sm:gap-3 shrink-0',
  dateBadge:
    'hidden md:inline-flex items-center gap-1.5 font-mono text-xs text-[#315C43] tabular-nums whitespace-nowrap',
  addEquipmentTopBtn:
    'inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 text-xs font-semibold text-white bg-[#315C43] hover:bg-[#193B2A] rounded-md transition-colors whitespace-nowrap shrink-0 shadow-xs',

  main: 'flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto space-y-5 sm:space-y-6',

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
  heroInner: 'p-4 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-5',
  heroEyebrow: 'text-xs font-medium text-[#D5E1D2]',
  heroHeading: 'mt-1 font-display text-lg sm:text-xl lg:text-2xl font-bold text-white',
  heroDesc: 'mt-1 text-xs text-[#D5E1D2]',
  heroUtilPct: 'font-mono font-semibold text-white tabular-nums',
  heroActions: 'flex items-center gap-2.5 shrink-0',
  scanBtn:
    'inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#193B2A] bg-[#F4F7F2] hover:bg-[#D5E1D2] rounded-md transition-colors whitespace-nowrap',

  kpiGrid: 'grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4',
  kpiCard:
    'text-left bg-white border border-[#D5E1D2] hover:border-[#315C43] rounded-xl p-3.5 sm:p-5 transition-all hover:shadow-xs',
  kpiLabel: 'text-xs font-medium text-slate-500',
  kpiValueForest: 'mt-2 font-mono text-xl sm:text-2xl font-semibold text-[#193B2A] tabular-nums',
  kpiValueMoss: 'mt-2 font-mono text-xl sm:text-2xl font-semibold text-[#315C43] tabular-nums',
  kpiValueAmber: 'mt-2 font-mono text-xl sm:text-2xl font-semibold text-amber-700 tabular-nums',
  kpiSubtle: 'mt-1 text-xs text-slate-400 tabular-nums',
  kpiSubtext: 'mt-1 text-xs text-slate-400',
  kpiOverdueCard: (hasOverdue: boolean) =>
    `text-left rounded-xl p-3.5 sm:p-5 border transition-all hover:shadow-xs col-span-2 lg:col-span-1 ${
      hasOverdue
        ? 'bg-red-50 border-red-300 hover:border-red-400'
        : 'bg-white border-[#D5E1D2] hover:border-[#315C43]'
    }`,
  kpiOverdueLabel: (hasOverdue: boolean) =>
    `text-xs font-semibold ${hasOverdue ? 'text-red-700' : 'text-slate-500'}`,
  kpiOverdueValue: (hasOverdue: boolean) =>
    `mt-2 font-mono text-2xl font-semibold tabular-nums ${
      hasOverdue ? 'text-red-700' : 'text-[#193B2A]'
    }`,
  kpiOverdueSub: (hasOverdue: boolean) =>
    `mt-1 text-xs ${hasOverdue ? 'text-red-700' : 'text-slate-400'}`,

  overduePanel: 'bg-red-50 border border-red-300 rounded-xl overflow-hidden shadow-xs',
  overduePanelHeader: 'px-5 py-3.5 border-b border-red-200 flex items-center justify-between gap-4',
  overduePanelTitleWrap: 'flex items-center gap-2 text-red-900',
  overduePanelIcon: 'w-4 h-4 text-red-700',
  overduePanelTitle: 'font-display text-sm font-semibold',
  overduePanelLink: 'text-xs font-semibold text-red-800 hover:underline whitespace-nowrap',
  overduePanelList: 'divide-y divide-red-200',
  overduePanelRow:
    'px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-red-50/70',
  overdueRowTitleWrap: 'flex flex-wrap items-center gap-2 text-sm font-semibold text-red-950',
  overdueRowMetaRed: 'font-mono text-xs text-red-700',
  overdueRowSub: 'mt-0.5 text-xs text-red-800',
  overdueRowActions: 'flex flex-wrap items-center gap-2 shrink-0',
  btnRedSolid: 'px-3 py-1.5 text-xs font-medium text-white bg-red-700 hover:bg-red-800 rounded-md',
  btnRedOutline:
    'px-3 py-1.5 text-xs font-medium text-red-900 bg-white border border-red-300 hover:bg-red-100 rounded-md',

  splitGrid: 'grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start',
  pendingCol: 'lg:col-span-7 bg-white border border-[#D5E1D2] rounded-xl overflow-hidden shadow-xs',
  cardHeaderRow: 'px-4 sm:px-5 py-4 border-b border-[#D5E1D2] flex flex-wrap items-center justify-between gap-2',
  cardTitle: 'font-display text-sm font-semibold text-[#193B2A]',
  cardHeaderLink: 'text-xs font-medium text-[#315C43] hover:text-[#193B2A] hover:underline',
  emptyBoxSm: 'p-8 sm:p-10 text-center text-xs text-slate-500',
  pendingList: 'divide-y divide-[#D5E1D2]/70',
  pendingRow:
    'p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 hover:bg-[#F4F7F2]/50 transition-colors',
  pendingRowLeft: 'flex items-start gap-3 min-w-0',
  pendingThumb: 'w-14 h-11 rounded border border-[#D5E1D2] shrink-0',
  pendingInfoWrap: 'min-w-0',
  pendingTitleRow: 'flex items-center gap-2 flex-wrap',
  pendingId: 'font-mono text-xs text-[#315C43] font-medium',
  pendingEquipName: 'text-sm font-semibold text-[#193B2A] truncate',
  pendingQty: 'font-mono text-xs text-slate-600 tabular-nums',
  pendingStudentMeta: 'mt-0.5 text-xs text-slate-600',
  pendingDateSpan: 'font-mono tabular-nums',
  pendingPurpose: 'mt-0.5 text-xs text-slate-500 line-clamp-1',
  pendingActions: 'flex flex-wrap items-center gap-2 shrink-0',
  btnApproveSm:
    'inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-[#315C43] hover:bg-[#193B2A] rounded-md',
  btnRejectSm:
    'px-3 py-1.5 text-xs font-medium text-[#193B2A] bg-[#F4F7F2] border border-[#D5E1D2] hover:bg-[#D5E1D2] rounded-md',

  insightsCol: 'lg:col-span-5 space-y-5',
  insightCard: 'bg-white border border-[#D5E1D2] rounded-xl p-5 shadow-xs',
  insightCardTitleMb: 'font-display text-sm font-semibold text-[#193B2A] mb-4',
  categoryList: 'mt-4 space-y-3',
  categoryHeader: 'flex items-center justify-between text-xs mb-1',
  categoryName: 'font-medium text-[#193B2A]',
  categoryCount: 'font-mono text-slate-600 tabular-nums',
  progressTrack: 'w-full h-2 bg-[#F4F7F2] rounded-full overflow-hidden',
  progressFill: 'h-full bg-[#315C43] rounded-full transition-all',
  conditionCard: 'bg-white border border-[#D5E1D2] rounded-xl p-5 space-y-4 shadow-xs',
  conditionDesc: 'mt-0.5 text-xs text-slate-500',
  conditionList: 'mt-3 space-y-2',
  conditionRow: 'flex items-center justify-between py-1.5 border-b border-[#F4F7F2] last:border-0',
  conditionCount: 'font-mono text-sm font-semibold text-[#193B2A] tabular-nums',
  waitlistSection: 'pt-3 border-t border-[#D5E1D2]',
  waitlistHeader: 'flex items-center justify-between',
  waitlistTitle: 'text-xs font-semibold text-[#193B2A]',
  waitlistBadge: 'font-mono text-xs text-amber-700 tabular-nums',
  waitlistUl: 'mt-2 space-y-1.5 text-xs text-slate-600',
  waitlistLi: 'flex items-center justify-between gap-2',
  waitlistName: 'truncate',
  waitlistStudentId: 'font-mono text-slate-500 shrink-0',

  filterCard: 'bg-white border border-[#D5E1D2] rounded-xl p-4 space-y-4 shadow-xs',
  filterRowSpread: 'flex flex-col sm:flex-row sm:items-center justify-between gap-3',
  searchWrapSm: 'relative flex-1 max-w-sm',
  searchWrapMd: 'relative flex-1 max-w-md',
  searchWrapStudents: 'relative w-full sm:w-72',
  searchIcon: 'w-4 h-4 text-[#8FAF91] absolute left-3 top-1/2 -translate-y-1/2',
  searchInput:
    'w-full pl-9 pr-4 py-2 text-sm bg-[#F4F7F2] border border-[#D5E1D2] rounded-md focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#315C43]',
  searchInputPlain:
    'w-full pl-9 pr-4 py-2 text-sm bg-[#F4F7F2] border border-[#D5E1D2] rounded-md',
  recordCount: 'text-xs text-slate-500 tabular-nums',
  pillFilterRow: 'flex flex-wrap items-center gap-1.5',
  pillFilterBtn: (active: boolean) =>
    `px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
      active
        ? 'bg-[#193B2A] text-white'
        : 'bg-[#F4F7F2] text-[#315C43] hover:bg-[#D5E1D2]/70'
    }`,
  catFilterBtn: (active: boolean) =>
    `px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
      active
        ? 'bg-[#193B2A] text-white'
        : 'bg-[#F4F7F2] text-[#315C43] hover:bg-[#D5E1D2]/70'
    }`,

  tableCard: 'bg-white border border-[#D5E1D2] rounded-xl overflow-hidden shadow-xs',
  tableCardRed: 'bg-white border border-red-300 rounded-xl overflow-hidden shadow-xs',
  tableScroll: 'overflow-x-auto',
  table: 'w-full min-w-[680px] text-left border-collapse',
  theadRow: 'border-b border-[#D5E1D2] bg-[#F4F7F2] text-xs font-semibold text-[#315C43]',
  theadRowRed: 'border-b border-red-200 bg-red-100/70 text-xs font-semibold text-red-900',
  th: 'py-3 px-4',
  thRight: 'py-3 px-4 text-right',
  tbody: 'divide-y divide-[#D5E1D2]/70 text-sm',
  tbodyRed: 'divide-y divide-red-200 text-sm',
  requestRow: (isOverdue: boolean) =>
    isOverdue ? 'bg-red-50/80 hover:bg-red-50' : 'hover:bg-[#F4F7F2]/70',
  overdueTableRow: 'bg-red-50/90 hover:bg-red-100/70',
  studentRow: (hasOverdue: boolean) =>
    hasOverdue ? 'bg-red-50/60 hover:bg-red-50' : 'hover:bg-[#F4F7F2]/70',
  reportRow: (isOverdue: boolean) =>
    isOverdue ? 'bg-red-50/70' : 'hover:bg-[#F4F7F2]/70',
  equipTableRow: 'hover:bg-[#F4F7F2]/70',

  tdId: 'py-3.5 px-4 font-mono text-xs text-[#315C43] whitespace-nowrap',
  tdPad: 'py-3.5 px-4',
  tdPadRightNum: 'py-3.5 px-4 text-right font-mono tabular-nums',
  tdDates: 'py-3.5 px-4 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap',
  tdStatus: 'py-3.5 px-4 whitespace-nowrap',
  tdActionRight: 'py-3.5 px-4 text-right whitespace-nowrap',
  cellPrimaryText: 'font-medium text-[#193B2A]',
  cellMonoSub: 'font-mono text-xs text-slate-500',
  cellSubClamp: 'text-xs text-slate-500 line-clamp-1',
  inlineActions: 'inline-flex items-center gap-2',
  btnApproveTable:
    'px-3 py-1.5 text-xs font-medium text-white bg-[#315C43] hover:bg-[#193B2A] rounded-md',
  btnRejectTable:
    'px-3 py-1.5 text-xs font-medium text-[#193B2A] bg-[#F4F7F2] border border-[#D5E1D2] hover:bg-[#D5E1D2] rounded-md',
  btnReturnTable: (isOverdue: boolean) =>
    `px-3 py-1.5 text-xs font-medium text-white rounded-md ${
      isOverdue ? 'bg-red-700 hover:bg-red-800' : 'bg-[#193B2A] hover:bg-[#315C43]'
    }`,
  completedText: 'text-xs text-slate-400',

  overdueBanner:
    'bg-red-50 border border-red-300 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4',
  overdueBannerLeft: 'flex items-start gap-3',
  overdueBannerIcon: 'w-5 h-5 text-red-700 shrink-0 mt-0.5',
  overdueBannerTitle: 'font-display text-sm font-semibold text-red-950',
  overdueBannerDesc: 'mt-0.5 text-xs text-red-800',
  overdueScanBtn:
    'inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-red-900 bg-white border border-red-300 hover:bg-red-100 rounded-md whitespace-nowrap shrink-0',
  emptyBoxLg: 'p-12 text-center',
  emptyTitle: 'text-sm font-medium text-[#193B2A]',
  emptySubtitle: 'mt-1 text-xs text-slate-500',
  tdOverdueId: 'py-3.5 px-4 font-mono text-xs font-semibold text-red-900',
  overdueStudentName: 'font-semibold text-red-950',
  overdueStudentId: 'font-mono text-xs text-red-800',
  overdueEquipName: 'font-medium text-red-950',
  overduePurpose: 'text-xs text-red-800',
  tdOverdueQty: 'py-3.5 px-4 text-right font-mono font-semibold text-red-950 tabular-nums',
  tdOverdueDue: 'py-3.5 px-4 font-mono text-xs text-red-900 tabular-nums',
  tdOverdueDays: 'py-3.5 px-4 text-right font-mono text-xs font-bold text-red-700 tabular-nums',

  equipToolbarTop: 'flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4',
  equipToolbarRight: 'flex flex-wrap items-center justify-between lg:justify-end gap-2 sm:gap-3',
  showingText: 'text-xs text-slate-600 tabular-nums',
  showingStrong: 'font-semibold text-[#193B2A]',
  viewToggleWrap: 'inline-flex items-center p-1 bg-[#F4F7F2] border border-[#D5E1D2] rounded-md',
  viewToggleBtn: (active: boolean) =>
    `inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded transition-colors ${
      active ? 'bg-[#193B2A] text-white' : 'text-[#315C43] hover:text-[#193B2A]'
    }`,
  btnAddNewEquip:
    'inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#315C43] hover:bg-[#193B2A] rounded-md whitespace-nowrap',
  emptyEquipCard: 'bg-white border border-[#D5E1D2] rounded-xl p-12 text-center shadow-xs',
  resetFilterBtn:
    'mt-4 px-4 py-2 text-xs font-medium text-[#193B2A] bg-[#D5E1D2]/60 hover:bg-[#D5E1D2] rounded-md',
  equipGridWrap: 'space-y-5',
  equipGrid: 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5',
  equipCard: (isDamaged: boolean) =>
    `group bg-white rounded-xl border flex flex-col justify-between overflow-hidden transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md ${
      isDamaged ? 'border-red-200 bg-red-50/15' : 'border-[#D5E1D2] hover:border-[#8FAF91]'
    }`,
  equipCardThumbWrap: 'relative border-b border-[#D5E1D2]/80 bg-[#F4F7F2] overflow-hidden',
  equipCardThumb: 'w-full h-44 transition-transform duration-200 group-hover:scale-[1.02]',
  equipConditionBadge:
    'absolute top-3 right-3 bg-white/95 backdrop-blur-xs border border-[#D5E1D2] rounded-md px-2.5 py-1 shadow-xs',
  equipCardBody: 'p-5',
  equipCardMeta: 'text-xs text-[#315C43] font-medium',
  equipCardCode: 'font-mono',
  equipCardDot: 'mx-1.5 text-[#8FAF91]',
  equipCardTitle: 'mt-1.5 font-display text-base font-bold text-[#193B2A] leading-snug',
  equipCardSpecs: 'mt-1 text-xs text-slate-600 line-clamp-1',
  equipCardLocation: 'mt-2 text-xs text-slate-500',
  equipCardFooter: 'px-5 pb-5 pt-3 border-t border-[#D5E1D2]/60 space-y-3',
  equipCardStats: 'flex items-center justify-between text-xs',
  equipCardStatLabel: 'text-slate-600',
  equipCardStatStrong: 'font-mono font-semibold text-[#193B2A] tabular-nums',
  equipCardStatSlash: 'font-mono text-slate-400 tabular-nums',
  equipCardBtns: 'grid grid-cols-2 gap-2',
  btnEditGrid:
    'inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-[#193B2A] bg-[#F4F7F2] border border-[#D5E1D2] hover:bg-[#D5E1D2] rounded-md transition-colors',
  btnDeleteGrid:
    'inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-md transition-colors',

  tdEquipCell: 'py-3 px-4',
  equipTableItemWrap: 'flex items-center gap-3',
  equipTableThumb: 'w-12 h-9 rounded border border-[#D5E1D2] shrink-0',
  equipTableSub: 'text-xs text-slate-500',
  equipTableCode: 'font-mono text-[#315C43]',
  equipTableDot: 'mx-1.5',
  tdEquipCat: 'py-3 px-4 text-xs text-slate-700 whitespace-nowrap',
  tdEquipCond: 'py-3 px-4 whitespace-nowrap',
  tdEquipStock: 'py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap',
  equipStockAvail: 'font-semibold text-[#193B2A]',
  equipStockTotal: 'text-slate-400',
  tdEquipWaitlist: 'py-3 px-4 text-right font-mono text-xs text-slate-600 tabular-nums',
  tdEquipManage: 'py-3 px-4 text-right whitespace-nowrap',
  btnEditTable:
    'inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#193B2A] bg-[#F4F7F2] border border-[#D5E1D2] hover:bg-[#D5E1D2] rounded-md',
  btnDeleteTable:
    'inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-md',

  studentsHeaderCard:
    'bg-white border border-[#D5E1D2] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs',
  studentsHeaderSub: 'text-xs text-slate-500',
  tdStudentId: 'py-3.5 px-4 font-mono text-xs font-semibold text-[#193B2A]',
  studentBlockedReason: 'text-xs text-red-700',
  tdStudentCourse: 'py-3.5 px-4 text-xs text-slate-700',
  tdStudentOverdue: (overdueCount: number) =>
    `py-3.5 px-4 text-right font-mono font-semibold tabular-nums ${
      overdueCount > 0 ? 'text-red-700' : 'text-slate-600'
    }`,
  btnUnblockStudent:
    'inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#193B2A] bg-[#F4F7F2] border border-[#8FAF91] hover:bg-[#D5E1D2] rounded-md',
  btnBlockStudent: (overdueCount: number) =>
    `inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-md ${
      overdueCount > 0
        ? 'text-white bg-red-700 hover:bg-red-800'
        : 'text-[#193B2A] bg-[#F4F7F2] border border-[#D5E1D2] hover:bg-[#D5E1D2]'
    }`,

  reportKpiGrid: 'grid grid-cols-2 lg:grid-cols-4 gap-4',
  reportKpiCard: 'bg-white border border-[#D5E1D2] rounded-xl p-4',
  reportKpiValueForest: 'mt-1 font-mono text-2xl font-semibold text-[#193B2A] tabular-nums',
  reportKpiValueMoss: 'mt-1 font-mono text-2xl font-semibold text-[#315C43] tabular-nums',
  reportKpiValueRed: 'mt-1 font-mono text-2xl font-semibold text-red-700 tabular-nums',
  reportFilterBar:
    'bg-white border border-[#D5E1D2] rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xs',
  reportFilterInputs: 'flex flex-col sm:flex-row sm:items-center gap-3 flex-1',
  selectInputSm: 'px-3 py-2 text-xs font-medium bg-white border border-[#D5E1D2] rounded-md',
  reportExportActions: 'flex flex-wrap items-center gap-2 shrink-0',
  btnExportCsv:
    'inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 text-xs font-medium text-white bg-[#193B2A] hover:bg-[#315C43] rounded-md whitespace-nowrap',
  btnResetDemo:
    'px-3 py-2 text-xs font-medium text-[#193B2A] bg-[#F4F7F2] border border-[#D5E1D2] hover:bg-[#D5E1D2] rounded-md whitespace-nowrap',
  tdReportId: 'py-3 px-4 font-mono text-xs text-[#315C43]',
  tdReportCell: 'py-3 px-4',
  reportStudentIdInline: 'ml-2 font-mono text-xs text-slate-500',
  tdReportEquip: 'py-3 px-4 text-[#193B2A]',
  tdReportQty: 'py-3 px-4 text-right font-mono tabular-nums',
  tdReportDates: 'py-3 px-4 font-mono text-xs text-slate-600 tabular-nums',
  reportDash: 'text-xs text-slate-400',

  auditEmpty: 'p-8 text-center text-xs text-slate-500',
  auditList: 'divide-y divide-[#D5E1D2]/70',
  auditRow: 'px-4 sm:px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-2 text-xs',
  auditSummary: 'text-[#193B2A]',
  auditMeta: 'font-mono text-[#315C43] sm:whitespace-nowrap tabular-nums',

  settingsGrid: 'grid grid-cols-1 lg:grid-cols-2 gap-5 sm:gap-6',
  settingsCard: 'bg-white border border-[#D5E1D2] rounded-xl p-4 sm:p-6 shadow-xs space-y-4',
  settingsCardHeader: 'flex items-start gap-3 pb-4 border-b border-[#D5E1D2]',
  settingsIconBox:
    'w-9 h-9 rounded-lg bg-[#F4F7F2] border border-[#D5E1D2] flex items-center justify-center shrink-0',
  settingsIcon: 'w-4 h-4 text-[#315C43]',
  settingsSub: 'text-xs text-slate-500 mt-0.5',
  fieldLabel: 'block text-xs font-medium text-[#193B2A] mb-1.5',
  fieldInput:
    'w-full px-3 py-2 text-sm border border-[#D5E1D2] rounded-md focus:outline-none focus:ring-2 focus:ring-[#315C43]',
  fieldInputMono:
    'w-full px-3 py-2 text-sm font-mono border border-[#D5E1D2] rounded-md focus:outline-none focus:ring-2 focus:ring-[#315C43]',
  passwordWrap: 'relative',
  passwordInput:
    'w-full px-3 pr-10 py-2 text-sm border border-[#D5E1D2] rounded-md focus:outline-none focus:ring-2 focus:ring-[#315C43]',
  passwordToggle:
    'absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#193B2A]',
  settingsSubmitWrap: 'pt-2 flex justify-end',
  btnSaveProfile:
    'px-4 py-2 text-xs font-medium text-white bg-[#315C43] hover:bg-[#193B2A] rounded-md transition-colors',
  btnUpdatePw:
    'px-4 py-2 text-xs font-medium text-white bg-[#193B2A] hover:bg-[#315C43] rounded-md transition-colors',

  modalBackdrop: 'fixed inset-0 z-50 bg-[#193B2A]/60 flex items-center justify-center p-3 sm:p-4',
  modalCardMd:
    'bg-white border border-[#D5E1D2] rounded-xl w-full max-w-md max-h-[90vh] overflow-y-auto p-4 sm:p-6 shadow-xl',
  modalCardMdDanger:
    'bg-white border border-red-200 rounded-xl w-full max-w-md max-h-[90vh] overflow-y-auto p-4 sm:p-6 shadow-xl space-y-5',
  modalCardBlock: (isBlocked: boolean) =>
    `bg-white rounded-xl w-full max-w-md max-h-[90vh] overflow-y-auto p-4 sm:p-6 shadow-xl space-y-5 border ${
      isBlocked ? 'border-[#D5E1D2]' : 'border-red-200'
    }`,
  modalCardEquip:
    'bg-white border border-[#D5E1D2] rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-4 sm:p-6 shadow-xl',
  modalTitle: 'font-display text-base font-semibold text-[#193B2A]',
  modalSub: 'mt-1 text-xs text-slate-500',
  modalSubRelaxed: 'mt-1 text-xs text-slate-600 leading-relaxed',
  modalForm: 'mt-4 space-y-4',
  modalFormSpacious: 'mt-5 space-y-4',
  modalHeaderRow: 'flex items-center justify-between pb-4 border-b border-[#D5E1D2]',
  modalConfirmHeaderRow: 'flex items-start justify-between gap-3',
  modalConfirmTitleRow: 'flex items-start gap-3',
  modalCloseBtn: 'p-1 text-slate-400 hover:text-[#193B2A] shrink-0',
  modalInput: 'w-full px-3 py-2 text-sm border border-[#D5E1D2] rounded-md',
  modalInputMono: 'w-full px-3 py-2 text-sm font-mono border border-[#D5E1D2] rounded-md',
  modalInputNum:
    'w-full px-3 py-2 text-sm font-mono tabular-nums border border-[#D5E1D2] rounded-md',
  modalSelect: 'w-full px-3 py-2 text-sm bg-white border border-[#D5E1D2] rounded-md',
  modalActions: 'flex flex-wrap justify-end gap-2',
  modalActionsBordered: 'pt-3 border-t border-[#D5E1D2] flex flex-wrap justify-end gap-2',
  modalConfirmActionsBordered: 'pt-2 border-t border-[#D5E1D2] flex flex-wrap justify-end gap-2',
  btnModalCancel:
    'px-4 py-2 text-xs font-medium text-[#193B2A] bg-[#F4F7F2] border border-[#D5E1D2] hover:bg-[#D5E1D2] rounded-md',
  btnModalCancelTransition:
    'px-4 py-2 text-xs font-medium text-[#193B2A] bg-[#F4F7F2] border border-[#D5E1D2] hover:bg-[#D5E1D2] rounded-md transition-colors',
  btnModalDanger: 'px-4 py-2 text-xs font-medium text-white bg-red-700 hover:bg-red-800 rounded-md',
  btnModalDangerIcon:
    'inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-red-700 hover:bg-red-800 rounded-md transition-colors',
  btnModalPrimary:
    'px-4 py-2 text-xs font-medium text-white bg-[#193B2A] hover:bg-[#315C43] rounded-md',
  btnModalMoss: 'px-4 py-2 text-xs font-medium text-white bg-[#315C43] hover:bg-[#193B2A] rounded-md',

  photoBox: 'p-3.5 bg-[#F4F7F2] border border-[#D5E1D2] rounded-lg space-y-3',
  photoHeader: 'flex items-center justify-between',
  photoTitle: 'text-xs font-semibold text-[#193B2A] inline-flex items-center gap-1.5',
  photoTitleIcon: 'w-3.5 h-3.5 text-[#315C43]',
  photoRemoveBtn: 'text-[11px] font-medium text-red-700 hover:underline',
  photoBody: 'flex flex-col sm:flex-row gap-3.5 items-start sm:items-center',
  photoPreview: 'w-28 h-20 rounded-md border border-[#D5E1D2] shrink-0',
  photoControls: 'flex-1 w-full space-y-2',
  photoUploadLabel:
    'inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#315C43] hover:bg-[#193B2A] rounded-md cursor-pointer transition-colors',
  photoUrlInput: 'w-full px-2.5 py-1.5 text-xs bg-white border border-[#D5E1D2] rounded-md',
  photoHint: 'text-[11px] text-slate-500',
  photoError: 'text-[11px] text-red-600',
  equipModalGrid2: 'grid grid-cols-1 sm:grid-cols-2 gap-4',
  equipModalGrid3: 'grid grid-cols-1 sm:grid-cols-3 gap-4',

  dangerIconBox:
    'w-10 h-10 rounded-lg bg-red-50 border border-red-200 flex items-center justify-center shrink-0',
  blockIconBox: (isBlocked: boolean) =>
    `w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 ${
      isBlocked ? 'bg-[#F4F7F2] border-[#8FAF91]' : 'bg-red-50 border-red-200'
    }`,
  deletePreviewBox: 'flex items-center gap-3 p-3.5 bg-[#F4F7F2] border border-[#D5E1D2] rounded-lg',
  deletePreviewThumb: 'w-14 h-11 rounded border border-[#D5E1D2] shrink-0',
  deletePreviewInfo: 'min-w-0',
  deletePreviewTitle: 'text-sm font-semibold text-[#193B2A] truncate',
  deletePreviewMeta: 'text-xs text-slate-600 truncate',
  dangerNotice:
    'text-xs text-red-700 bg-red-50/70 border border-red-200 rounded-md px-3 py-2',
  mossNotice: 'text-xs text-[#315C43] bg-[#F4F7F2] border border-[#D5E1D2] rounded-md px-3 py-2',
  blockStudentBox: 'p-3.5 bg-[#F4F7F2] border border-[#D5E1D2] rounded-lg space-y-1',
  blockStudentTitle: 'text-sm font-semibold text-[#193B2A]',
  blockStudentMeta: 'text-xs text-slate-600',
  blockStudentOverdue: 'font-semibold text-red-700 tabular-nums',
  blockReasonCurrent: 'pt-1 text-xs text-red-700',
  blockReasonWrap: 'space-y-3',
  blockReasonInput:
    'w-full px-3 py-2 text-xs bg-white border border-[#D5E1D2] rounded-md focus:outline-none focus:ring-2 focus:ring-[#315C43]',
  btnBlockConfirm: (isBlocked: boolean) =>
    `inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white rounded-md transition-colors ${
      isBlocked ? 'bg-[#315C43] hover:bg-[#193B2A]' : 'bg-red-700 hover:bg-red-800'
    }`,

  iconSm: 'w-3.5 h-3.5',
  iconSmMoss: 'w-3.5 h-3.5 text-[#315C43]',
  iconMd: 'w-4 h-4',
  iconLgRed: 'w-5 h-5 text-red-700',
  iconLgMoss: 'w-5 h-5 text-[#315C43]',
  srOnly: 'sr-only',
};
