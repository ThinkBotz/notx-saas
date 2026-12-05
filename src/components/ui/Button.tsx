import React from 'react';
import { Loader2 } from 'lucide-react';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'destructive';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--tenant-accent)] text-[var(--tenant-accent-fg)] border border-transparent shadow-[var(--shadow-xs)] hover:brightness-105 disabled:opacity-100 disabled:bg-[var(--surface-muted)] disabled:text-[var(--text-secondary)] disabled:border-[var(--border-default)] disabled:shadow-none',
  secondary:
    'bg-[var(--bg-surface-subtle)] text-[var(--text-primary)] border border-[var(--border-default)] hover:bg-[var(--border-subtle)] disabled:opacity-55',
  outline:
    'bg-transparent text-[var(--text-primary)] border border-[var(--border-default)] hover:bg-[var(--bg-surface-subtle)] disabled:opacity-55',
  ghost:
    'bg-transparent text-[var(--text-secondary)] border border-transparent hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)] disabled:opacity-55',
  destructive:
    'bg-[var(--status-danger)] text-white border border-transparent shadow-[var(--shadow-xs)] hover:brightness-105 disabled:opacity-100 disabled:bg-[var(--surface-muted)] disabled:text-[var(--text-secondary)] disabled:border-[var(--border-default)] disabled:shadow-none',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-8 px-3 py-1.5 text-xs rounded-lg gap-1.5',
  md: 'min-h-10 px-4 py-2 text-xs sm:text-sm rounded-lg gap-2',
  lg: 'min-h-11 px-5 py-2.5 text-sm rounded-xl gap-2',
  icon: 'w-9 h-9 min-w-9 min-h-9 p-0 rounded-lg',
};

/**
 * Reusable accessible button supporting SaaS hierarchy, loading state, and 44px touch targets.
 */
export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      loading = false,
      fullWidth = false,
      disabled,
      leftIcon,
      rightIcon,
      className = '',
      children,
      type = 'button',
      ...props
    },
    ref
  ) => {
    const isDisabled = Boolean(disabled || loading);

    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        aria-busy={loading || undefined}
        className={[
          'inline-flex items-center justify-center font-semibold transition-all duration-150 select-none cursor-pointer',
          'active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tenant-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-canvas)]',
          'disabled:opacity-50 disabled:pointer-events-none',
          VARIANT_CLASSES[variant],
          SIZE_CLASSES[size],
          fullWidth ? 'w-full' : '',
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        {...props}
      >
        {loading ? (
          <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
        ) : (
          leftIcon && <span className="shrink-0 inline-flex items-center">{leftIcon}</span>
        )}
        {children && <span className="truncate">{children}</span>}
        {!loading && rightIcon && (
          <span className="shrink-0 inline-flex items-center">{rightIcon}</span>
        )}
      </button>
    );
  }
);

Button.displayName = 'Button';
