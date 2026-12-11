import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { RefreshCw, Loader2, Bell } from 'lucide-react';
import { useTenantContext } from '../context/TenantContext';
import BrandLogo from '../components/BrandLogo';
import { PWAInstallButton } from '../components/PWAInstallButton';
import FloatingDockNav from '../components/FloatingDockNav';
import { NotificationInboxDrawer } from '../components/NotificationInboxDrawer';
import { subscribeToUserNotifications, sendBrowserNotification } from '../firebase';
import { emitToast } from '../utils/notify';
import { SUPER_ADMIN_EMAILS, AppNotification } from '../types';

export const ViewLoadingFallback = () => (
  <div className="flex-1 flex flex-col items-center justify-center p-8 min-h-[320px] gap-4 select-none bg-[var(--nb-bg)]">
    <div className="relative">
      <div className="w-16 h-16 rounded-3xl bg-[#0B0B0D] flex items-center justify-center font-display font-extrabold text-lg text-[#DAFB71] shadow-[0_12px_28px_-6px_rgba(11,11,13,0.28)]">
        NOTX
      </div>
      <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-white flex items-center justify-center shadow-md">
        <Loader2 className="w-3.5 h-3.5 text-[#0047FF] animate-spin" />
      </div>
    </div>
    <span className="font-mono text-[11px] font-bold tracking-widest uppercase text-[var(--nb-secondary)]">
      Loading Workspace...
    </span>
  </div>
);

