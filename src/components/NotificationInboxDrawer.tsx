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
  Volume2,
  Trash2,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { AppNotification } from '../types';
import {
  markNotificationAsRead,
  markAllNotificationsAsRead,
  requestNotificationPermission,
  deleteAppNotification,
  deleteMultipleNotifications,
} from '../firebase';
import { Button } from './ui/Button';
import { Badge } from './ui/Badge';
import { EmptyState } from './ui/EmptyState';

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
  onClearedIdsChange,
}) => {
  const navigate = useNavigate();
  const [filter, setFilter] = useState<'all' | 'unread' | 'important'>('all');
  const [isRequestingPerm, setIsRequestingPerm] = useState(false);

  const storageKey = `notx_cleared_notifs_${currentUserId || 'guest'}`;
  const [clearedIds, setClearedIds] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      return saved ? new Set(JSON.parse(saved)) : new Set();
    } catch {
      return new Set();
    }
  });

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

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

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

  const activeNotifications = notifications.filter((n) => !clearedIds.has(n.id));
  const unreadCount = activeNotifications.filter((n) => !n.read).length;

  const filteredNotifications = activeNotifications.filter((n) => {
    if (filter === 'unread') return !n.read;
    if (filter === 'important') {
      return n.type === 'attendance' || n.type === 'promotion' || n.type === 'assignment';
    }
    return true;
  });

  const handleMarkAllRead = async () => {
    const unreadIds = activeNotifications.filter((n) => !n.read).map((n) => n.id);
    if (unreadIds.length > 0) {
      await markAllNotificationsAsRead(unreadIds);
    }
  };

  const handleDeleteOne = async (e: React.MouseEvent, notif: AppNotification) => {
    e.stopPropagation();
    const nextSet = new Set(clearedIds);
    nextSet.add(notif.id);
    saveClearedIds(nextSet);

    if (notif.userId === currentUserId) {
      await deleteAppNotification(notif.id);
    }
  };

  const handleClearAll = async () => {
    if (activeNotifications.length === 0) return;
    const nextSet = new Set(clearedIds);
    const directIdsToDelete: string[] = [];
    activeNotifications.forEach((n) => {
      nextSet.add(n.id);
      if (n.userId === currentUserId) {
        directIdsToDelete.push(n.id);
      }
    });
    saveClearedIds(nextSet);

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
        return <CheckCircle2 className="w-4 h-4 text-[var(--status-success)]" />;
      case 'promotion':
        return <Award className="w-4 h-4 text-[var(--status-warning)]" />;
      case 'assignment':
        return <Calendar className="w-4 h-4 text-[var(--status-info)]" />;
      case 'event':
        return <Sparkles className="w-4 h-4 text-[var(--tenant-accent)]" />;
      case 'gallery':
        return <Camera className="w-4 h-4 text-[var(--status-info)]" />;
      case 'announcement':
        return <Megaphone className="w-4 h-4 text-[var(--status-danger)]" />;
      default:
        return <Info className="w-4 h-4 text-[var(--text-secondary)]" />;
    }
  };

  const getTypeLabel = (type: AppNotification['type']) => {
    switch (type) {
      case 'attendance': return 'Attendance';
      case 'promotion': return 'Promotion';
      case 'assignment': return 'Duty Assigned';
      case 'event': return 'Event';
      case 'gallery': return 'Gallery';
      case 'announcement': return 'Bulletin';
      default: return 'System';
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

  const hasPushDeniedOrDefault =
    typeof window !== 'undefined' && 'Notification' in window && Notification.permission !== 'granted';

  return (
    <div className="fixed inset-0 z-[var(--z-drawer)] flex justify-end animate-fadeIn" role="dialog" aria-modal="true" aria-label="Notifications">
      <div
        className="fixed inset-0 bg-[var(--bg-scrim)] backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      <div className="relative w-full max-w-md bg-[var(--bg-surface)] text-[var(--text-primary)] h-full flex flex-col z-10 shadow-[var(--shadow-lg)] border-l border-[var(--border-default)] animate-slideInRight">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-[var(--border-subtle)] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[var(--tenant-accent-soft)] text-[var(--tenant-accent)] flex items-center justify-center shrink-0">
              <Bell className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold tracking-tight">Notifications</h2>
                {unreadCount > 0 && <Badge variant="danger">{unreadCount} new</Badge>}
              </div>
              <p className="text-xs text-[var(--text-secondary)]">Realtime activity & alerts</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {unreadCount > 0 && (
              <Button
                size="sm"
                variant="secondary"
                onClick={handleMarkAllRead}
                leftIcon={<CheckCheck className="w-3.5 h-3.5 text-[var(--status-success)]" />}
                title="Mark all as read"
              >
                <span className="hidden sm:inline">Mark Read</span>
              </Button>
            )}
            {activeNotifications.length > 0 && (
              <Button
                size="sm"
                variant="ghost"
                onClick={handleClearAll}
                leftIcon={<Trash2 className="w-3.5 h-3.5 text-[var(--status-danger)]" />}
                title="Clear all notifications"
              >
                <span className="hidden sm:inline">Clear</span>
              </Button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close notifications"
              className="w-9 h-9 rounded-xl flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Web Push Banner */}
        {hasPushDeniedOrDefault && (
          <div className="p-3.5 bg-[var(--status-warning-bg)] border-b border-[var(--border-subtle)] flex items-start gap-3 text-xs shrink-0">
            <Volume2 className="w-4 h-4 text-[var(--status-warning)] shrink-0 mt-0.5" />
            <div className="flex-1 space-y-2">
              <div>
                <p className="font-semibold text-[var(--text-primary)]">Enable instant browser push</p>
                <p className="text-[var(--text-secondary)] mt-0.5">
                  Receive live alerts for attendance check-ins, announcements, and role updates.
                </p>
              </div>
              <Button size="sm" variant="primary" loading={isRequestingPerm} onClick={handleEnableBrowserPush}>
                Turn On Alerts
              </Button>
            </div>
          </div>
        )}

        {/* Filter Pills */}
        <div className="px-4 py-2.5 border-b border-[var(--border-subtle)] flex items-center gap-2 shrink-0 overflow-x-auto no-scrollbar">
          {(
            [
              { id: 'all', label: `All (${activeNotifications.length})` },
              { id: 'unread', label: `Unread (${unreadCount})` },
              { id: 'important', label: 'Milestones' },
            ] as const
          ).map((item) => {
            const active = filter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setFilter(item.id)}
                className={[
                  'px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap',
                  active
                    ? 'bg-[var(--tenant-accent-soft)] text-[var(--tenant-accent)]'
                    : 'bg-[var(--bg-surface-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
                ].join(' ')}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Feed */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5 no-scrollbar">
          {filteredNotifications.length === 0 ? (
            <EmptyState
              icon={<Bell className="w-5 h-5" />}
              title="All caught up"
              description={
                filter === 'unread'
                  ? 'You have no unread notifications right now.'
                  : 'Event updates, attendance check-ins, and circulars will appear here.'
              }
            />
          ) : (
            filteredNotifications.map((notif) => {
              const isUnread = !notif.read;
              return (
                <div
                  key={notif.id}
                  onClick={() => handleNotificationClick(notif)}
                  className={[
                    'relative p-3.5 rounded-2xl border transition-all cursor-pointer',
                    isUnread
                      ? 'bg-[var(--tenant-accent-soft)] border-[var(--border-strong)] shadow-[var(--shadow-xs)]'
                      : 'bg-[var(--bg-surface)] border-[var(--border-default)] hover:bg-[var(--bg-surface-subtle)]',
                  ].join(' ')}
                >
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] shrink-0 flex items-center justify-center">
                      {getNotificationIcon(notif.type)}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <Badge variant={isUnread ? 'accent' : 'neutral'}>
                          {getTypeLabel(notif.type)}
                        </Badge>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-[11px] text-[var(--text-tertiary)] shrink-0">
                            {formatRelativeTime(notif.createdAt)}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => handleDeleteOne(e, notif)}
                            className="p-1.5 rounded-lg text-[var(--text-tertiary)] hover:text-[var(--status-danger)] hover:bg-[var(--status-danger-bg)] transition-colors cursor-pointer"
                            title="Delete notification"
                            aria-label="Delete notification"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <h4 className={`text-sm leading-snug ${isUnread ? 'font-bold text-[var(--text-primary)]' : 'font-semibold text-[var(--text-primary)]'}`}>
                        {notif.title}
                      </h4>

                      <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed break-words">
                        {notif.message}
                      </p>

                      {notif.link && (
                        <div className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[var(--tenant-accent)]">
                          <span>View details</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </div>
                      )}
                    </div>

                    {isUnread && (
                      <span className="w-2 h-2 rounded-full bg-[var(--tenant-accent)] shrink-0 mt-1.5" aria-label="Unread" />
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div
          className="px-4 py-3 border-t border-[var(--border-subtle)] bg-[var(--bg-surface-subtle)] text-center text-[11px] text-[var(--text-tertiary)] shrink-0"
          style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom, 0px))' }}
        >
          NotX Connect • Live Multi-Tenant Dispatch
        </div>
      </div>
    </div>
  );
};

export default NotificationInboxDrawer;
