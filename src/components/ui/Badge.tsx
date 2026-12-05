import React from 'react';

export type BadgeVariant = 'neutral' | 'accent' | 'success' | 'warning' | 'danger' | 'info';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  dot?: boolean;
  icon?: React.ReactNode;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  neutral: 'bg-[var(--bg-surface-subtle)] text-[var(--text-secondary)] border border-[var(--border-subtle)]',
  accent: 'bg-[var(--tenant-accent-soft)] text-[var(--tenant-accent)] border border-transparent',
  success: 'bg-[var(--status-success-bg)] text-[var(--status-success)] border border-transparent',
  warning: 'bg-[var(--status-warning-bg)] text-[var(--status-warning)] border border-transparent',
  danger: 'bg-[var(--status-danger-bg)] text-[var(--status-danger)] border border-transparent',
  info: 'bg-[var(--status-info-bg)] text-[var(--status-info)] border border-transparent',
};

const DOT_CLASSES: Record<BadgeVariant, string> = {
  neutral: 'bg-[var(--text-tertiary)]',
  accent: 'bg-[var(--tenant-accent)]',
  success: 'bg-[var(--status-success)]',
  warning: 'bg-[var(--status-warning)]',
  danger: 'bg-[var(--status-danger)]',
  info: 'bg-[var(--status-info)]',
};

export const Badge: React.FC<BadgeProps> = ({
  variant = 'neutral',
  dot = false,
  icon,
  className = '',
  children,
  ...props
}) => (
  <span
    className={[
      'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium leading-4 whitespace-nowrap',
      VARIANT_CLASSES[variant],
      className,
    ]
      .filter(Boolean)
      .join(' ')}
    {...props}
  >
    {dot && <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${DOT_CLASSES[variant]}`} aria-hidden="true" />}
    {icon && <span className="inline-flex items-center shrink-0" aria-hidden="true">{icon}</span>}
    <span>{children}</span>
  </span>
);
