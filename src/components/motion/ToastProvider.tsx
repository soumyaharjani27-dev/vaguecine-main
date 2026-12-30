import { createContext, useCallback, useContext, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import type { ReactNode } from 'react';

type ToastTone = 'success' | 'error' | 'info';

interface ToastItem {
  id: string;
  title: string;
  description?: string;
  tone: ToastTone;
}

interface ToastContextValue {
  notify: (toast: Omit<ToastItem, 'id'>) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);
const TOAST_DURATION_MS = 4200;

export function ToastProvider({ children }: { children: ReactNode }) {
  const prefersReducedMotion = useReducedMotion();
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [expanded, setExpanded] = useState(false);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const notify = useCallback(
    (toast: Omit<ToastItem, 'id'>) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      window.setTimeout(() => dismiss(id), TOAST_DURATION_MS);
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={{ notify }}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        onMouseEnter={() => setExpanded(true)}
        onMouseLeave={() => setExpanded(false)}
        className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 w-[calc(100vw-2.5rem)] max-w-sm pointer-events-none"
      >
        <AnimatePresence mode="popLayout">
          {toasts.map((toast, idx) => {
            const fromTop = toasts.length - 1 - idx;
            const Icon =
              toast.tone === 'success'
                ? CheckCircle2
                : toast.tone === 'error'
                ? AlertCircle
                : Info;
            const iconColor =
              toast.tone === 'success'
                ? 'text-[#15803D] dark:text-[#4ADE80]'
                : toast.tone === 'error'
                ? 'text-[#B91C1C] dark:text-[#F87171]'
                : 'text-[#52524D] dark:text-[#A1A19C]';

            return (
              <motion.div
                key={toast.id}
                layout
                drag={prefersReducedMotion ? false : 'x'}
                dragConstraints={{ left: -24, right: 200 }}
                dragElastic={{ left: 0.15, right: 0.65 }}
                onDragEnd={(_e, info) => {
                  if (info.offset.x > 80 || info.velocity.x > 420) {
                    dismiss(toast.id);
                  }
                }}
                initial={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, y: 22, scale: 0.94 }
                }
                animate={
                  prefersReducedMotion
                    ? { opacity: 1 }
                    : {
                        opacity: expanded ? 1 : Math.max(0.76, 1 - fromTop * 0.1),
                        y: 0,
                        scale: expanded ? 1 : Math.max(0.95, 1 - fromTop * 0.025),
                      }
                }
                exit={
                  prefersReducedMotion
                    ? { opacity: 0 }
                    : { opacity: 0, x: 110, scale: 0.92, transition: { duration: 0.2 } }
                }
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="pointer-events-auto relative overflow-hidden bg-white dark:bg-[#141414] border border-[#0B0B0B]/15 dark:border-white/15 px-4 py-3.5 shadow-lg flex items-start gap-3 cursor-grab active:cursor-grabbing"
              >
                <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${iconColor}`} aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-semibold text-[#0B0B0B] dark:text-[#F5F5F3]">
                    {toast.title}
                  </p>
                  {toast.description && (
                    <p className="mt-0.5 text-[12px] text-[#52524D] dark:text-[#A1A19C] leading-snug">
                      {toast.description}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => dismiss(toast.id)}
                  aria-label="Dismiss notification"
                  className="text-[#6E6E68] hover:text-[#0B0B0B] dark:hover:text-[#F5F5F3] transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
                {!prefersReducedMotion && (
                  <motion.span
                    aria-hidden="true"
                    initial={{ scaleX: 1 }}
                    animate={{ scaleX: 0 }}
                    transition={{ duration: TOAST_DURATION_MS / 1000, ease: 'linear' }}
                    style={{ transformOrigin: 'left center' }}
                    className="absolute left-0 right-0 bottom-0 h-[1.5px] bg-[#0B0B0B]/20 dark:bg-white/25"
                  />
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return ctx;
}
