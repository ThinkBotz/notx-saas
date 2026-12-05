import React from 'react';

export type CardVariant = 'default' | 'subtle' | 'interactive' | 'hero';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

const VARIANT_CLASSES: Record<CardVariant, string> = {
  default: 'bg-[var(--bg-surface)] border border-[var(--border-default)]',
  subtle: 'bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)]',
  interactive:
    'bg-[var(--bg-surface)] border border-[var(--border-default)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-subtle)]/40 transition-colors duration-150 cursor-pointer',
  hero:
    'bg-[var(--bg-surface)] border border-[var(--border-default)] text-[var(--text-primary)]',
};

const PADDING_CLASSES: Record<NonNullable<CardProps['padding']>, string> = {
  none: '',
  sm: 'p-3.5 sm:p-4',
  md: 'p-4 sm:p-5',
  lg: 'p-5 sm:p-6',
};

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ variant = 'default', padding = 'md', className = '', style, children, ...props }, ref) => {
    const heroStyle =
      variant === 'hero'
        ? { background: 'var(--tenant-hero-surface)', ...style }
        : style;

    return (
      <div
        ref={ref}
        style={heroStyle}
        className={[
          'rounded-xl',
          VARIANT_CLASSES[variant],
          PADDING_CLASSES[padding],
          className,
        ]
          .filter(Boolean)
          .join(' ')}
        {...props}
      >
        {children}
      </div>
    );
  }
);
Card.displayName = 'Card';

export const CardHeader: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  className = '',
  children,
  ...props
}) => (
  <div className={`flex items-start justify-between gap-3 ${className}`} {...props}>
    {children}
  </div>
);

export const CardTitle: React.FC<React.HTMLAttributes<HTMLHeadingElement>> = ({
  className = '',
  children,
  ...props
}) => (
  <h3 className={`text-base font-bold text-[var(--text-primary)] tracking-tight ${className}`} {...props}>
    {children}
  </h3>
);

export const CardDescription: React.FC<React.HTMLAttributes<HTMLParagraphElement>> = ({
  className = '',
  children,
  ...props
}) => (
  <p className={`text-xs sm:text-sm text-[var(--text-secondary)] ${className}`} {...props}>
    {children}
  </p>
);

export interface StatCardProps {
  label: string;
  value: string | number;
  hint?: string;
  icon?: React.ReactNode;
  tone?: 'accent' | 'success' | 'warning' | 'info' | 'neutral';
  onClick?: () => void;
  className?: string;
}

const TONE_ICON_COLOR: Record<NonNullable<StatCardProps['tone']>, string> = {
  accent: 'text-[var(--tenant-accent)]',
  success: 'text-[var(--status-success)]',
  warning: 'text-[var(--status-warning)]',
  info: 'text-[var(--status-info)]',
  neutral: 'text-[var(--text-tertiary)]',
};

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  hint,
  icon,
  tone = 'neutral',
  onClick,
  className = '',
}) => {
  const Component = onClick ? 'button' : 'div';
  return (
    <Component
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={[
        'w-full text-left rounded-xl p-4 bg-[var(--bg-surface)] border border-[var(--border-default)] flex flex-col justify-between gap-2.5',
        onClick
          ? 'cursor-pointer hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-subtle)]/50 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tenant-accent)]'
          : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[var(--text-secondary)] truncate">{label}</span>
        {icon && (
          <span
            className={`inline-flex items-center justify-center shrink-0 opacity-80 ${TONE_ICON_COLOR[tone]}`}
            aria-hidden="true"
          >
            {icon}
          </span>
        )}
      </div>
      <div>
        <div className="text-2xl font-semibold tracking-tight text-[var(--text-primary)] tabular-nums leading-tight">
          {value}
        </div>
        {hint && <div className="text-[11px] text-[var(--text-tertiary)] mt-1 truncate">{hint}</div>}
      </div>
    </Component>
  );
};
