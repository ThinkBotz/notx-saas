import React from 'react';
import { Inbox } from 'lucide-react';

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon,
  title,
  description,
  action,
  className = '',
}) => (
  <div
    className={`rounded-2xl p-8 bg-[var(--bg-surface)] border border-[var(--border-default)] text-center flex flex-col items-center justify-center gap-3 ${className}`}
  >
    <div
      className="w-12 h-12 rounded-2xl bg-[var(--bg-surface-subtle)] text-[var(--text-secondary)] flex items-center justify-center"
      aria-hidden="true"
    >
      {icon || <Inbox className="w-5 h-5" />}
    </div>
    <div className="max-w-sm space-y-1">
      <h3 className="text-sm sm:text-base font-semibold text-[var(--text-primary)]">{title}</h3>
      {description && (
        <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
          {description}
        </p>
      )}
    </div>
    {action && <div className="pt-1">{action}</div>}
  </div>
);
