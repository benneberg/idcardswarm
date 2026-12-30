import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle2, AlertTriangle, Info, AlertCircle, X } from 'lucide-react';

export type ToastType = 'info' | 'success' | 'warning' | 'error';

export interface ToastMessage {
  id: string;
  message: string;
  type: ToastType;
}

interface Props {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

const STYLES: Record<ToastType, { container: string; icon: React.ReactNode }> = {
  info: {
    container: 'bg-black text-white border-black',
    icon: <Info size={16} className="text-blue-400 shrink-0" />
  },
  success: {
    container: 'bg-white text-black border-black',
    icon: <CheckCircle2 size={16} className="text-emerald-600 shrink-0" />
  },
  warning: {
    container: 'bg-amber-50 text-amber-950 border-amber-700',
    icon: <AlertTriangle size={16} className="text-amber-700 shrink-0" />
  },
  error: {
    container: 'bg-red-50 text-red-950 border-red-700',
    icon: <AlertCircle size={16} className="text-red-700 shrink-0" />
  }
};

export const ToastBanner: React.FC<Props> = ({ toasts, onDismiss }) => {
  return (
    <div
      className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 z-[80] flex flex-col gap-2 sm:max-w-sm pointer-events-none"
      role="status"
      aria-live="polite"
    >
      <AnimatePresence>
        {toasts.map((toast) => {
          const style = STYLES[toast.type];
          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.96 }}
              className={`pointer-events-auto border-2 editorial-shadow-sm p-3.5 flex items-start gap-3 ${style.container}`}
            >
              <div className="mt-0.5">{style.icon}</div>
              <p className="flex-1 text-xs font-mono leading-relaxed">{toast.message}</p>
              <button
                type="button"
                onClick={() => onDismiss(toast.id)}
                className="opacity-60 hover:opacity-100 transition-opacity p-0.5 shrink-0"
                aria-label="Dismiss notification"
              >
                <X size={14} />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
};
