import React, { useState } from 'react';
import { PanelLeftClose, PanelLeftOpen, LogOut, ShieldAlert } from 'lucide-react';
import { AppBranding, Tenant, UserProfile, SUPER_ADMIN_EMAILS } from '../../types';
import BrandLogo from '../BrandLogo';
import { ThemeToggle } from '../ui/ThemeToggle';
import { Badge } from '../ui/Badge';
import { getDesktopSidebarGroups } from './navConfig';

export interface DesktopSidebarProps {
  user: UserProfile;
  branding: AppBranding;
  activeTenant?: Tenant | null;
  activeTenantId?: string;
  activeTab: string;
  onNavigate: (tabId: string) => void;
  onLogout: () => void;
  isOverseeingTenant?: boolean;
  onReturnSuperAdmin?: () => void;
}

const SIDEBAR_STORAGE_KEY = 'notx_sidebar_collapsed';

export const DesktopSidebar: React.FC<DesktopSidebarProps> = ({
  user,
  branding,
  activeTenant,
  activeTenantId,
  activeTab,
  onNavigate,
  onLogout,
  isOverseeingTenant = false,
  onReturnSuperAdmin,
}) => {
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });

  const toggleCollapsed = () => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const groups = getDesktopSidebarGroups(user);
  const isSuper = Boolean(user.isSuperAdmin || SUPER_ADMIN_EMAILS.includes(user.email.toLowerCase()));

  return (
    <aside
      aria-label="Desktop sidebar navigation"
      className={[
        'hidden lg:flex flex-col shrink-0 h-full bg-[var(--bg-surface)] border-r border-[var(--border-default)] transition-all duration-200 select-none',
        collapsed ? 'w-16' : 'w-60',
      ].join(' ')}
    >
      {/* Top Brand + Collapse Control */}
      <div className="h-14 px-3 border-b border-[var(--border-default)] flex items-center justify-between gap-2 shrink-0">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tenant-accent)] rounded-xl p-1"
          title={branding.appName || 'NotX Connect'}
        >
          <BrandLogo branding={branding} size="sm" />
          {!collapsed && (
            <div className="min-w-0">
              <div className="text-sm font-bold text-[var(--text-primary)] truncate">
                {branding.appName || 'NotX'}
              </div>
              <div className="text-[11px] text-[var(--text-secondary)] truncate">
                {activeTenant?.shortCode || branding.tagline || 'Connect'}
              </div>
            </div>
          )}
        </button>

        <button
          type="button"
          onClick={toggleCollapsed}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)] transition-colors cursor-pointer shrink-0"
        >
          {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
        </button>
      </div>

      {/* Super Admin Oversight Pill */}
      {isSuper && isOverseeingTenant && onReturnSuperAdmin && (
        <div className="px-3 pt-3">
          <button
            type="button"
            onClick={onReturnSuperAdmin}
            title="Return to Super Admin Console"
            className={[
              'w-full min-h-9 rounded-xl bg-[var(--status-warning-bg)] text-[var(--status-warning)] text-xs font-semibold flex items-center gap-2 cursor-pointer transition-opacity hover:opacity-90',
              collapsed ? 'justify-center px-0' : 'px-3',
            ].join(' ')}
          >
            <ShieldAlert className="w-4 h-4 shrink-0" />
            {!collapsed && <span className="truncate">Exit Oversight ({activeTenantId})</span>}
          </button>
        </div>
      )}

      {/* Navigation Groups */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {groups.map((group) => (
          <div key={group.title} className="space-y-1">
            {!collapsed && (
              <div className="px-2.5 pb-1 text-[11px] font-semibold text-[var(--text-tertiary)] uppercase tracking-wider">
                {group.title}
              </div>
            )}
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  title={collapsed ? item.label : undefined}
                  aria-current={active ? 'page' : undefined}
                  className={[
                    'w-full min-h-9 rounded-lg flex items-center gap-2.5 text-[13px] transition-colors duration-150 cursor-pointer',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tenant-accent)]',
                    collapsed ? 'justify-center px-0' : 'px-2.5',
                    active
                      ? 'bg-[var(--bg-surface-subtle)] text-[var(--text-primary)] font-semibold'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)]/70 hover:text-[var(--text-primary)] font-medium',
                  ].join(' ')}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[var(--tenant-accent)]' : ''}`} />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Bottom Theme & Profile Rail */}
      <div className="p-3 border-t border-[var(--border-subtle)] space-y-3 shrink-0">
        <div className={collapsed ? 'flex justify-center' : ''}>
          <ThemeToggle variant={collapsed ? 'icon' : 'segmented'} className={collapsed ? '' : 'w-full'} />
        </div>

        <div
          className={[
            'rounded-xl bg-[var(--bg-surface-subtle)] p-2 flex items-center gap-2.5',
            collapsed ? 'justify-center' : 'justify-between',
          ].join(' ')}
        >
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            title="View Profile & Passes"
            className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer flex-1 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tenant-accent)]"
          >
            <img
              src={
                user.profile_pic ||
                `https://api.dicebear.com/9.x/notionists/svg?seed=${user.rollNumber || user.uid}`
              }
              alt={user.name}
              className="w-8 h-8 rounded-full object-cover bg-[var(--bg-surface)] shrink-0"
            />
            {!collapsed && (
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                  {user.name}
                </p>
                <div className="flex items-center gap-1 mt-0.5">
                  <Badge variant="accent" className="!px-1.5 !py-0 !text-[10px]">
                    {user.role}
                  </Badge>
                </div>
              </div>
            )}
          </button>

          {!collapsed && (
            <button
              type="button"
              onClick={onLogout}
              aria-label="Sign out"
              title="Sign out"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--status-danger-bg)] hover:text-[var(--status-danger)] transition-colors cursor-pointer shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>
    </aside>
  );
};
