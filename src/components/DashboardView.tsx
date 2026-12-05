import React, { useState, useEffect } from 'react';
import {
  Calendar,
  Award,
  ChevronRight,
  Volume2,
  Trophy,
  Plus,
  Trash2,
  CheckCircle2,
  Edit3,
  Eye,
  Search,
  X,
} from 'lucide-react';
import {
  UserProfile,
  DepartmentEvent,
  Announcement,
  EventRegistration,
  EventWinner,
  Tenant,
  AppBranding,
  SUPER_ADMIN_EMAILS,
} from '../types';
import { subscribeToEventWinners, deleteEventWinner } from '../firebase';
import AddEventWinnerModal from './AddEventWinnerModal';
import WinnerDetailsModal from './WinnerDetailsModal';
import HoldButton from './HoldButton';
import { Card, StatCard } from './ui/Card';
import { Button } from './ui/Button';
import { Badge } from './ui/Badge';
import { Input } from './ui/Input';
import { Dialog } from './ui/Dialog';
import { SkeletonCard } from './ui/Skeleton';
import { EmptyState } from './ui/EmptyState';
import {
  getUserRegistrations,
  getCategoryBadgeVariant,
} from '../utils/uiHelpers';

interface DashboardViewProps {
  user: UserProfile;
  allUsers?: UserProfile[];
  events: DepartmentEvent[];
  announcements: Announcement[];
  registrations: EventRegistration[];
  onNavigate: (tab: string) => void;
  onSelectEvent: (event: DepartmentEvent) => void;
  isLoading?: boolean;
  activeTenantId?: string;
  activeTenant?: Tenant | null;
  branding?: AppBranding;
}

