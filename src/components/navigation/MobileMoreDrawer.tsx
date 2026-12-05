import React from 'react';
import { LogOut, ChevronRight, ShieldAlert } from 'lucide-react';
import { UserProfile, SUPER_ADMIN_EMAILS } from '../../types';
import { ALL_NAV_ITEMS, isElevatedRole } from './navConfig';
import { BottomSheet } from '../ui/Dialog';
import { ThemeToggle } from '../ui/ThemeToggle';
import { Badge } from '../ui/Badge';

export interface MobileMoreDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  user: UserProfile;
  activeTab: string;
  onNavigate: (tabId: string) => void;
  onLogout: () => void;
  isOverseeingTenant?: boolean;
  onReturnSuperAdmin?: () => void;
}

export const MobileMoreDrawer: React.FC<MobileMoreDrawerProps> = ({
  isOpen,
  onClose,
  user,
  activeTab,
  onNavigate,
  onLogout,
  isOverseeingTenant = false,
  onReturnSuperAdmin,
}) => {
  const isSuper = Boolean(user.isSuperAdmin || SUPER_ADMIN_EMAILS.includes(user.email.toLowerCase()));
  const elevated = isElevatedRole(user);

  const secondaryLinks = [
    ALL_NAV_ITEMS.profile,
    ALL_NAV_ITEMS.gallery,
    ALL_NAV_ITEMS.members,
    ALL_NAV_ITEMS.associates,
    ALL_NAV_ITEMS.contact,
    ...(elevated ? [ALL_NAV_ITEMS.admin] : []),
  ];

  const handleSelect = (id: string) => {
    onClose();
    onNavigate(id);
  };

  return (
    <BottomSheet
      isOpen={isOpen}
      onClose={onClose}
      title="Menu & Preferences"
      description="Quick access to community, support, and appearance"
    >
      <div className="space-y-4">
        {/* User summary */}
        <div className="p-3.5 rounded-2xl bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)] flex items-center gap-3">
          <img
            src={
              user.profile_pic ||
              `https://api.dicebear.com/9.x/notionists/svg?seed=${user.rollNumber || user.uid}`
            }
            alt={user.name}
            className="w-11 h-11 rounded-full object-cover bg-[var(--bg-surface)] shrink-0"
          />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-[var(--text-primary)] truncate">{user.name}</p>
            <p className="text-xs text-[var(--text-secondary)] font-mono truncate">
              {user.rollNumber || user.email}
            </p>
          </div>
          <Badge variant="accent">{user.role}</Badge>
        </div>

        {/* Super admin return */}
        {isSuper && isOverseeingTenant && onReturnSuperAdmin && (
          <button
            type="button"
            onClick={() => {
              onClose();
              onReturnSuperAdmin();
            }}
            className="w-full min-h-11 px-3.5 py-2.5 rounded-xl bg-[var(--status-warning-bg)] text-[var(--status-warning)] flex items-center justify-between text-xs font-semibold cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4" />
              Return to Super Admin Console
            </span>
            <ChevronRight className="w-4 h-4" />
          </button>
        )}

        {/* Destinations */}
        <div className="grid grid-cols-1 gap-1.5">
          {secondaryLinks.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={[
                  'w-full min-h-11 px-3.5 py-2.5 rounded-xl flex items-center justify-between text-sm transition-colors cursor-pointer',
                  active
                    ? 'bg-[var(--tenant-accent-soft)] text-[var(--tenant-accent)] font-semibold'
                    : 'text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)] font-medium',
                ].join(' ')}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                <ChevronRight className="w-4 h-4 text-[var(--text-tertiary)]" />
              </button>
            );
          })}
        </div>

        {/* Theme Switcher */}
        <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2">
          <span className="block text-xs font-semibold text-[var(--text-secondary)]">
            Appearance
          </span>
          <ThemeToggle variant="segmented" className="w-full" />
        </div>

        {/* Sign out */}
        <button
          type="button"
          onClick={() => {
            onClose();
            onLogout();
          }}
          className="w-full min-h-11 px-3.5 py-2.5 rounded-xl bg-[var(--status-danger-bg)] text-[var(--status-danger)] flex items-center justify-center gap-2 text-sm font-semibold cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </BottomSheet>
  );
};
