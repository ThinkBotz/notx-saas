import React, { useEffect, useState } from 'react';
import { subscribeUpdateState, UpdateState } from '../pwaUpdateManager';
import { RefreshCw, CheckCircle2, Sparkles, AlertCircle } from 'lucide-react';

export const PWAUpdateToast: React.FC = () => {
  const [state, setState] = useState<UpdateState>('idle');
  const [message, setMessage] = useState<string>('');

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    const unsubscribe = subscribeUpdateState((newState, msg) => {
      setState(newState);
      if (msg) setMessage(msg);

      if (timer) clearTimeout(timer);
      if (newState === 'latest' || newState === 'error') {
        timer = setTimeout(() => {
          setState('idle');
        }, 3500);
      }
    });

    return () => {
      if (timer) clearTimeout(timer);
      unsubscribe();
    };
  }, []);

  if (state === 'idle') return null;

  return (
    <div
      className="fixed top-4 left-1/2 -translate-x-1/2 z-[var(--z-toast)] pointer-events-none max-w-sm w-[92%] px-2 animate-fadeIn"
      role="status"
      aria-live="polite"
    >
      <div className="saas-glass rounded-2xl p-3 flex items-center gap-3 pointer-events-auto shadow-[var(--shadow-md)]">
        {state === 'checking' && (
          <div className="w-9 h-9 rounded-xl bg-[var(--tenant-accent-soft)] text-[var(--tenant-accent)] flex items-center justify-center shrink-0">
            <RefreshCw className="w-4 h-4 animate-spin" />
          </div>
        )}
        {state === 'updated' && (
          <div className="w-9 h-9 rounded-xl bg-[var(--status-success-bg)] text-[var(--status-success)] flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
        )}
        {state === 'latest' && (
          <div className="w-9 h-9 rounded-xl bg-[var(--status-success-bg)] text-[var(--status-success)] flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-4 h-4" />
          </div>
        )}
        {state === 'error' && (
          <div className="w-9 h-9 rounded-xl bg-[var(--status-danger-bg)] text-[var(--status-danger)] flex items-center justify-center shrink-0">
            <AlertCircle className="w-4 h-4" />
          </div>
        )}

        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold text-[var(--text-primary)]">
            {state === 'checking' && 'Checking for updates'}
            {state === 'updated' && 'Updating NotX Connect'}
            {state === 'latest' && 'App is up to date'}
            {state === 'error' && 'Update check failed'}
          </p>
          <p className="text-[11px] text-[var(--text-secondary)] truncate mt-0.5">
            {message || 'Syncing latest features and improvements.'}
          </p>
        </div>
      </div>
    </div>
  );
};

export default PWAUpdateToast;
