import React, { useState, useEffect } from 'react';
import { 
  Bell, 
  X, 
  CheckCheck, 
  CheckCircle2, 
  Award, 
  Calendar, 
  Sparkles, 
  Camera, 
  Megaphone, 
  Info, 
  ArrowRight,
  ShieldAlert,
  Volume2,
  Trash2
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { AppNotification } from '../types';
import { 
  markNotificationAsRead, 
  markAllNotificationsAsRead, 
  requestNotificationPermission,
  deleteAppNotification,
  deleteMultipleNotifications
} from '../firebase';

interface NotificationInboxDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  notifications: AppNotification[];
  currentUserId: string;
  activeTenantId?: string;
  onClearedIdsChange?: (ids: Set<string>) => void;
}

export const NotificationInboxDrawer: React.FC<NotificationInboxDrawerProps> = ({
  isOpen,
  onClose,
  notifications,
  currentUserId,
  activeTenantId,
  onClearedIdsChange
}) => {
  const navigate = useNavigate();
  const [filter, setFilter] = useState<'all' | 'unread' | 'events' | 'system' | 'important'>('all');
  const [isRequestingPerm, setIsRequestingPerm] = useState(false);

  // Cleared/Dismissed notification IDs per user (persisted in localStorage)
  const storageKey = `notx_cleared_notifs_${currentUserId || 'guest'}`;
  const [clearedIds, setClearedIds] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      return saved ? new Set(JSON.parse(saved)) : new Set();
    } catch {
      return new Set();
    }
  });

  // Keep storage in sync when current user changes
  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      const nextSet = saved ? new Set<string>(JSON.parse(saved)) : new Set<string>();
      setClearedIds(nextSet);
      onClearedIdsChange?.(nextSet);
    } catch {
      setClearedIds(new Set());
    }
  }, [currentUserId]);

  const saveClearedIds = (updatedSet: Set<string>) => {
    setClearedIds(updatedSet);
    onClearedIdsChange?.(updatedSet);
    try {
      localStorage.setItem(storageKey, JSON.stringify(Array.from(updatedSet)));
    } catch (e) {
      console.warn('Failed to save cleared notifications:', e);
    }
  };

  if (!isOpen) return null;

  // Active notifications excluding any cleared by the user
  const activeNotifications = notifications.filter(n => !clearedIds.has(n.id));
  const unreadCount = activeNotifications.filter(n => !n.read).length;

  const filteredNotifications = activeNotifications.filter(n => {
    if (filter === 'unread') return !n.read;
    if (filter === 'events') return n.type === 'event' || n.type === 'registration' || n.type === 'attendance';
    if (filter === 'system') return n.type === 'system' || n.type === 'announcement';
    if (filter === 'important') {
      return n.type === 'attendance' || n.type === 'promotion' || n.type === 'assignment' || n.type === 'registration';
    }
    return true;
  });

  const handleMarkAllRead = async () => {
    const unreadIds = activeNotifications.filter(n => !n.read).map(n => n.id);
    if (unreadIds.length > 0) {
      await markAllNotificationsAsRead(unreadIds);
    }
  };

  // Delete a single notification (clear one)
  const handleDeleteOne = async (e: React.MouseEvent, notif: AppNotification) => {
    e.stopPropagation();
    
    // 1. Immediately remove from current user's feed
    const nextSet = new Set(clearedIds);
    nextSet.add(notif.id);
    saveClearedIds(nextSet);

    // 2. If it's a direct notification for this user, delete from Firestore
    if (notif.userId === currentUserId) {
      await deleteAppNotification(notif.id);
    }
  };

  // Delete all visible notifications (clear all)
  const handleClearAll = async () => {
    if (activeNotifications.length === 0) return;

    // 1. Mark all active as cleared locally
    const nextSet = new Set(clearedIds);
    const directIdsToDelete: string[] = [];
    activeNotifications.forEach(n => {
      nextSet.add(n.id);
      if (n.userId === currentUserId) {
        directIdsToDelete.push(n.id);
      }
    });
    saveClearedIds(nextSet);

    // 2. If any direct notifications exist, batch delete them from Firestore
    if (directIdsToDelete.length > 0) {
      await deleteMultipleNotifications(directIdsToDelete);
    }
  };

  const handleNotificationClick = async (notif: AppNotification) => {
    if (!notif.read) {
      await markNotificationAsRead(notif.id);
    }
    if (notif.link) {
      onClose();
      // Handle relative vs absolute links
      if (notif.link.startsWith('/')) {
        navigate(notif.link);
      } else {
        window.open(notif.link, '_blank');
      }
    }
  };

  const handleEnableBrowserPush = async () => {
    setIsRequestingPerm(true);
    try {
      await requestNotificationPermission();
    } finally {
      setIsRequestingPerm(false);
    }
  };

  const getNotificationIcon = (type: AppNotification['type']) => {
    switch (type) {
      case 'attendance':
        return <CheckCircle2 className="w-4 h-4 text-emerald-600" />;
      case 'promotion':
        return <Award className="w-4 h-4 text-amber-600" />;
      case 'assignment':
        return <Calendar className="w-4 h-4 text-blue-600" />;
      case 'registration':
        return <Sparkles className="w-4 h-4 text-[#0047FF]" />;
      case 'event':
        return <Sparkles className="w-4 h-4 text-orange-600" />;
      case 'gallery':
        return <Camera className="w-4 h-4 text-purple-600" />;
      case 'announcement':
        return <Megaphone className="w-4 h-4 text-rose-600" />;
      case 'system':
        return <ShieldAlert className="w-4 h-4 text-[#0B0B0D]" />;
      default:
        return <Info className="w-4 h-4 text-gray-600" />;
    }
  };

  const getTypeLabel = (type: AppNotification['type']) => {
    switch (type) {
      case 'attendance': return 'ATTENDANCE';
      case 'promotion': return 'PROMOTION';
      case 'assignment': return 'DUTY ASSIGNED';
      case 'registration': return 'PASS & REG';
      case 'event': return 'EVENT';
      case 'gallery': return 'GALLERY';
      case 'announcement': return 'BROADCAST';
      case 'system': return 'SYSTEM & AUTH';
      default: return 'NOTX SYSTEM';
    }
  };

  const formatRelativeTime = (isoString?: string) => {
    if (!isoString) return '';
    try {
      const diffMs = Date.now() - new Date(isoString).getTime();
      const diffSec = Math.floor(diffMs / 1000);
      const diffMin = Math.floor(diffSec / 60);
      const diffHr = Math.floor(diffMin / 60);
      const diffDay = Math.floor(diffHr / 24);

      if (diffSec < 60) return 'Just now';
      if (diffMin < 60) return `${diffMin}m ago`;
      if (diffHr < 24) return `${diffHr}h ago`;
      if (diffDay < 7) return `${diffDay}d ago`;
      return new Date(isoString).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    } catch {
      return '';
    }
  };

  const hasPushDeniedOrDefault = typeof window !== 'undefined' && 'Notification' in window && Notification.permission !== 'granted';

  return (
    <div className="fixed inset-0 z-50 flex justify-end animate-fadeIn">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity" 
        onClick={onClose} 
      />

      {/* Drawer Panel */}
      <div 
        className="relative w-full max-w-md bg-[var(--nb-surface)] text-[var(--nb-content)] h-full flex flex-col z-10 shadow-2xl border-l border-[var(--nb-divider)] animate-slideInRight"
      >
        {/* Header (Hyperactive Obsidian + Lime) */}
        <div 
          className="p-4 sm:p-5 bg-[#0B0B0D] text-white flex items-center justify-between gap-3 shrink-0"
        >
          <div className="flex items-center gap-2.5">
            <div 
              className="w-9 h-9 rounded-2xl bg-[#DAFB71] flex items-center justify-center shrink-0"
            >
              <Bell className="w-5 h-5 text-[#0B0B0D]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="mx-display text-lg sm:text-xl tracking-tight leading-none text-white">
                  Notifications
                </h2>
                {unreadCount > 0 && (
                  <span className="bg-[#DAFB71] text-[#0B0B0D] font-mono font-black text-[10px] px-2 py-0.5 rounded-full">
                    {unreadCount} NEW
                  </span>
                )}
              </div>
              <p className="text-[11px] font-mono text-white/65 mt-0.5">
                Auth, Passes, Attendance &amp; PWA Alerts
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="min-h-[36px] rounded-full text-[10px] font-mono font-bold uppercase px-2.5 py-1 flex items-center gap-1 cursor-pointer bg-white/15 text-white hover:bg-white/25 transition-colors"
                title="Mark all as read"
              >
                <CheckCheck className="w-3.5 h-3.5 text-[#DAFB71]" />
                <span className="hidden sm:inline">Read</span>
              </button>
            )}
            {activeNotifications.length > 0 && (
              <button
                type="button"
                onClick={handleClearAll}
                className="min-h-[36px] rounded-full text-[10px] font-mono font-bold uppercase px-2.5 py-1 flex items-center gap-1 cursor-pointer bg-rose-500/20 text-rose-200 hover:bg-rose-500/30 transition-colors"
                title="Clear all notifications"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Clear</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer transition-colors shrink-0"
              title="Close drawer"
              aria-label="Close notifications drawer"
            >
              <X className="w-4 h-4 stroke-[2.5]" />
            </button>
          </div>
        </div>

        {/* Web Push / Installed PWA Permission Banner if not enabled */}
        {hasPushDeniedOrDefault && (
          <div className="p-3.5 bg-[#0047FF] text-white flex items-start gap-3 text-xs shrink-0">
            <Volume2 className="w-4 h-4 text-[#DAFB71] shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-bold text-white leading-snug">
                Enable Instant Device &amp; PWA Alerts
              </p>
              <p className="text-[11px] text-white/80 mt-0.5">
                Get live notifications for sign-ins, event passes, attendance check-ins, and app updates.
              </p>
              <button
                type="button"
                onClick={handleEnableBrowserPush}
                disabled={isRequestingPerm}
                className="mt-2 min-h-[34px] text-[10px] font-mono font-black uppercase px-3 py-1 rounded-full bg-[#DAFB71] hover:brightness-95 text-[#0B0B0D] cursor-pointer"
              >
                {isRequestingPerm ? 'Requesting...' : 'Turn On Live Alerts'}
              </button>
            </div>
          </div>
        )}

        {/* Scrollable Filter Pills */}
        <div className="px-4 py-2.5 border-b border-[var(--nb-divider)] flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0 bg-[var(--nb-surface)]">
          {[
            { id: 'all', label: `All (${activeNotifications.length})` },
            { id: 'unread', label: `Unread (${unreadCount})` },
            { id: 'events', label: 'Passes & Events' },
            { id: 'system', label: 'Auth & System' },
            { id: 'important', label: 'Milestones' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id as typeof filter)}
              className={`shrink-0 text-[11px] font-mono font-bold px-3 py-1.5 rounded-full transition-all cursor-pointer ${
                filter === tab.id
                  ? 'bg-[#0B0B0D] text-[#DAFB71] shadow-sm'
                  : 'bg-[var(--nb-surface-accent)] text-[var(--nb-secondary)] hover:text-[var(--nb-content)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Notification List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 no-scrollbar">
          {filteredNotifications.length === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center text-center p-6 border-2 border-dashed border-neutral-300 dark:border-neutral-700 rounded-lg">
              <div className="w-12 h-12 rounded-full bg-neutral-100 dark:bg-neutral-800 border border-black/15 flex items-center justify-center mb-3">
                <Bell className="w-6 h-6 text-neutral-400" />
              </div>
              <h4 className="nb-headline text-base text-[var(--nb-content)]">
                All Caught Up!
              </h4>
              <p className="text-xs text-[var(--nb-secondary)] max-w-xs mt-1">
                {filter === 'unread'
                  ? 'No unread notifications at the moment.'
                  : 'You have no notifications in your feed. When events are published or attendance is scanned, you will see them here.'}
              </p>
            </div>
          ) : (
            filteredNotifications.map((notif) => {
              const isUnread = !notif.read;
              return (
                <div
                  key={notif.id}
                  onClick={() => handleNotificationClick(notif)}
                  className={`relative p-3.5 rounded-lg border border-black/15 transition-all cursor-pointer ${
                    isUnread
                      ? 'bg-amber-50/70 dark:bg-amber-950/30 shadow-[var(--shadow-hard)]'
                      : 'bg-[var(--nb-surface)] hover:bg-neutral-50 dark:hover:bg-neutral-900 shadow-[var(--shadow-hard-sm)]'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    {/* Icon Badge */}
                    <div 
                      className={`w-8 h-8 rounded border-1.5 border-black shrink-0 flex items-center justify-center ${
                        isUnread ? 'bg-white shadow-[var(--shadow-hard-sm)]' : 'bg-neutral-100 dark:bg-neutral-800'
                      }`}
                    >
                      {getNotificationIcon(notif.type)}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-mono text-[9px] font-black uppercase tracking-wider px-1.5 py-0.5 rounded bg-black/10 dark:bg-white/10 text-neutral-800 dark:text-neutral-200">
                          {getTypeLabel(notif.type)}
                        </span>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[10px] text-neutral-500 shrink-0">
                            {formatRelativeTime(notif.createdAt)}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => handleDeleteOne(e, notif)}
                            className="p-1 rounded text-neutral-400 hover:text-rose-600 hover:bg-rose-100 dark:hover:bg-rose-950/60 transition-colors cursor-pointer"
                            title="Delete notification"
                            aria-label="Delete notification"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <h4 className={`text-sm leading-snug ${isUnread ? 'font-black text-black dark:text-white' : 'font-bold text-neutral-800 dark:text-neutral-200'}`}>
                        {notif.title}
                      </h4>

                      <p className="text-xs text-neutral-600 dark:text-neutral-300 mt-1 leading-relaxed break-words">
                        {notif.message}
                      </p>

                      {notif.link && (
                        <div className="mt-2.5 flex items-center gap-1 text-[11px] font-mono font-bold text-blue-600 dark:text-blue-400 group">
                          <span>View Details</span>
                          <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                        </div>
                      )}
                    </div>

                    {/* Unread indicator dot */}
                    {isUnread && (
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-500 border border-black shrink-0 mt-1" />
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="p-3 border-t border-black/10 bg-[var(--nb-surface-accent)] text-center text-[10px] font-mono text-[var(--nb-secondary)] shrink-0">
          NOTX Live Dispatch • Multi-Tenant Feed
        </div>
      </div>
    </div>
  );
};
export default NotificationInboxDrawer;