interface TenantLayoutProps {
  isOnline: boolean;
  isOverseeingTenant: boolean;
  setIsOverseeingTenant: (val: boolean) => void;
}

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
    setSelectedEvent
  } = useTenantContext();

  const location = useLocation();
  const navigate = useNavigate();

  // Determine active tab from URL path
  const currentTab = useMemo(() => {
    const path = location.pathname.toLowerCase();
    if (path.includes('/events')) return 'events';
    if (path.includes('/gallery')) return 'gallery';
    if (path.includes('/announcements')) return 'announcements';
    if (path.includes('/profile')) return 'profile';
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

  const isSuperAdmin = currentUser && (
    currentUser.isSuperAdmin || 
    SUPER_ADMIN_EMAILS.includes(currentUser.email.toLowerCase())
  );

  // Real-time In-App Notifications Feed
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const seenNotifIdsRef = useRef<Set<string> | null>(null);

  useEffect(() => {
    if (!currentUser?.uid) return;
    seenNotifIdsRef.current = null;
    const unsub = subscribeToUserNotifications(
      currentUser.uid,
      activeTenantId || '',
      (notifs) => {
        setNotifications(notifs);
        if (seenNotifIdsRef.current === null) {
          seenNotifIdsRef.current = new Set(notifs.map((n) => n.id));
          return;
        }
        const newlyArrived = notifs.filter(
          (n) => !n.read && !seenNotifIdsRef.current!.has(n.id)
        );
        notifs.forEach((n) => seenNotifIdsRef.current!.add(n.id));
        if (newlyArrived.length > 0) {
          const latest = newlyArrived[0];
          const tone =
            latest.type === 'announcement'
              ? 'rose'
              : latest.type === 'event' || latest.type === 'registration'
                ? 'cobalt'
                : latest.type === 'attendance' || latest.type === 'promotion'
                  ? 'lime'
                  : 'obsidian';
          emitToast({
            title: latest.title,
            message: latest.message,
            tone,
            link: latest.link,
            actionLabel: 'View',
          });
          void sendBrowserNotification(latest.title, latest.message, latest.link);
        }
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

  return (
    <div className="h-full w-full flex flex-col bg-transparent text-[var(--nb-content)] overflow-hidden">
      {/* Super Admin Floating Oversight Bar */}
      {isSuperAdmin && isOverseeingTenant && (
        <div 
          className="bg-[var(--nb-yellow)] text-neutral-900 border-b-2 border-[var(--nb-ink)] px-4 py-2 flex items-center justify-between text-xs font-bold z-50 sticky top-0 shadow-[0_2px_0_var(--nb-ink)] flex-shrink-0"
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="nb-pill-coral text-[9px] font-mono font-bold uppercase px-2 py-0.5 shadow-[var(--shadow-hard-sm)] flex-shrink-0">
              SUPER ADMIN OVERSIGHT
            </span>
            <span className="text-xs font-bold truncate">
              Supervising: <strong>{activeTenant?.name || activeTenantId}</strong> ({activeTenantId})
            </span>
          </div>
          <button
            onClick={() => {
              setIsOverseeingTenant(false);
              navigate('/superadmin');
            }}
            className="nb-btn-ghost text-[10px] font-mono font-bold uppercase py-1 px-3 bg-white text-neutral-900 border border-black cursor-pointer shadow-[var(--shadow-hard-sm)] hover:bg-neutral-100 flex-shrink-0"
          >
            ← Control Center
          </button>
        </div>
      )}

      {/* Top Header (Hyperactive × CultVibe Clean Modern Bar) */}
      <header
        className="bg-[var(--nb-surface)]/95 backdrop-blur-md border-b border-[var(--nb-divider)] px-3 sm:px-6 flex justify-center items-center flex-shrink-0 z-40 select-none"
        style={{ paddingTop: 'max(10px, env(safe-area-inset-top, 0px))', paddingBottom: '10px' }}
      >
        <div className="w-full max-w-6xl flex justify-between items-center gap-2 sm:gap-3 min-w-0">
          {/* Brand wordmark */}
          <button
            onClick={() => handleTabChange('home')}
            className="flex items-center gap-2.5 min-w-0 cursor-pointer group"
            title="NotX Connect"
          >
            <div className="p-0.5 rounded-2xl bg-[var(--nb-surface)] shadow-[0_4px_12px_rgba(11,11,13,0.08)] group-active:scale-95 transition-transform flex-shrink-0">
              <BrandLogo branding={currentBranding} size="sm" />
            </div>
            <div className="min-w-0 text-left">
              <div className="flex items-center gap-1.5">
                <h1 className="mx-display text-base sm:text-xl text-[var(--nb-content)] truncate">
                  {currentBranding.appName || 'NOTX'}
                </h1>
                <span className="hidden sm:inline-block font-mono text-[9px] font-bold uppercase px-2 py-0.5 rounded-full bg-[#DAFB71] text-[#0B0B0D]">
                  {currentBranding.tagline || 'CONNECT'}
                </span>
              </div>
              {activeTenant?.shortCode && (
                <p className="font-mono text-[9px] font-semibold uppercase tracking-wider text-[var(--nb-tertiary)] truncate">
                  {activeTenant.shortCode}
                </p>
              )}
            </div>
          </button>

          {/* Right controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
            <PWAInstallButton />

            {/* Notification Bell */}
            <button
              onClick={() => setShowNotifications(true)}
              className="nb-btn-icon relative cursor-pointer"
              aria-label="Notification Inbox"
              title="Live Notifications & Activity Feed"
            >
              <Bell className="w-4 h-4 text-[var(--nb-content)] stroke-[2.2]" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-[#EE3D5A] text-white font-mono font-bold text-[10px] rounded-full flex items-center justify-center shadow-sm animate-pulse">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            {/* Refresh */}
            <button
              onClick={() => refreshAllData()}
              disabled={isDataLoading}
              className="nb-btn-icon disabled:opacity-40"
              aria-label="Refresh Data"
              title="Sync Latest Data"
            >
              <RefreshCw 
                className={`w-4 h-4 stroke-[2.2] ${isDataLoading ? 'animate-spin' : ''}`} 
                style={{ color: isDataLoading ? 'var(--nb-accent)' : undefined }} 
              />
            </button>

            {/* Profile */}
            <button
              onClick={() => handleTabChange('profile')}
              className="flex items-center gap-2 h-11 pl-1.5 pr-2 sm:pr-3.5 rounded-full bg-[var(--nb-surface-accent)] hover:bg-[var(--nb-divider)] transition-all cursor-pointer"
              aria-label="Profile"
            >
              <div className="w-8 h-8 rounded-full overflow-hidden bg-white shadow-sm flex-shrink-0">
                <img
                  src={currentUser.profile_pic || `https://api.dicebear.com/9.x/notionists/svg?seed=${currentUser.rollNumber || currentUser.uid}`}
                  alt={currentUser.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="text-left hidden sm:block">
                <p className="text-xs font-bold text-[var(--nb-content)] leading-tight truncate max-w-[76px]">{currentUser.name.split(' ')[0]}</p>
                <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded-full leading-none uppercase inline-block mt-0.5 ${
                  currentUser.role === 'admin' ? 'nb-pill-coral' :
                  currentUser.role === 'president' || currentUser.role === 'associate' ? 'nb-pill-purple' :
                  currentUser.role === 'coordinator' ? 'nb-pill-blue' : 'nb-pill-green'
                }`}>
                  {currentUser.role}
                </span>
              </div>
            </button>
          </div>
        </div>
      </header>

      {/* Core View Display (extends full height so content scrolls behind floating dock) */}
      <div 
        className="flex-1 flex flex-col min-h-0 relative w-full overflow-hidden"
      >
        <div className="flex-1 flex flex-col min-h-0 w-full max-w-6xl mx-auto">
          <React.Suspense fallback={<ViewLoadingFallback />}>
            <Outlet />
          </React.Suspense>
        </div>
      </div>

      {/* Floating Dock Navigation Bar */}
      <FloatingDockNav
        activeTab={currentTab}
        onTabChange={handleTabChange}
        isOffline={!isOnline}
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
