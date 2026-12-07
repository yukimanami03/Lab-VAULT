export const paginationBarStyles = {
  container: (isDanger: boolean) =>
    `px-4 sm:px-5 py-3 border-t flex flex-col sm:flex-row items-center justify-between gap-3 ${
      isDanger
        ? 'bg-red-50/70 border-red-200'
        : 'bg-[#F4F7F2]/80 border-[#D5E1D2]'
    }`,
  summary: (isDanger: boolean) =>
    `text-xs tabular-nums text-center sm:text-left ${isDanger ? 'text-red-800' : 'text-slate-600'}`,
  summaryCount: 'font-mono font-semibold',
  controls: 'flex items-center justify-center gap-1.5 flex-wrap',
  navButton: (isDanger: boolean) =>
    `inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors ${
      isDanger
        ? 'border-red-300 bg-white text-red-900 hover:bg-red-100 disabled:opacity-45 disabled:hover:bg-white'
        : 'border-[#D5E1D2] bg-white text-[#193B2A] hover:bg-[#D5E1D2]/60 disabled:opacity-45 disabled:hover:bg-white'
    } disabled:cursor-not-allowed`,
  navIcon: 'w-3.5 h-3.5',
  pageListDesktop: 'hidden sm:flex items-center gap-1 px-1',
  pageButton: (active: boolean, isDanger: boolean) =>
    `min-w-[28px] h-7 px-2 text-xs font-mono font-medium rounded-md transition-colors tabular-nums ${
      active
        ? isDanger
          ? 'bg-red-700 text-white'
          : 'bg-[#193B2A] text-white'
        : isDanger
        ? 'text-red-900 hover:bg-red-100'
        : 'text-[#315C43] hover:bg-[#D5E1D2]/60'
    }`,
  pageIndicatorMobile: (isDanger: boolean) =>
    `sm:hidden px-2 font-mono text-xs tabular-nums ${
      isDanger ? 'text-red-900' : 'text-[#315C43]'
    }`,
};
