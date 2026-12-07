import { AlertOctagon, AlertTriangle, CheckCircle2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  details?: { label: string; value: string }[];
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'primary' | 'danger' | 'warning';
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  message,
  details,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'primary',
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const isDanger = variant === 'danger';
  const isWarning = variant === 'warning';

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="fixed inset-0 z-[70] bg-[#193B2A]/60 flex items-center justify-center p-3 sm:p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => {
            if (!busy) onCancel();
          }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className={`bg-white rounded-xl w-full max-w-md max-h-[90vh] overflow-y-auto p-4 sm:p-6 shadow-xl space-y-4 border ${
              isDanger
                ? 'border-red-200'
                : isWarning
                ? 'border-amber-200'
                : 'border-[#D5E1D2]'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div
                  className={`w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 ${
                    isDanger
                      ? 'bg-red-50 border-red-200 text-red-700'
                      : isWarning
                      ? 'bg-amber-50 border-amber-200 text-amber-700'
                      : 'bg-[#F4F7F2] border-[#8FAF91] text-[#315C43]'
                  }`}
                >
                  {isDanger ? (
                    <AlertOctagon className="w-5 h-5" />
                  ) : isWarning ? (
                    <AlertTriangle className="w-5 h-5" />
                  ) : (
                    <CheckCircle2 className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <h2 className="font-display text-base font-semibold text-[#193B2A]">{title}</h2>
                  <p className="mt-1 text-xs text-slate-600 leading-relaxed">{message}</p>
                </div>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={onCancel}
                className="p-1 text-slate-400 hover:text-[#193B2A] shrink-0 disabled:opacity-50"
                aria-label="Close confirmation"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {details && details.length > 0 && (
              <div className="p-3.5 bg-[#F4F7F2] border border-[#D5E1D2] rounded-lg space-y-1.5">
                {details.map((row) => (
                  <div
                    key={row.label}
                    className="flex items-start justify-between gap-3 text-xs"
                  >
                    <span className="text-slate-500 shrink-0">{row.label}</span>
                    <span className="font-medium text-[#193B2A] text-right break-words">
                      {row.value}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="pt-2 border-t border-[#D5E1D2] flex flex-wrap justify-end gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={onCancel}
                className="px-4 py-2 text-xs font-medium text-[#193B2A] bg-[#F4F7F2] border border-[#D5E1D2] hover:bg-[#D5E1D2] rounded-md transition-colors disabled:opacity-50"
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={onConfirm}
                className={`px-4 py-2 text-xs font-medium text-white rounded-md transition-colors disabled:opacity-60 ${
                  isDanger
                    ? 'bg-red-700 hover:bg-red-800'
                    : isWarning
                    ? 'bg-amber-700 hover:bg-amber-800'
                    : 'bg-[#315C43] hover:bg-[#193B2A]'
                }`}
              >
                {busy ? 'Processing...' : confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
