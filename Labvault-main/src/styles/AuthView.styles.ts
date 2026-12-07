export const authViewStyles = {
  page: 'min-h-screen bg-[#F4F7F2] flex flex-col',
  header:
    'w-full bg-[#193B2A] border-b border-[#315C43] px-4 sm:px-6 lg:px-12 h-14 sm:h-16 flex items-center justify-between gap-3 sm:gap-8 shadow-xs',
  brandLink:
    'flex items-center gap-2.5 sm:gap-3 font-display text-base sm:text-lg font-bold tracking-tight text-[#F4F7F2] whitespace-nowrap shrink-0',
  brandLogo:
    'w-8 h-8 sm:w-9 sm:h-9 object-contain shrink-0 rounded-full bg-white p-0.5 ring-1 ring-[#8FAF91]/50',
  headerSubtitle: 'text-[11px] sm:text-xs font-medium text-[#8FAF91] truncate min-w-0 text-right',

  main: 'flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-8 lg:py-12 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-stretch',

  showcasePanel:
    'lg:col-span-6 flex flex-col items-center justify-center text-center bg-[#193B2A] text-[#F4F7F2] border border-[#315C43] rounded-xl p-5 sm:p-8 lg:p-12 shadow-md',
  showcaseLogoFrame:
    'w-24 h-24 sm:w-40 sm:h-40 lg:w-44 lg:h-44 rounded-full bg-white p-1.5 sm:p-2 shadow-lg ring-4 ring-[#8FAF91]/40',
  showcaseLogoImg: 'w-full h-full object-contain rounded-full',
  showcaseTextWrap: 'mt-4 sm:mt-7 max-w-md',
  showcaseDept: 'text-[11px] sm:text-xs font-semibold text-[#8FAF91] uppercase tracking-widest',
  showcaseCollege: 'mt-1 text-xs sm:text-sm font-medium text-[#D5E1D2]',
  showcaseDivider: 'my-3.5 sm:my-5 h-px w-20 mx-auto bg-[#315C43]',
  showcaseTitle:
    'font-display text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight text-white text-balance',
  showcaseDesc: 'mt-2 sm:mt-3 text-xs sm:text-sm text-[#D5E1D2]/90 leading-relaxed',

  formCard:
    'lg:col-span-6 bg-white border border-[#D5E1D2] rounded-xl p-4 sm:p-7 md:p-8 flex flex-col justify-center shadow-md min-w-0',
  modeGrid: 'grid grid-cols-3 gap-1 p-1 bg-[#F4F7F2] border border-[#D5E1D2] rounded-lg',
  modeButton: (active: boolean, isAdmin?: boolean) =>
    `px-1.5 sm:px-3 py-2 text-[11px] sm:text-xs font-medium rounded-md transition-colors text-center leading-tight whitespace-normal sm:whitespace-nowrap ${
      active
        ? `${isAdmin ? 'bg-[#193B2A]' : 'bg-[#315C43]'} text-white shadow-sm`
        : 'text-[#193B2A] hover:bg-[#D5E1D2]/50'
    }`,

  feedbackBanner: (type: 'error' | 'success') =>
    `mt-5 px-3.5 py-2.5 rounded-md border text-xs font-medium ${
      type === 'error'
        ? 'bg-red-50 border-red-200 text-red-700'
        : 'bg-[#F4F7F2] border-[#8FAF91] text-[#193B2A]'
    }`,

  formLogin: 'mt-6 sm:mt-7 space-y-5',
  formRegister: 'mt-5 sm:mt-6 space-y-4',
  formHeaderRow: 'flex items-center gap-2 text-[#193B2A]',
  formHeaderIcon: 'w-5 h-5 text-[#315C43] shrink-0',
  formTitle: 'font-display text-lg sm:text-xl font-bold',
  formSubtitle: 'mt-1 text-xs text-slate-600',

  twoColGrid: 'grid grid-cols-1 sm:grid-cols-2 gap-3.5',
  labelRow: 'flex flex-wrap items-center justify-between gap-1 mb-1.5',
  labelInline: 'block text-xs font-semibold text-[#193B2A]',
  label: 'block text-xs font-semibold text-[#193B2A] mb-1.5',
  statusAvailable: 'inline-flex items-center gap-1 text-[11px] font-medium text-[#315C43]',
  statusTaken: 'inline-flex items-center gap-1 text-[11px] font-medium text-red-600',
  statusIcon: 'w-3 h-3',

  inputWrap: 'relative',
  inputIcon: 'w-4 h-4 text-[#8FAF91] absolute left-3.5 top-1/2 -translate-y-1/2',
  inputMono:
    'w-full pl-10 pr-3.5 py-2.5 text-sm font-mono bg-[#F4F7F2]/50 border border-[#D5E1D2] rounded-md focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#315C43] focus:border-[#315C43]',
  inputAdminMono:
    'w-full pl-10 pr-3.5 py-2.5 text-sm font-mono bg-[#F4F7F2]/50 border border-[#D5E1D2] rounded-md focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#193B2A]',
  inputRegId: (taken: boolean) =>
    `w-full pl-10 pr-3.5 py-2.5 text-sm font-mono bg-[#F4F7F2]/50 border rounded-md focus:bg-white focus:outline-none focus:ring-2 ${
      taken
        ? 'border-red-300 focus:ring-red-500'
        : 'border-[#D5E1D2] focus:ring-[#315C43]'
    }`,
  inputText:
    'w-full pl-10 pr-3.5 py-2.5 text-sm bg-[#F4F7F2]/50 border border-[#D5E1D2] rounded-md focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#315C43]',
  inputPassword:
    'w-full pl-10 pr-10 py-2.5 text-sm bg-[#F4F7F2]/50 border border-[#D5E1D2] rounded-md focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#315C43] focus:border-[#315C43]',
  inputPasswordCompact:
    'w-full pl-10 pr-9 py-2.5 text-sm bg-[#F4F7F2]/50 border border-[#D5E1D2] rounded-md focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#315C43]',
  inputAdminPassword:
    'w-full pl-10 pr-10 py-2.5 text-sm bg-[#F4F7F2]/50 border border-[#D5E1D2] rounded-md focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#193B2A]',

  pwToggle: 'absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#193B2A]',
  pwToggleCompact:
    'absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#193B2A]',
  pwToggleIcon: 'w-4 h-4',

  strengthWrap: 'space-y-1.5',
  strengthHeader: 'flex items-center justify-between text-[11px]',
  strengthLabelGroup: 'flex items-center gap-1.5',
  strengthMuted: 'text-slate-500',
  strengthValue: 'font-semibold text-[#193B2A]',
  strengthMatch: (matches: boolean) =>
    `font-medium ${matches ? 'text-[#315C43]' : 'text-red-600'}`,
  strengthBars: 'grid grid-cols-3 gap-1.5',
  strengthBarStep: (active: boolean, activeColor: string) =>
    `h-1.5 rounded-full transition-colors ${active ? activeColor : 'bg-[#D5E1D2]/70'}`,

  policyBox:
    'flex items-start gap-2.5 p-3 bg-[#F4F7F2]/80 border border-[#D5E1D2] rounded-md cursor-pointer',
  policyCheckbox: 'mt-0.5 rounded border-[#8FAF91] text-[#315C43] focus:ring-[#315C43]',
  policyText: 'text-xs text-slate-700 leading-relaxed',

  googleAuthBox:
    'p-3.5 bg-[#F4F7F2] border border-[#D5E1D2] rounded-lg flex flex-wrap items-center justify-between gap-2.5',
  googleUserInfo: 'min-w-0',
  googleUserEmail: 'text-xs font-semibold text-[#193B2A] truncate',
  googleUserVerified: 'text-[11px] text-[#315C43] font-medium',
  googleSignOutBtn:
    'px-2.5 py-1.5 text-[11px] font-medium text-[#193B2A] bg-white hover:bg-[#D5E1D2]/50 border border-[#D5E1D2] rounded-md transition-colors cursor-pointer shrink-0',
  googleBtn:
    'w-full inline-flex items-center justify-center gap-2.5 px-4 py-3 text-sm font-semibold text-[#193B2A] bg-white hover:bg-[#F4F7F2] border border-[#8FAF91] rounded-md transition-colors shadow-xs cursor-pointer disabled:opacity-60',
  googleBtnAdmin:
    'w-full inline-flex items-center justify-center gap-2.5 px-4 py-3 text-sm font-semibold text-white bg-[#193B2A] hover:bg-[#315C43] rounded-md transition-colors shadow-xs cursor-pointer disabled:opacity-60',

  submitStudentBtn:
    'w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-white bg-[#315C43] hover:bg-[#193B2A] rounded-md transition-colors shadow-xs cursor-pointer disabled:opacity-60',
  submitAdminBtn:
    'w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-white bg-[#193B2A] hover:bg-[#315C43] rounded-md transition-colors shadow-xs cursor-pointer disabled:opacity-60',
  submitIcon: 'w-4 h-4',

  switchText: 'text-center text-xs text-slate-500',
  switchBtn:
    'font-semibold text-[#315C43] hover:text-[#193B2A] underline-offset-2 hover:underline',
};
