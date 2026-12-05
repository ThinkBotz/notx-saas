import React, { useState, useEffect, useMemo } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { RefreshCw, Loader2, Bell, Menu } from 'lucide-react';
import { useTenantContext } from '../context/TenantContext';
import BrandLogo from '../components/BrandLogo';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { NotificationInboxDrawer } from '../components/NotificationInboxDrawer';
import { DesktopSidebar } from '../components/navigation/DesktopSidebar';
import { MobileFloatingDock } from '../components/navigation/MobileFloatingDock';
import { MobileMoreDrawer } from '../components/navigation/MobileMoreDrawer';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { subscribeToUserNotifications } from '../firebase';
import { SUPER_ADMIN_EMAILS, AppNotification } from '../types';

export const ViewLoadingFallback = () => (
  <div className="flex-1 flex flex-col items-center justify-center p-8 min-h-[320px] gap-3 select-none">
    <div className="w-11 h-11 rounded-2xl bg-[var(--tenant-accent-soft)] text-[var(--tenant-accent)] flex items-center justify-center">
      <Loader2 className="w-5 h-5 animate-spin" />
    </div>
    <span className="text-xs font-medium text-[var(--text-secondary)]">Loading workspace…</span>
  </div>
);

interface TenantLayoutProps {
  isOnline: boolean;
  isOverseeingTenant: boolean;
  setIsOverseeingTenant: (val: boolean) => void;
}

const ROUTE_TITLES: Record<string, string> = {
  home: 'Dashboard',
  events: 'Events & Passes',
  gallery: 'Gallery',
  announcements: 'Bulletins',
  profile: 'Profile & Credentials',
  members: 'Member Directory',
  associates: 'Associate Badges',
  contact: 'Help & Support',
  admin: 'Control Desk',
};

