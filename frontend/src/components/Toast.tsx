import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Info, AlertTriangle, X, AlertCircle } from 'lucide-react';
import { useToastStore } from '../store/toastStore';
import { cn } from '../utils/format';

export function ToastContainer() {
  const { toasts, dismissToast } = useToastStore();

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-3 max-w-sm w-full pointer-events-none px-4 sm:px-0"
    >
      <AnimatePresence>
        {toasts.map((toast) => {
          const Icon =
            toast.type === 'success'
              ? CheckCircle2
              : toast.type === 'warning'
              ? AlertTriangle
              : toast.type === 'error'
              ? AlertCircle
              : Info;

          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ duration: 0.22 }}
              className={cn(
                'pointer-events-auto flex items-start gap-3 rounded-lg border px-4 py-3.5 shadow-elevated backdrop-blur-md',
                toast.type === 'success' && 'bg-chocolate text-cream border-gold/40',
                toast.type === 'info' && 'bg-white text-chocolate border-beige',
                toast.type === 'warning' && 'bg-cream text-chocolate border-gold',
                toast.type === 'error' && 'bg-red-950 text-white border-red-700'
              )}
            >
              <Icon
                className={cn(
                  'w-5 h-5 shrink-0 mt-0.5',
                  toast.type === 'success' && 'text-gold',
                  toast.type === 'info' && 'text-walnut',
                  toast.type === 'warning' && 'text-gold-dark',
                  toast.type === 'error' && 'text-red-300'
                )}
              />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium leading-snug">{toast.title}</p>
                {toast.description && (
                  <p className="text-xs opacity-80 mt-0.5 leading-relaxed">{toast.description}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="opacity-70 hover:opacity-100 transition-opacity p-0.5"
                aria-label="Close notification"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
