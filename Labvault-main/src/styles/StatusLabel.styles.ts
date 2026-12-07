export const statusLabelStyles = {
  icon: 'w-3.5 h-3.5 shrink-0',

  requestPending:
    'inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap shrink-0',
  requestApproved:
    'inline-flex items-center gap-1.5 text-xs font-medium text-[#315C43] whitespace-nowrap shrink-0',
  requestBorrowed:
    'inline-flex items-center gap-1.5 text-xs font-semibold text-[#193B2A] whitespace-nowrap shrink-0',
  requestReturned:
    'inline-flex items-center gap-1.5 text-xs font-medium text-[#315C43] whitespace-nowrap shrink-0',
  requestRejected:
    'inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 whitespace-nowrap shrink-0',
  requestCancelled:
    'inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 whitespace-nowrap shrink-0',
  requestOverdue:
    'inline-flex items-center gap-1.5 px-2 py-0.5 bg-red-100 border border-red-200 rounded text-xs font-semibold text-red-700 whitespace-nowrap shrink-0',

  conditionGood:
    'inline-flex items-center gap-1.5 text-xs font-medium text-[#315C43] whitespace-nowrap shrink-0',
  conditionFair:
    'inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 whitespace-nowrap shrink-0',
  conditionDamaged:
    'inline-flex items-center gap-1.5 px-2 py-0.5 bg-red-50 border border-red-200 rounded text-xs font-medium text-red-700 whitespace-nowrap shrink-0',
  conditionUnderRepair:
    'inline-flex items-center gap-1.5 px-2 py-0.5 bg-amber-50 border border-amber-200 rounded text-xs font-medium text-amber-800 whitespace-nowrap shrink-0',

  accountBlocked:
    'inline-flex items-center gap-1.5 px-2 py-0.5 bg-red-50 border border-red-200 rounded text-xs font-semibold text-red-700 whitespace-nowrap shrink-0',
  accountActive:
    'inline-flex items-center gap-1.5 text-xs font-medium text-[#315C43] whitespace-nowrap shrink-0',
};