export const TenantLayout: React.FC<TenantLayoutProps> = ({
  isOnline,
  isOverseeingTenant,
  setIsOverseeingTenant
}) => {
  const {
    currentUser,
    activeTenantId,
    activeTenant,
    currentBranding,
    refreshAllData,
    isDataLoading,
    setSelectedEvent,
    onLogout
  } = useTenantContext();

  const location = useLocation();
  const navigate = useNavigate();

  const currentTab = useMemo(() => {
    const path = location.pathname.toLowerCase();
    if (path.includes('/events')) return 'events';
    if (path.includes('/gallery')) return 'gallery';
    if (path.includes('/announcements')) return 'announcements';
    if (path.includes('/profile')) return 'profile';
    if (path.includes('/members')) return 'members';
    if (path.includes('/associates')) return 'associates';
    if (path.includes('/contact')) return 'contact';
    if (path.includes('/admin')) return 'admin';
    return 'home';
  }, [location.pathname]);

  const handleTabChange = (tabId: string) => {
    setSelectedEvent(null);
    const prefix = activeTenantId ? `/${activeTenantId}` : '';
    if (tabId === 'home') {
      navigate(prefix || '/');
    } else {
      navigate(`${prefix}/${tabId}`);
    }
  };

  const isSuperAdmin = Boolean(
    currentUser && (
      currentUser.isSuperAdmin ||
      SUPER_ADMIN_EMAILS.includes(currentUser.email.toLowerCase())
    )
  );

  // Real-time In-App Notifications Feed
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showMoreDrawer, setShowMoreDrawer] = useState(false);

  useEffect(() => {
    if (!currentUser?.uid) return;
    const unsub = subscribeToUserNotifications(
      currentUser.uid,
      activeTenantId || '',
      (notifs) => {
        setNotifications(notifs);
      }
    );
    return () => unsub();
  }, [currentUser?.uid, activeTenantId]);

  const [clearedIds, setClearedIds] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem(`notx_cleared_notifs_${currentUser?.uid || 'guest'}`);
      return saved ? new Set(JSON.parse(saved)) : new Set();
    } catch {
      return new Set();
    }
  });

  const unreadCount = useMemo(() => {
    return notifications.filter(n => !n.read && !clearedIds.has(n.id)).length;
  }, [notifications, clearedIds]);

  const handleReturnSuperAdmin = () => {
    setIsOverseeingTenant(false);
    navigate('/superadmin');
  };

  return (
    <div className="h-full w-full flex bg-[var(--bg-canvas)] text-[var(--text-primary)] overflow-hidden">
      {/* Desktop Left Sidebar (>= 1024px) */}
      <DesktopSidebar
        user={currentUser}
        branding={currentBranding}
        activeTenant={activeTenant}
        activeTenantId={activeTenantId}
        activeTab={currentTab}
        onNavigate={handleTabChange}
        onLogout={onLogout}
        isOverseeingTenant={isOverseeingTenant}
        onReturnSuperAdmin={handleReturnSuperAdmin}
      />

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Mobile Super Admin Oversight Banner */}
        {isSuperAdmin && isOverseeingTenant && (
          <div className="lg:hidden bg-[var(--status-warning-bg)] text-[var(--status-warning)] border-b border-[var(--border-default)] px-4 py-2 flex items-center justify-between gap-2 text-xs font-semibold shrink-0">
            <span className="truncate">
              Oversight: {activeTenant?.name || activeTenantId}
            </span>
            <button
              type="button"
              onClick={handleReturnSuperAdmin}
              className="px-2.5 py-1 rounded-lg bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--border-default)] text-xs font-semibold shrink-0 cursor-pointer"
            >
              Exit
            </button>
          </div>
        )}

        {/* Sticky Top Utility Bar */}
        <header
          className="bg-[var(--bg-surface)] border-b border-[var(--border-default)] px-4 sm:px-6 flex items-center justify-between gap-3 shrink-0 z-[var(--z-header)] min-h-14"
          style={{
            paddingTop: 'max(8px, env(safe-area-inset-top, 0px))',
            paddingBottom: '8px',
          }}
        >
          {/* Mobile Brand / Desktop Page Title */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => handleTabChange('home')}
              className="lg:hidden flex items-center gap-2.5 min-w-0 cursor-pointer"
              title={currentBranding.appName || 'NotX Connect'}
            >
              <BrandLogo branding={currentBranding} size="sm" />
              <div className="min-w-0 text-left">
                <span className="block text-sm font-semibold text-[var(--text-primary)] truncate">
                  {currentBranding.appName || 'NotX'}
                </span>
                <span className="block text-[11px] text-[var(--text-secondary)] truncate">
                  {ROUTE_TITLES[currentTab] || 'Dashboard'}
                </span>
              </div>
            </button>

            <div className="hidden lg:flex items-center gap-2 min-w-0">
              <h1 className="text-sm font-semibold text-[var(--text-primary)] truncate">
                {ROUTE_TITLES[currentTab] || 'Dashboard'}
              </h1>
              {activeTenant?.shortCode && (
                <span className="text-xs text-[var(--text-tertiary)] font-mono truncate">
                  / {activeTenant.shortCode}
                </span>
              )}
            </div>
          </div>

          {/* Right Controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            <PWAInstallButton />

            <div className="lg:hidden">
              <ThemeToggle variant="icon" />
            </div>

            <button
              type="button"
              onClick={() => setShowNotifications(true)}
              aria-label="Notification Inbox"
              title="Notifications"
              className="w-9 h-9 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-default)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)] flex items-center justify-center relative transition-colors cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 bg-[var(--status-danger)] text-white font-mono font-bold text-[10px] rounded-full flex items-center justify-center">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => refreshAllData()}
              disabled={isDataLoading}
              aria-label="Refresh Data"
              title="Sync workspace data"
              className="w-9 h-9 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-default)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)] disabled:opacity-45 flex items-center justify-center transition-colors cursor-pointer"
            >
              <RefreshCw
                className={`w-4 h-4 ${isDataLoading ? 'animate-spin text-[var(--tenant-accent)]' : ''}`}
              />
            </button>

            {/* Mobile Menu Button */}
            <button
              type="button"
              onClick={() => setShowMoreDrawer(true)}
              aria-label="Open menu"
              className="lg:hidden w-9 h-9 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-default)] text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)] flex items-center justify-center transition-colors cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Core Route Outlet */}
        <div
          className="flex-1 flex flex-col min-h-0 relative w-full overflow-hidden pb-[calc(84px+env(safe-area-inset-bottom,0px))] lg:pb-0"
        >
          <div className="flex-1 flex flex-col min-h-0 w-full max-w-7xl mx-auto">
            <React.Suspense fallback={<ViewLoadingFallback />}>
              <Outlet />
            </React.Suspense>
          </div>
        </div>
      </div>

      {/* Mobile Floating Pill Dock (< 1024px) */}
      <MobileFloatingDock
        user={currentUser}
        activeTab={currentTab}
        onNavigate={handleTabChange}
        onOpenMore={() => setShowMoreDrawer(true)}
        isMoreOpen={showMoreDrawer}
        isOffline={!isOnline}
      />

      {/* Mobile More Drawer */}
      <MobileMoreDrawer
        isOpen={showMoreDrawer}
        onClose={() => setShowMoreDrawer(false)}
        user={currentUser}
        activeTab={currentTab}
        onNavigate={handleTabChange}
        onLogout={onLogout}
        isOverseeingTenant={isOverseeingTenant}
        onReturnSuperAdmin={handleReturnSuperAdmin}
      />

      {/* Notification Inbox Slide-over Drawer */}
      <NotificationInboxDrawer
        isOpen={showNotifications}
        onClose={() => setShowNotifications(false)}
        notifications={notifications}
        currentUserId={currentUser?.uid || ''}
        activeTenantId={activeTenantId || ''}
        onClearedIdsChange={setClearedIds}
      />
    </div>
  );
};
