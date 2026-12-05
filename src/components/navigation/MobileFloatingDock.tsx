import React, { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { UserProfile } from '../../types';
import { getMobileDockItems } from './navConfig';

export interface MobileFloatingDockProps {
  user?: UserProfile | null;
  activeTab: string;
  onNavigate: (tabId: string) => void;
  onOpenMore: () => void;
  isMoreOpen?: boolean;
  isOffline?: boolean;
}

/**
 * Mobile-only (< 1024px) glassmorphic pill Floating Dock.
 * Auto-hides while mobile virtual keyboard is open so form buttons remain accessible.
 */
export const MobileFloatingDock: React.FC<MobileFloatingDockProps> = ({
  user,
  activeTab,
  onNavigate,
  onOpenMore,
  isMoreOpen = false,
  isOffline = false,
}) => {
  const [isKeyboardOpen, setIsKeyboardOpen] = useState(false);
  const items = getMobileDockItems(user);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const isEditableElement = (el: EventTarget | null): boolean => {
      if (!(el instanceof HTMLElement)) return false;
      const tag = el.tagName;
      if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
      if (tag === 'INPUT') {
        const type = (el as HTMLInputElement).type;
        return !['checkbox', 'radio', 'button', 'submit', 'file'].includes(type);
      }
      return el.isContentEditable;
    };

    const handleFocusIn = (e: FocusEvent) => {
      if (isEditableElement(e.target)) {
        setIsKeyboardOpen(true);
      }
    };

    const handleFocusOut = () => {
      setTimeout(() => {
        if (!isEditableElement(document.activeElement)) {
          setIsKeyboardOpen(false);
        }
      }, 80);
    };

    const vv = window.visualViewport;
    const baseHeight = window.innerHeight;
    const handleViewportResize = () => {
      if (!vv) return;
      if (baseHeight - vv.height > 160) {
        setIsKeyboardOpen(true);
      } else if (!isEditableElement(document.activeElement)) {
        setIsKeyboardOpen(false);
      }
    };

    document.addEventListener('focusin', handleFocusIn);
    document.addEventListener('focusout', handleFocusOut);
    vv?.addEventListener('resize', handleViewportResize);

    return () => {
      document.removeEventListener('focusin', handleFocusIn);
      document.removeEventListener('focusout', handleFocusOut);
      vv?.removeEventListener('resize', handleViewportResize);
    };
  }, []);

  const secondaryTabs = new Set(['gallery', 'members', 'associates', 'contact', 'profile']);

  return (
    <div
      className={[
        'lg:hidden fixed inset-x-0 bottom-0 z-[var(--z-dock)] flex flex-col items-center pointer-events-none px-3 transition-all duration-200',
        isKeyboardOpen ? 'translate-y-24 opacity-0' : 'translate-y-0 opacity-100',
      ].join(' ')}
      style={{ paddingBottom: 'calc(10px + env(safe-area-inset-bottom, 0px))' }}
    >
      {isOffline && (
        <div
          className="pointer-events-auto mb-2 px-3 py-1 rounded-full bg-[var(--status-warning-bg)] text-[var(--status-warning)] border border-[var(--border-default)] shadow-[var(--shadow-sm)] flex items-center gap-1.5 text-[11px] font-semibold"
          role="status"
        >
          <WifiOff className="w-3 h-3 shrink-0" aria-hidden="true" />
          <span>Offline mode</span>
        </div>
      )}

      <nav
        aria-label="Mobile navigation"
        className="pointer-events-auto saas-glass w-full max-w-[400px] rounded-full px-1.5 py-1 shadow-[var(--shadow-md)] flex items-center justify-between gap-1"
      >
        {items.map((item) => {
          const Icon = item.icon;
          const isMoreButton = item.id === 'more';
          const isActive = isMoreButton
            ? isMoreOpen || (!items.some((it) => it.id === activeTab) && secondaryTabs.has(activeTab))
            : activeTab === item.id;

          return (
            <button
              key={`${item.id}-${item.shortLabel}`}
              type="button"
              onClick={() => (isMoreButton ? onOpenMore() : onNavigate(item.id))}
              aria-current={isActive && !isMoreButton ? 'page' : undefined}
              aria-label={item.label}
              className={[
                'flex-1 min-w-0 min-h-11 py-1.5 px-1 rounded-full flex flex-col items-center justify-center gap-0.5 transition-colors duration-150 cursor-pointer select-none',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tenant-accent)]',
                isActive
                  ? 'bg-[var(--text-primary)] text-[var(--bg-surface)] font-semibold'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] font-medium',
              ].join(' ')}
            >
              <Icon className="w-[18px] h-[18px] shrink-0" />
              <span className="text-[10px] leading-tight truncate max-w-full">
                {item.shortLabel}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
