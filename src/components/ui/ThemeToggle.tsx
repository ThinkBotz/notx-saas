import React from 'react';
import { Sun, Moon, Monitor } from 'lucide-react';
import { useTheme } from '../../theme/ThemeProvider';
import { ThemeMode } from '../../theme/theme';

export interface ThemeToggleProps {
  variant?: 'icon' | 'segmented';
  className?: string;
}

const MODE_OPTIONS: Array<{ id: ThemeMode; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'light', label: 'Light', icon: Sun },
  { id: 'dark', label: 'Dark', icon: Moon },
  { id: 'system', label: 'Auto', icon: Monitor },
];

export const ThemeToggle: React.FC<ThemeToggleProps> = ({
  variant = 'icon',
  className = '',
}) => {
  const { mode, resolvedTheme, setMode, toggleTheme } = useTheme();

  if (variant === 'icon') {
    const isDark = resolvedTheme === 'dark';
    return (
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        className={[
          'w-9 h-9 min-w-9 min-h-9 rounded-lg inline-flex items-center justify-center',
          'bg-[var(--bg-surface)] border border-[var(--border-default)] text-[var(--text-secondary)]',
          'hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)] transition-colors cursor-pointer',
          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tenant-accent)]',
          className,
        ].join(' ')}
      >
        {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
      </button>
    );
  }

  return (
    <div
      role="radiogroup"
      aria-label="Theme preference"
      className={[
        'inline-flex items-center p-1 rounded-lg bg-[var(--bg-surface-subtle)] border border-[var(--border-default)] gap-0.5',
        className,
      ].join(' ')}
    >
      {MODE_OPTIONS.map((opt) => {
        const Icon = opt.icon;
        const active = mode === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => setMode(opt.id)}
            className={[
              'flex-1 min-w-0 min-h-7 px-1.5 py-1 rounded-md text-[11px] font-medium inline-flex items-center justify-center gap-1 whitespace-nowrap transition-colors cursor-pointer',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tenant-accent)]',
              active
                ? 'bg-[var(--bg-surface)] text-[var(--text-primary)] font-semibold border border-[var(--border-default)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent',
            ].join(' ')}
          >
            <Icon className="w-3 h-3 shrink-0" />
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
};
