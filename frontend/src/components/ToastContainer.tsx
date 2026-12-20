import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import type { ToastMessage } from '../types/studio';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

const STYLES = {
  success: {
    border: 'border-emerald-500/30',
    icon: CheckCircle2,
    iconColor: 'text-emerald-400',
    bg: 'bg-white/95 dark:bg-[#0d1424]/95',
  },
  error: {
    border: 'border-rose-500/40',
    icon: AlertCircle,
    iconColor: 'text-rose-400',
    bg: 'bg-white/95 dark:bg-[#190f18]/95',
  },
  warning: {
    border: 'border-amber-500/35',
    icon: AlertTriangle,
    iconColor: 'text-amber-400',
    bg: 'bg-white/95 dark:bg-[#18140d]/95',
  },
  info: {
    border: 'border-blue-500/35',
    icon: Info,
    iconColor: 'text-blue-400',
    bg: 'bg-white/95 dark:bg-[#0d1424]/95',
  },
};

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2.5 pointer-events-none px-4 sm:px-0"
    >
      {toasts.map((toast) => {
        const cfg = STYLES[toast.type];
        const Icon = cfg.icon;
        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-3 rounded-xl border ${cfg.border} ${cfg.bg} p-3.5 shadow-2xl backdrop-blur-md transition-all duration-200`}
          >
            <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${cfg.iconColor}`} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                {toast.title}
              </p>
              {toast.description && (
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400 break-words">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 transition-colors"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
