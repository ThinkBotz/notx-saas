import React, { useEffect, useId } from 'react';
import { X } from 'lucide-react';

export interface DialogProps {
  isOpen: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  description?: React.ReactNode;
  footer?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  /** 'adaptive' renders as a BottomSheet on mobile (<640px) and centered Dialog on >=640px */
  mode?: 'dialog' | 'sheet' | 'adaptive';
  children: React.ReactNode;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<DialogProps['size']>, string> = {
  sm: 'sm:max-w-md',
  md: 'sm:max-w-lg',
  lg: 'sm:max-w-2xl',
  xl: 'sm:max-w-4xl',
};

/**
 * Accessible modal dialog / mobile bottom sheet with Escape key support and safe-area padding.
 */
export const Dialog: React.FC<DialogProps> = ({
  isOpen,
  onClose,
  title,
  description,
  footer,
  size = 'md',
  mode = 'adaptive',
  children,
  className = '',
}) => {
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const containerAlignment =
    mode === 'sheet'
      ? 'items-end justify-center p-0'
      : mode === 'dialog'
      ? 'items-center justify-center p-4'
      : 'items-end sm:items-center justify-center p-0 sm:p-4';

  const panelShape =
    mode === 'sheet'
      ? 'rounded-t-3xl w-full max-w-2xl max-h-[90dvh]'
      : mode === 'dialog'
      ? `rounded-2xl w-full ${SIZE_CLASSES[size]} max-h-[90dvh]`
      : `rounded-t-3xl sm:rounded-2xl w-full ${SIZE_CLASSES[size]} max-h-[90dvh]`;

  return (
    <div
      className={`fixed inset-0 z-50 flex ${containerAlignment} bg-[var(--bg-scrim)] backdrop-blur-xs animate-fadeIn`}
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? titleId : undefined}
      aria-describedby={description ? descId : undefined}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={[
          'bg-[var(--bg-surface)] border border-[var(--border-default)] shadow-[var(--shadow-lg)] flex flex-col overflow-hidden nb-slide-up sm:nb-fade-in',
          panelShape,
          className,
        ].join(' ')}
      >
        {/* Mobile bottom-sheet grab handle */}
        {mode !== 'dialog' && (
          <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0" aria-hidden="true">
            <span className="w-10 h-1 rounded-full bg-[var(--border-strong)]" />
          </div>
        )}

        {(title || description) && (
          <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex items-start justify-between gap-3 shrink-0">
            <div className="min-w-0">
              {title && (
                <h2 id={titleId} className="text-base sm:text-lg font-bold text-[var(--text-primary)] leading-snug">
                  {title}
                </h2>
              )}
              {description && (
                <p id={descId} className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5">
                  {description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close dialog"
              className="w-9 h-9 rounded-xl flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)] transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tenant-accent)]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>

        {footer && (
          <div
            className="px-5 py-3.5 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] flex flex-wrap items-center justify-end gap-2.5 shrink-0"
            style={{ paddingBottom: 'max(0.875rem, env(safe-area-inset-bottom, 0px))' }}
          >
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};

export const BottomSheet: React.FC<Omit<DialogProps, 'mode'>> = (props) => (
  <Dialog {...props} mode="sheet" />
);
