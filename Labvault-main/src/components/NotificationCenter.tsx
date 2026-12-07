import { AlertOctagon, CheckCircle2, Info, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useLab } from '../context/LabContext';

export function NotificationCenter() {
  const { notifications, dismissNotification } = useLab();

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 sm:top-4 sm:bottom-auto z-[80] flex flex-col gap-2 w-[calc(100%-2rem)] sm:w-full max-w-sm pointer-events-none"
    >
      <AnimatePresence>
        {notifications.map((item) => (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            role="status"
            className={`pointer-events-auto px-4 py-3 rounded-lg border shadow-lg flex items-start justify-between gap-3 text-xs font-medium ${
              item.type === 'success'
                ? 'bg-white border-[#8FAF91] text-[#193B2A]'
                : item.type === 'error'
                ? 'bg-red-50 border-red-300 text-red-900'
                : 'bg-[#F4F7F2] border-[#315C43]/40 text-[#193B2A]'
            }`}
          >
            <div className="flex items-start gap-2.5 min-w-0">
              {item.type === 'success' && (
                <CheckCircle2 className="w-4 h-4 text-[#315C43] shrink-0 mt-0.5" />
              )}
              {item.type === 'error' && (
                <AlertOctagon className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
              )}
              {item.type === 'info' && (
                <Info className="w-4 h-4 text-[#315C43] shrink-0 mt-0.5" />
              )}
              <span className="leading-relaxed break-words">{item.message}</span>
            </div>
            <button
              type="button"
              onClick={() => dismissNotification(item.id)}
              className="p-0.5 opacity-70 hover:opacity-100 shrink-0"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
