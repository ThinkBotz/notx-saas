import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Bell, CheckCircle2, Sparkles, ShieldAlert, X, ArrowRight } from 'lucide-react';
import { subscribeToToasts, dismissToast, ToastItem } from '../utils/notify';

export const GlobalNotificationToast: React.FC = () => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    return subscribeToToasts(setToasts);
  }, []);

  if (toasts.length === 0) return null;

  const getBadgeStyle = (tone: ToastItem['tone']) => {
    switch (tone) {
      case 'lime':
        return 'bg-[#DAFB71] text-[#0B0B0D]';
      case 'cobalt':
        return 'bg-[#0047FF] text-white';
      case 'emerald':
        return 'bg-emerald-400 text-[#0B0B0D]';
      case 'rose':
        return 'bg-rose-500 text-white';
      default:
        return 'bg-[#DAFB71] text-[#0B0B0D]';
    }
  };

  const getIcon = (tone: ToastItem['tone']) => {
    switch (tone) {
      case 'emerald':
        return <CheckCircle2 className="w-4 h-4" />;
      case 'rose':
        return <ShieldAlert className="w-4 h-4" />;
      case 'cobalt':
        return <Sparkles className="w-4 h-4" />;
      default:
        return <Bell className="w-4 h-4" />;
    }
  };

  return (
    <div
      className="fixed top-3 left-1/2 -translate-x-1/2 z-[180] w-[92%] max-w-md flex flex-col gap-2 pointer-events-none"
      style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: -18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 420, damping: 30 }}
            className="pointer-events-auto bg-[#0B0B0D]/95 backdrop-blur-md text-white rounded-[22px] p-3 border border-white/15 shadow-[0_18px_40px_-10px_rgba(0,0,0,0.45)] flex items-center gap-3"
          >
            <div className={`w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 ${getBadgeStyle(toast.tone)}`}>
              {getIcon(toast.tone)}
            </div>

            <div className="flex-1 min-w-0">
              <p className="font-sans font-extrabold text-xs sm:text-sm text-white leading-tight truncate">
                {toast.title}
              </p>
              <p className="text-[11px] text-white/75 leading-snug line-clamp-2 mt-0.5">
                {toast.message}
              </p>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {toast.link && (
                <button
                  type="button"
                  onClick={() => {
                    const target = toast.link!;
                    dismissToast(toast.id);
                    if (target.startsWith('/')) {
                      navigate(target);
                    } else {
                      window.open(target, '_blank');
                    }
                  }}
                  className="min-h-[32px] px-2.5 py-1 rounded-full bg-[#DAFB71] text-[#0B0B0D] font-mono text-[10px] font-black uppercase flex items-center gap-1 cursor-pointer active:scale-95 transition-transform"
                >
                  <span>{toast.actionLabel || 'Open'}</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              )}

              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label="Dismiss notification"
                className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 text-white/80 flex items-center justify-center cursor-pointer transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};
export default GlobalNotificationToast;