export default function DashboardView({
  user,
  allUsers = [],
  events,
  announcements,
  registrations,
  onNavigate,
  onSelectEvent,
  isLoading = false,
  activeTenantId,
  activeTenant,
}: DashboardViewProps) {
  const [winners, setWinners] = useState<EventWinner[]>([]);
  const [isAddWinnerOpen, setIsAddWinnerOpen] = useState(false);
  const [winnerToEdit, setWinnerToEdit] = useState<EventWinner | null>(null);
  const [winnerToView, setWinnerToView] = useState<EventWinner | null>(null);
  const [winnerToDelete, setWinnerToDelete] = useState<EventWinner | null>(null);
  const [isDeletingWinner, setIsDeletingWinner] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [winnerSearch, setWinnerSearch] = useState('');
  const [winnerRankFilter, setWinnerRankFilter] = useState<'all' | '1st' | '2nd' | '3rd' | 'Special'>('all');

  const resolvedTenantId = activeTenantId || user.tenantId;

  useEffect(() => {
    const unsub = subscribeToEventWinners((fetchedWinners) => {
      setWinners(fetchedWinners);
    }, resolvedTenantId);
    return () => unsub();
  }, [resolvedTenantId]);

  const isSuper = Boolean(user.isSuperAdmin || SUPER_ADMIN_EMAILS.includes(user.email.toLowerCase()));
  const canManageWinners = Boolean(
    isSuper ||
      user.role === 'admin' ||
      user.role === 'president' ||
      (user.role === 'associate' && user.powers?.canManageEvents)
  );

  const handleOpenAdd = () => {
    setWinnerToEdit(null);
    setIsAddWinnerOpen(true);
  };

  const handleOpenEdit = (w: EventWinner) => {
    setWinnerToEdit(w);
    setIsAddWinnerOpen(true);
  };

  const confirmDeleteWinner = async () => {
    if (!winnerToDelete) return;
    setIsDeletingWinner(true);
    try {
      await deleteEventWinner(winnerToDelete.winnerId);
      setToastMessage(`Removed "${winnerToDelete.studentName}" from Wall of Champions.`);
      setTimeout(() => setToastMessage(null), 3500);
      setWinnerToDelete(null);
    } catch (err) {
      console.error('Failed to delete event winner:', err);
    } finally {
      setIsDeletingWinner(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 pt-5 pb-6 space-y-5">
        <SkeletonCard className="h-32" />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          {[1, 2, 3, 4].map((i) => (
            <SkeletonCard key={i} className="h-28" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <SkeletonCard className="lg:col-span-7 h-64" />
          <SkeletonCard className="lg:col-span-5 h-64" />
        </div>
      </div>
    );
  }

  const myRegs = getUserRegistrations(registrations, user);
  const upcomingEvents = events.filter((e) => new Date(e.date) >= new Date()).slice(0, 3);
  const nextRegisteredEvent = events.find((ev) =>
    myRegs.some((r) => r.eventId === ev.eventId && new Date(ev.date) >= new Date())
  );

  const recentAnnouncements = [...announcements]
    .sort((a, b) => {
      const tsA = parseInt(a.announcementId.split('_')[1] || '0', 10);
      const tsB = parseInt(b.announcementId.split('_')[1] || '0', 10);
      if (tsA && tsB) return tsB - tsA;
      return new Date(b.date).getTime() - new Date(a.date).getTime();
    })
    .slice(0, 3);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const firstName = user.name?.split(' ')[0] || user.name || 'Member';

  const filteredWinners = winners.filter((winner) => {
    if (winnerRankFilter !== 'all') {
      if (winnerRankFilter === '1st' && !winner.position.includes('1st')) return false;
      if (winnerRankFilter === '2nd' && !winner.position.includes('2nd')) return false;
      if (winnerRankFilter === '3rd' && !winner.position.includes('3rd')) return false;
      if (winnerRankFilter === 'Special' && !winner.position.toLowerCase().includes('special')) return false;
    }
    if (!winnerSearch.trim()) return true;
    const q = winnerSearch.toLowerCase().trim();
    return (
      (winner.studentName || '').toLowerCase().includes(q) ||
      (winner.rollNumber || '').toLowerCase().includes(q) ||
      (winner.eventTitle || '').toLowerCase().includes(q) ||
      (winner.prizeTitle || '').toLowerCase().includes(q) ||
      (winner.projectTitle || '').toLowerCase().includes(q) ||
      (winner.department || '').toLowerCase().includes(q)
    );
  });

  const getRankBadgeVariant = (position: string) => {
    if (position.includes('1st')) return 'warning' as const;
    if (position.includes('2nd')) return 'info' as const;
    if (position.includes('3rd')) return 'accent' as const;
    return 'neutral' as const;
  };

  return (
    <div className="flex-1 overflow-y-auto px-4 sm:px-6 pt-5 pb-8 space-y-6">
      {/* 1. CLEAN WORKSPACE HEADER & NEXT ACTION */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card variant="hero" padding="md" className="lg:col-span-8 flex flex-col justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <img
              src={
                user.profile_pic ||
                `https://api.dicebear.com/9.x/notionists/svg?seed=${user.rollNumber || user.uid}`
              }
              alt={user.name}
              className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl object-cover bg-[var(--bg-surface-subtle)] border border-[var(--border-default)] shrink-0"
            />

            <div className="min-w-0 flex-1">
              <p className="text-xs text-[var(--text-secondary)]">
                {greeting} · {activeTenant?.name || 'NotX Connect'}
              </p>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)] truncate">
                {firstName}
              </h2>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5 truncate font-mono">
                {[
                  isSuper ? 'Super Admin' : user.role,
                  user.rollNumber,
                  user.role === 'student' && (user.year || user.section)
                    ? `${user.year || ''}${user.section ? ` Sec ${user.section}` : ''}`.trim()
                    : user.position,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => onNavigate('events')} rightIcon={<ChevronRight className="w-3.5 h-3.5" />}>
              Explore Events
            </Button>
            <Button size="sm" variant="outline" onClick={() => onNavigate('profile')}>
              Passes & Certificates
            </Button>
          </div>
        </Card>

        {/* Next Registered Event / Quick Action Tile */}
        <Card padding="md" className="lg:col-span-4 flex flex-col justify-between gap-3">
          {nextRegisteredEvent ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  Next Registered Event
                </span>
                <Badge variant="success" dot>Confirmed</Badge>
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-[var(--text-primary)] line-clamp-2">
                  {nextRegisteredEvent.title}
                </h3>
                <p className="text-xs text-[var(--text-secondary)] mt-1 font-mono">
                  {nextRegisteredEvent.date}
                  {nextRegisteredEvent.startTime ? ` · ${nextRegisteredEvent.startTime}` : ''}
                  {nextRegisteredEvent.venue ? ` · ${nextRegisteredEvent.venue}` : ''}
                </p>
              </div>
              <Button
                size="sm"
                variant="secondary"
                fullWidth
                onClick={() => onSelectEvent(nextRegisteredEvent)}
              >
                Open Event & QR Pass
              </Button>
            </>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  Campus Activity
                </span>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  {upcomingEvents.length > 0
                    ? `${upcomingEvents.length} upcoming event${upcomingEvents.length > 1 ? 's' : ''} open`
                    : 'Stay synced with your department'}
                </h3>
                <p className="text-xs text-[var(--text-secondary)] mt-1">
                  Register for workshops and hackathons to unlock digital QR entry passes.
                </p>
              </div>
              <Button
                size="sm"
                variant="secondary"
                fullWidth
                onClick={() => onNavigate('events')}
              >
                Browse Event Schedule
              </Button>
            </>
          )}
        </Card>
      </div>

      {/* 2. COMPACT 4-TILE BENTO KPI GRID */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <StatCard
          label="Total Events"
          value={events.length}
          hint="View all events"
          icon={<Calendar className="w-4 h-4" />}
          tone="info"
          onClick={() => onNavigate('events')}
        />
        <StatCard
          label="My Passes"
          value={myRegs.length}
          hint="Active registrations"
          icon={<CheckCircle2 className="w-4 h-4" />}
          tone="success"
          onClick={() => onNavigate('events')}
        />
        <StatCard
          label="Bulletins"
          value={announcements.length}
          hint="Department notices"
          icon={<Volume2 className="w-4 h-4" />}
          tone="accent"
          onClick={() => onNavigate('announcements')}
        />
        <StatCard
          label="Champions"
          value={winners.length}
          hint="Wall of Fame"
          icon={<Trophy className="w-4 h-4" />}
          tone="warning"
          onClick={() => {
            document.getElementById('wall-of-champions')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}
        />
      </div>

      {/* 3. EDITORIAL UPCOMING EVENTS & BULLETINS SPLIT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Upcoming Events (7 cols) */}
        <section className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)] tracking-tight">
              Upcoming Events
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('events')}
              className="text-xs font-semibold text-[var(--tenant-accent)] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <span>See all</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {upcomingEvents.length === 0 ? (
            <EmptyState
              icon={<Calendar className="w-5 h-5" />}
              title="No upcoming events"
              description="New workshops, hackathons, and club sessions will appear here."
            />
          ) : (
            <div className="space-y-3">
              {upcomingEvents.map((event) => {
                const isRegistered = myRegs.some((r) => r.eventId === event.eventId);
                return (
                  <Card
                    key={event.eventId}
                    variant="interactive"
                    padding="sm"
                    onClick={() => onSelectEvent(event)}
                    className="flex items-center gap-3.5"
                  >
                    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)] shrink-0">
                      <img
                        src={event.posterImage}
                        alt={event.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge variant={getCategoryBadgeVariant(event.category)}>{event.category}</Badge>
                        <span className="text-xs font-mono text-[var(--text-secondary)]">{event.date}</span>
                      </div>
                      <h4 className="text-sm font-bold text-[var(--text-primary)] truncate">
                        {event.title}
                      </h4>
                      <p className="text-xs text-[var(--text-secondary)] truncate">
                        {event.venue || 'Campus Venue'}
                      </p>
                    </div>
                    <div className="shrink-0">
                      <Badge variant={isRegistered ? 'success' : 'info'} dot>
                        {isRegistered ? 'Registered' : 'Open'}
                      </Badge>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </section>

        {/* Latest Bulletins (5 cols) */}
        <section className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)] tracking-tight">
              Latest Bulletins
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('announcements')}
              className="text-xs font-semibold text-[var(--tenant-accent)] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <span>All bulletins</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {recentAnnouncements.length === 0 ? (
            <EmptyState
              icon={<Volume2 className="w-5 h-5" />}
              title="No recent bulletins"
              description="Departmental notices and circulars will show up here."
            />
          ) : (
            <Card padding="none" className="divide-y divide-[var(--border-subtle)] overflow-hidden">
              {recentAnnouncements.map((announce) => (
                <button
                  key={announce.announcementId}
                  type="button"
                  onClick={() => onNavigate('announcements')}
                  className="w-full text-left p-4 hover:bg-[var(--bg-surface-subtle)] transition-colors flex items-start gap-3 cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-xl bg-[var(--bg-surface-subtle)] text-[var(--tenant-accent)] flex items-center justify-center shrink-0 mt-0.5">
                    <Volume2 className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant={getCategoryBadgeVariant(announce.category)}>
                        {announce.category}
                      </Badge>
                      <span className="text-[11px] font-mono text-[var(--text-tertiary)] shrink-0">
                        {announce.date}
                      </span>
                    </div>
                    <h4 className="text-sm font-semibold text-[var(--text-primary)] truncate">
                      {announce.title}
                    </h4>
                    <p className="text-xs text-[var(--text-secondary)] line-clamp-1">
                      {announce.content}
                    </p>
                  </div>
                </button>
              ))}
            </Card>
          )}
        </section>
      </div>

      {/* 4. WALL OF CHAMPIONS */}
      <section id="wall-of-champions" className="space-y-4 pt-1">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <Trophy className="w-4 h-4 text-[var(--status-warning)] shrink-0" />
              <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)] tracking-tight">
                Wall of Champions
              </h3>
              {winners.length > 0 && (
                <span className="text-xs text-[var(--text-tertiary)] tabular-nums">
                  ({winners.length})
                </span>
              )}
            </div>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Verified hackathon and event awardees
            </p>
          </div>

          {canManageWinners && (
            <Button size="sm" onClick={handleOpenAdd} leftIcon={<Plus className="w-3.5 h-3.5" />}>
              Add Winner
            </Button>
          )}
        </div>

        {winners.length > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
            <div className="flex-1 min-w-0">
              <Input
                type="text"
                value={winnerSearch}
                onChange={(e) => setWinnerSearch(e.target.value)}
                placeholder="Search by name, roll no, event…"
                leftIcon={<Search className="w-4 h-4" />}
                rightElement={
                  winnerSearch ? (
                    <button
                      type="button"
                      onClick={() => setWinnerSearch('')}
                      aria-label="Clear search"
                      className="p-1.5 text-[var(--text-tertiary)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  ) : undefined
                }
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0 pb-0.5 sm:pb-0">
              {(
                [
                  { id: 'all', label: 'All' },
                  { id: '1st', label: '1st Place' },
                  { id: '2nd', label: '2nd Place' },
                  { id: '3rd', label: '3rd Place' },
                  { id: 'Special', label: 'Special' },
                ] as const
              ).map((f) => {
                const active = winnerRankFilter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setWinnerRankFilter(f.id)}
                    className={[
                      'px-3 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer',
                      active
                        ? 'bg-[var(--tenant-accent-soft)] text-[var(--tenant-accent)]'
                        : 'bg-[var(--bg-surface)] border border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
                    ].join(' ')}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {winners.length === 0 ? (
          <EmptyState
            icon={<Trophy className="w-6 h-6 text-[var(--status-warning)]" />}
            title="The podium is waiting"
            description={
              canManageWinners
                ? 'Department champions and hackathon winners will appear here. Feature your first winner now.'
                : 'Department competition winners and hackathon leaders will be celebrated here.'
            }
            action={
              canManageWinners ? (
                <Button size="sm" onClick={handleOpenAdd} leftIcon={<Plus className="w-3.5 h-3.5" />}>
                  Feature First Champion
                </Button>
              ) : undefined
            }
          />
        ) : filteredWinners.length === 0 ? (
          <EmptyState
            icon={<Search className="w-5 h-5" />}
            title={`No champions match "${winnerSearch}"`}
            description="Try adjusting your search query or reset the rank filter."
            action={
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  setWinnerSearch('');
                  setWinnerRankFilter('all');
                }}
              >
                Reset Filter
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {filteredWinners.map((winner) => (
              <Card
                key={winner.winnerId}
                variant="interactive"
                padding="md"
                onClick={() => setWinnerToView(winner)}
                className="flex flex-col justify-between gap-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <Badge variant={getRankBadgeVariant(winner.position)} icon={<Trophy className="w-3 h-3" />}>
                    {winner.position}
                  </Badge>
                  <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => setWinnerToView(winner)}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)] cursor-pointer"
                      title="View credential"
                      aria-label="View credential"
                    >
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                    {canManageWinners && (
                      <>
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(winner)}
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--text-secondary)] hover:bg-[var(--bg-surface-subtle)] cursor-pointer"
                          title="Edit"
                          aria-label="Edit winner"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setWinnerToDelete(winner)}
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-[var(--status-danger)] hover:bg-[var(--status-danger-bg)] cursor-pointer"
                          title="Remove"
                          aria-label="Remove winner"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <img
                    src={
                      winner.studentPhoto ||
                      `https://api.dicebear.com/9.x/notionists/svg?seed=${winner.rollNumber || winner.studentId}`
                    }
                    alt={winner.studentName}
                    className="w-11 h-11 rounded-xl object-cover bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)] shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <h4 className="text-sm font-bold text-[var(--text-primary)] truncate">
                      {winner.studentName}
                    </h4>
                    <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                      {winner.rollNumber && (
                        <span className="font-mono text-[11px] text-[var(--tenant-accent)] font-semibold">
                          {winner.rollNumber}
                        </span>
                      )}
                      <span className="text-xs text-[var(--text-tertiary)] truncate">
                        • {winner.department || activeTenant?.shortCode || activeTenant?.name || 'Department'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5 pt-2.5 border-t border-[var(--border-subtle)]">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                    <Calendar className="w-3.5 h-3.5 text-[var(--tenant-accent)] shrink-0" />
                    <span className="truncate">{winner.eventTitle}</span>
                  </div>
                  {winner.prizeTitle && (
                    <div className="text-xs font-medium text-[var(--status-warning)] flex items-center gap-1.5">
                      <Award className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{winner.prizeTitle}</span>
                    </div>
                  )}
                  {winner.awardDetails && (
                    <p className="text-xs text-[var(--text-secondary)] bg-[var(--bg-surface-subtle)] rounded-lg px-2.5 py-1.5 line-clamp-2">
                      {winner.awardDetails}
                    </p>
                  )}
                  {winner.projectTitle && (
                    <div className="text-xs font-mono text-[var(--text-primary)] bg-[var(--bg-surface-subtle)] rounded-lg px-2.5 py-1.5 truncate">
                      {winner.projectTitle}
                    </div>
                  )}
                </div>

                <div className="pt-2 border-t border-[var(--border-subtle)] flex justify-between items-center text-[11px] text-[var(--text-tertiary)]">
                  <span className="font-semibold text-[var(--tenant-accent)]">View credential</span>
                  <span>{winner.addedBy ? `By ${winner.addedBy}` : 'Department'}</span>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Modals */}
      {isAddWinnerOpen && (
        <AddEventWinnerModal
          isOpen={isAddWinnerOpen}
          onClose={() => {
            setIsAddWinnerOpen(false);
            setWinnerToEdit(null);
          }}
          events={events}
          allUsers={allUsers}
          currentUser={user}
          initialWinner={winnerToEdit}
          activeTenant={activeTenant}
          onWinnerSaved={() => {
            setToastMessage(winnerToEdit ? 'Winner updated!' : 'New Champion published!');
            setTimeout(() => setToastMessage(null), 3500);
          }}
        />
      )}

      {winnerToView && (
        <WinnerDetailsModal
          isOpen={Boolean(winnerToView)}
          winner={winnerToView}
          onClose={() => setWinnerToView(null)}
          canManageWinners={canManageWinners}
          onEdit={(w) => {
            setWinnerToView(null);
            handleOpenEdit(w);
          }}
          onDelete={(w) => {
            setWinnerToView(null);
            setWinnerToDelete(w);
          }}
          activeTenant={activeTenant}
        />
      )}

      {/* Delete Winner Dialog */}
      <Dialog
        isOpen={Boolean(winnerToDelete)}
        onClose={() => !isDeletingWinner && setWinnerToDelete(null)}
        title="Remove from Wall of Champions?"
        description="This will remove the winner entry from the public showcase."
        size="sm"
        footer={
          winnerToDelete && (
            <div className="w-full flex items-center gap-2.5">
              <Button
                variant="secondary"
                className="flex-1"
                disabled={isDeletingWinner}
                onClick={() => setWinnerToDelete(null)}
              >
                Cancel
              </Button>
              <HoldButton
                size="sm"
                holdTime={1800}
                backgroundColor="var(--status-danger-bg)"
                fillColor="var(--status-danger)"
                textColor="var(--status-danger)"
                fillTextColor="#ffffff"
                radius={12}
                doneLabel="Removed"
                disabled={isDeletingWinner}
                onHold={confirmDeleteWinner}
                className="flex-1 text-xs font-semibold"
              >
                Hold to Remove
              </HoldButton>
            </div>
          )
        }
      >
        {winnerToDelete && (
          <div className="space-y-3">
            <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
              Remove <strong className="text-[var(--text-primary)]">{winnerToDelete.studentName}</strong> ({winnerToDelete.position}) for &ldquo;{winnerToDelete.eventTitle}&rdquo;?
            </p>
            <div className="flex items-center gap-3 p-3 rounded-2xl bg-[var(--bg-surface-subtle)]">
              <img
                src={
                  winnerToDelete.studentPhoto ||
                  `https://api.dicebear.com/9.x/notionists/svg?seed=${winnerToDelete.rollNumber || winnerToDelete.studentId}`
                }
                alt=""
                className="w-9 h-9 rounded-xl object-cover shrink-0"
              />
              <div className="min-w-0">
                <div className="text-xs font-bold text-[var(--text-primary)] truncate">
                  {winnerToDelete.studentName}
                </div>
                <div className="text-[11px] font-mono text-[var(--text-secondary)]">
                  {winnerToDelete.rollNumber} • {winnerToDelete.position}
                </div>
              </div>
            </div>
          </div>
        )}
      </Dialog>

      {/* Safe-area-aware Toast */}
      {toastMessage && (
        <div
          role="status"
          className="fixed top-20 right-4 z-[var(--z-toast)] px-4 py-2.5 rounded-xl bg-[var(--text-primary)] text-[var(--bg-canvas)] shadow-[var(--shadow-md)] flex items-center gap-2 text-xs sm:text-sm font-semibold animate-fadeIn"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0 text-[var(--status-success)]" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
