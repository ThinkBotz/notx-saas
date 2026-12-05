import React from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  Lock,
  Unlock,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  Image as ImageIcon,
  ShieldCheck,
  Check,
  Ticket,
  UserMinus,
  Zap,
  Download,
  X,
  FileText,
  Layers,
  GraduationCap,
  Pencil,
} from 'lucide-react';
import {
  DepartmentEvent,
  EventRegistration,
  IssuedCertificate,
  UserProfile,
  isSuperAdmin as checkIsSuperAdmin,
} from '../../types';
import HoldButton from '../HoldButton';
import { Dialog, Button, Badge, Input, Card, EmptyState } from '../ui';
import { getCategoryBadgeVariant } from '../../utils/uiHelpers';

interface TeamMemberDraft {
  name: string;
  rollNumber: string;
  year: string;
  section: string;
  phone: string;
}

export interface EventDetailModalProps {
  selectedEvent: DepartmentEvent | null;
  onClose: () => void;
  user: UserProfile;
  allUsers: UserProfile[];
  registrations: EventRegistration[];
  dbCertificates: IssuedCertificate[];
  posterOrientations: Record<string, 'portrait' | 'landscape'>;
  eventImageIdx: number;
  setEventImageIdx: React.Dispatch<React.SetStateAction<number>>;
  isManagementRole: boolean;
  canToggleRegistration: boolean;
  onToggleRegistrationStatus: (evt: DepartmentEvent, e?: React.MouseEvent) => void;
  userRegistration: EventRegistration | null | undefined;
  isCapacityFull: boolean;
  isDeadlinePassed: boolean;
  isSelectedEventCompleted: boolean;
  teamName: string;
  setTeamName: (v: string) => void;
  teamMembersInput: TeamMemberDraft[];
  setTeamMembersInput: React.Dispatch<React.SetStateAction<TeamMemberDraft[]>>;
  draftRoll: string;
  setDraftRoll: (v: string) => void;
  regFeedback: string;
  setRegFeedback: (v: string) => void;
  isRegistering: boolean;
  isWithdrawing: boolean;
  onRegister: () => void;
  onWithdraw: () => void;
  onOpenTicket: () => void;
  onRespondTeamInvite: (status: 'Accepted' | 'Declined') => Promise<void>;
  onAddTeammateByRoll: () => Promise<void>;
  onAttendance: (
    regId: string,
    currentStatus: 'Registered' | 'Attended' | 'Absent',
    newStatus: 'Registered' | 'Attended' | 'Absent'
  ) => void;
  isGeneratingBatch: boolean;
  batchFeedback: string;
  setBatchFeedback: (v: string) => void;
  onGenerateBatch: (eventId: string) => void;
  onExportCSV: () => void;
  onOpenEdit: (evt: DepartmentEvent) => void;
  onDeleteEvent: (evt: DepartmentEvent) => Promise<void>;
  onMessageCoordinator?: (roll: string) => void;
}

export default function EventDetailModal({
  selectedEvent,
  onClose,
  user,
  allUsers,
  registrations,
  dbCertificates,
  posterOrientations,
  eventImageIdx,
  setEventImageIdx,
  isManagementRole,
  canToggleRegistration,
  onToggleRegistrationStatus,
  userRegistration,
  isCapacityFull,
  isDeadlinePassed,
  isSelectedEventCompleted,
  teamName,
  setTeamName,
  teamMembersInput,
  setTeamMembersInput,
  draftRoll,
  setDraftRoll,
  regFeedback,
  isRegistering,
  isWithdrawing,
  onRegister,
  onWithdraw,
  onOpenTicket,
  onRespondTeamInvite,
  onAddTeammateByRoll,
  onAttendance,
  isGeneratingBatch,
  batchFeedback,
  setBatchFeedback,
  onGenerateBatch,
  onExportCSV,
  onOpenEdit,
  onDeleteEvent,
  onMessageCoordinator,
}: EventDetailModalProps) {
  if (!selectedEvent) return null;

  const eventRegistrations = registrations.filter(
    (r) => r.eventId === selectedEvent.eventId
  );
  const maxCap = selectedEvent.maxParticipants || 100;
  const fillPercent = Math.min(100, Math.round((eventRegistrations.length / maxCap) * 100));
  const spotsLeft = Math.max(0, maxCap - eventRegistrations.length);
  const isHouseFull = spotsLeft === 0;
  const isUserRegistered = Boolean(userRegistration);

  const isPrivileged =
    user.role === 'admin' ||
    user.role === 'president' ||
    checkIsSuperAdmin(user);

  const canManageParticipants =
    isPrivileged ||
    (user.role === 'associate' && Boolean(user.powers?.canViewRegistrations)) ||
    (user.role === 'coordinator' &&
      Boolean(user.assignedEvents?.includes(selectedEvent.eventId)));

  const canEditOrDelete =
    isPrivileged ||
    (user.role === 'associate' && Boolean(user.powers?.canManageEvents));

  const modalImg = selectedEvent.images?.[0] || selectedEvent.posterImage;
  const isModalPortrait =
    selectedEvent.posterOrientation === 'portrait' ||
    posterOrientations[modalImg] === 'portrait';

  const coordinatorNames = selectedEvent.studentCoordinators
    ? selectedEvent.studentCoordinators
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  return (
    <Dialog
      isOpen={Boolean(selectedEvent)}
      onClose={onClose}
      title={selectedEvent.title}
      description={`Pass #${selectedEvent.eventId.slice(-4).toUpperCase()} · ${selectedEvent.category}`}
      size="lg"
      mode="adaptive"
    >
      <div className="space-y-5">
        {/* Status Badges */}
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={getCategoryBadgeVariant(selectedEvent.category)}>
            {selectedEvent.category}
          </Badge>
          {selectedEvent.isRegistrationClosed ? (
            <Badge variant="danger" icon={<Lock className="w-3 h-3" />}>
              Registration Closed
            </Badge>
          ) : (
            <Badge variant="success" icon={<CheckCircle className="w-3 h-3" />}>
              Registration Open
            </Badge>
          )}
          <Badge variant="neutral">
            {selectedEvent.isTeamBased
              ? `Team (Max ${selectedEvent.maxTeamSize || 4})`
              : 'Individual'}
          </Badge>
        </div>

        {/* Media / Photo Gallery */}
        {selectedEvent.images && selectedEvent.images.length > 1 ? (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-1.5 text-[var(--accent)] font-semibold">
                <ImageIcon className="w-3.5 h-3.5" /> Event Photos
              </span>
              <span>
                {eventImageIdx + 1} / {selectedEvent.images.length}
              </span>
            </div>
            <div className="relative rounded-2xl overflow-hidden bg-black/90 border border-[var(--border-subtle)] aspect-video w-full flex items-center justify-center">
              <img
                src={selectedEvent.images[eventImageIdx] || selectedEvent.posterImage}
                alt={`${selectedEvent.title} photo ${eventImageIdx + 1}`}
                className="w-full h-full object-contain"
              />
              <button
                type="button"
                onClick={() =>
                  setEventImageIdx((prev) =>
                    prev === 0 ? selectedEvent.images!.length - 1 : prev - 1
                  )
                }
                className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/70 text-white hover:bg-black flex items-center justify-center border border-white/20 cursor-pointer transition-colors"
                aria-label="Previous photo"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setEventImageIdx((prev) =>
                    prev === selectedEvent.images!.length - 1 ? 0 : prev + 1
                  )
                }
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-black/70 text-white hover:bg-black flex items-center justify-center border border-white/20 cursor-pointer transition-colors"
                aria-label="Next photo"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {selectedEvent.images.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setEventImageIdx(idx)}
                  className={`shrink-0 w-14 h-14 rounded-xl overflow-hidden border-2 transition-all cursor-pointer ${
                    idx === eventImageIdx
                      ? 'border-[var(--accent)] opacity-100'
                      : 'border-[var(--border-subtle)] opacity-60 hover:opacity-100'
                  }`}
                >
                  <img src={img} alt={`thumb-${idx}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div
            className={`rounded-2xl overflow-hidden bg-black/90 border border-[var(--border-subtle)] flex items-center justify-center ${
              isModalPortrait
                ? 'max-h-[420px] aspect-[3/4] mx-auto w-full max-w-xs'
                : 'max-h-[280px] aspect-video w-full'
            }`}
          >
            <img
              src={modalImg}
              alt={selectedEvent.title}
              className="w-full h-full object-contain"
            />
          </div>
        )}

        {/* Editorial Description */}
        <p className="text-sm text-[var(--text-secondary)] leading-relaxed whitespace-pre-line">
          {selectedEvent.description}
        </p>

        {/* Organizer Gate Toggle */}
        {canToggleRegistration && (
          <Card
            padding="sm"
            variant="subtle"
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-start gap-3 min-w-0">
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  selectedEvent.isRegistrationClosed
                    ? 'bg-[var(--danger-soft)] text-[var(--danger)]'
                    : 'bg-[var(--success-soft)] text-[var(--success)]'
                }`}
              >
                {selectedEvent.isRegistrationClosed ? (
                  <Lock className="w-4 h-4" />
                ) : (
                  <Unlock className="w-4 h-4" />
                )}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-semibold text-[var(--text-primary)]">
                    {selectedEvent.isRegistrationClosed
                      ? 'Registration is Closed'
                      : 'Registration is Active'}
                  </span>
                  <Badge variant="neutral">Organizer Gate</Badge>
                </div>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  {selectedEvent.isRegistrationClosed
                    ? 'Students cannot submit responses until reopened.'
                    : 'Students can enroll while capacity remains.'}
                </p>
              </div>
            </div>

            <Button
              type="button"
              size="sm"
              variant={selectedEvent.isRegistrationClosed ? 'primary' : 'destructive'}
              leftIcon={
                selectedEvent.isRegistrationClosed ? (
                  <Unlock className="w-3.5 h-3.5" />
                ) : (
                  <Lock className="w-3.5 h-3.5" />
                )
              }
              onClick={(e) => onToggleRegistrationStatus(selectedEvent, e)}
              className="shrink-0"
            >
              {selectedEvent.isRegistrationClosed ? 'Reopen Registration' : 'Close Registration'}
            </Button>
          </Card>
        )}

        {/* Capacity Meter */}
        <Card padding="sm" variant="subtle" className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
              <Users className="w-4 h-4 text-[var(--accent)]" />
              Live Capacity Tracker
            </span>
            <Badge
              variant={isHouseFull ? 'danger' : spotsLeft <= 10 ? 'warning' : 'success'}
            >
              {isHouseFull ? 'Housefull' : `${spotsLeft} Seats Left · ${fillPercent}%`}
            </Badge>
          </div>
          <div className="h-2.5 w-full rounded-full bg-[var(--surface)] border border-[var(--border-subtle)] overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                isHouseFull
                  ? 'bg-[var(--danger)]'
                  : fillPercent > 80
                  ? 'bg-[var(--warning)]'
                  : 'bg-[var(--accent)]'
              }`}
              style={{ width: `${fillPercent}%` }}
            />
          </div>
          <div className="flex justify-between text-[11px] font-mono text-[var(--text-muted)]">
            <span>{eventRegistrations.length} Enrolled</span>
            <span>Capacity: {maxCap}</span>
          </div>
        </Card>

        {/* Key Metadata Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="p-3 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] flex items-start gap-2.5">
            <Calendar className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="text-[11px] font-mono text-[var(--text-muted)]">Date</div>
              <div className="text-xs font-semibold text-[var(--text-primary)]">
                {selectedEvent.date}
              </div>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] flex items-start gap-2.5">
            <Clock className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="text-[11px] font-mono text-[var(--text-muted)]">Time & Duration</div>
              <div className="text-xs font-semibold text-[var(--text-primary)]">
                {selectedEvent.startTime}
                {selectedEvent.endTime && selectedEvent.endTime !== 'N/A'
                  ? ` – ${selectedEvent.endTime}`
                  : ''}
                {selectedEvent.duration ? ` (${selectedEvent.duration})` : ''}
              </div>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] flex items-start gap-2.5">
            <MapPin className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="text-[11px] font-mono text-[var(--text-muted)]">Venue</div>
              <div className="text-xs font-semibold text-[var(--text-primary)] break-words">
                {selectedEvent.venue}
              </div>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] flex items-start gap-2.5">
            <GraduationCap className="w-4 h-4 text-[var(--accent)] shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="text-[11px] font-mono text-[var(--text-muted)]">Faculty Lead</div>
              <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                {selectedEvent.facultyCoordinator || 'Department Faculty'}
              </div>
            </div>
          </div>
        </div>

        {/* Student Coordinators */}
        {coordinatorNames.length > 0 && (
          <div className="p-3 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] space-y-2">
            <div className="text-[11px] font-mono font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Student Coordinators
            </div>
            <div className="flex flex-wrap gap-1.5">
              {coordinatorNames.map((coordName) => {
                const matched = allUsers.find(
                  (u) => u.name.toLowerCase() === coordName.toLowerCase()
                );
                return (
                  <button
                    key={coordName}
                    type="button"
                    disabled={!matched?.rollNumber || !onMessageCoordinator}
                    onClick={() => {
                      if (matched?.rollNumber && onMessageCoordinator) {
                        onMessageCoordinator(matched.rollNumber);
                      }
                    }}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--surface)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)] ${
                      matched?.rollNumber && onMessageCoordinator
                        ? 'hover:border-[var(--accent)] cursor-pointer'
                        : 'cursor-default'
                    }`}
                  >
                    <span>{coordName}</span>
                    {matched?.rollNumber && (
                      <span className="text-[10px] font-mono text-[var(--text-muted)]">
                        · {matched.rollNumber}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Rules & Requirements */}
        {(selectedEvent.rules || selectedEvent.requirements) && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {selectedEvent.rules && (
              <div className="p-3.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] space-y-1.5">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                  <FileText className="w-3.5 h-3.5 text-[var(--accent)]" />
                  Rules & Code of Conduct
                </div>
                <p className="text-xs text-[var(--text-secondary)] whitespace-pre-line leading-relaxed">
                  {selectedEvent.rules}
                </p>
              </div>
            )}
            {selectedEvent.requirements && (
              <div className="p-3.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] space-y-1.5">
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                  <Layers className="w-3.5 h-3.5 text-[var(--accent)]" />
                  Prerequisites & Materials
                </div>
                <p className="text-xs text-[var(--text-secondary)] whitespace-pre-line leading-relaxed">
                  {selectedEvent.requirements}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Registration / Management Guard / Pass Status */}
        {isManagementRole ? (
          <Card padding="md" variant="subtle" className="text-center space-y-2.5">
            <div className="w-10 h-10 mx-auto rounded-2xl bg-[var(--info-soft)] text-[var(--info)] flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h4 className="text-sm font-semibold text-[var(--text-primary)]">
              Administrative Account Guard
            </h4>
            <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto leading-relaxed">
              Administrative and Super Admin accounts are restricted from registering as participants to keep audit and attendance records accurate.
            </p>
            <div className="flex items-center justify-center gap-2 pt-1 flex-wrap">
              <Badge variant="neutral">
                Account: {checkIsSuperAdmin(user) ? 'Super Admin' : user.role === 'president' ? 'President' : 'Admin'}
              </Badge>
              <Badge variant="success">
                Enrolled: {eventRegistrations.length}
                {selectedEvent.maxParticipants ? ` / ${selectedEvent.maxParticipants}` : ''}
              </Badge>
            </div>
          </Card>
        ) : isUserRegistered ? (
          userRegistration?.studentId !== user.uid &&
          userRegistration?.teamMembers?.some(
            (m) =>
              m.rollNumber?.toLowerCase() === user.rollNumber?.toLowerCase() &&
              (m.status === 'Pending' || !m.status)
          ) ? (
            <Card padding="md" variant="subtle" className="text-center space-y-3">
              <div className="w-10 h-10 mx-auto rounded-2xl bg-[var(--warning-soft)] text-[var(--warning)] flex items-center justify-center">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-base font-display font-bold text-[var(--text-primary)]">
                  Team Invitation
                </h4>
                <p className="text-xs text-[var(--text-secondary)] mt-1">
                  Invited to join team <strong>“{userRegistration.teamName}”</strong> led by{' '}
                  <strong>{userRegistration.studentName}</strong>.
                </p>
              </div>
              <div className="flex gap-2.5">
                <Button
                  variant="primary"
                  className="flex-1"
                  onClick={() => onRespondTeamInvite('Accepted')}
                >
                  Accept Invitation
                </Button>
                <Button
                  variant="destructive"
                  className="flex-1"
                  onClick={() => onRespondTeamInvite('Declined')}
                >
                  Decline
                </Button>
              </div>
            </Card>
          ) : (
            <Card padding="md" variant="subtle" className="space-y-3.5">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[var(--success-soft)] text-[var(--success)] flex items-center justify-center shrink-0">
                    <Check className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                      Registration Confirmed
                    </h4>
                    <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                      <Badge variant="success">Status: {userRegistration?.status}</Badge>
                      {userRegistration?.teamName && (
                        <Badge variant="neutral">Team: {userRegistration.teamName}</Badge>
                      )}
                    </div>
                  </div>
                </div>

                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  leftIcon={<Ticket className="w-4 h-4" />}
                  onClick={onOpenTicket}
                >
                  View Event Pass
                </Button>
              </div>

              {userRegistration?.teamMembers && userRegistration.teamMembers.length > 0 && (
                <div className="p-3 rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)] space-y-1.5">
                  <div className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                    Teammate Status
                  </div>
                  {userRegistration.teamMembers.map((m, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between gap-2 text-xs py-1 border-b last:border-b-0 border-[var(--border-subtle)]/60"
                    >
                      <span className="text-[var(--text-primary)] truncate">
                        {m.name} ({m.rollNumber})
                      </span>
                      <Badge
                        variant={
                          m.status === 'Accepted'
                            ? 'success'
                            : m.status === 'Declined'
                            ? 'danger'
                            : 'warning'
                        }
                      >
                        {m.status || 'Pending'}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}

              <div className="pt-2 border-t border-[var(--border-subtle)]">
                {userRegistration?.status === 'Attended' ? (
                  <div className="text-center space-y-1">
                    <Badge variant="success" icon={<ShieldCheck className="w-3.5 h-3.5" />}>
                      Attendance Verified · Locked
                    </Badge>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      Verified attendance records cannot be self-withdrawn.
                    </p>
                  </div>
                ) : isSelectedEventCompleted ? (
                  <div className="text-center space-y-1">
                    <Badge variant="neutral" icon={<Clock className="w-3.5 h-3.5" />}>
                      Event Concluded · Withdrawal Closed
                    </Badge>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <Button
                      type="button"
                      variant="destructive"
                      fullWidth
                      loading={isWithdrawing}
                      leftIcon={<UserMinus className="w-4 h-4" />}
                      onClick={onWithdraw}
                    >
                      Withdraw Registration
                    </Button>
                    <p className="text-[11px] text-[var(--text-muted)] text-center">
                      Changed plans? Withdraw before the event concludes to release your seat.
                    </p>
                  </div>
                )}
              </div>
            </Card>
          )
        ) : (
          <Card padding="md" variant="subtle" className="space-y-3.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                Register for this event
              </h4>
              <Badge variant="accent">
                {selectedEvent.isTeamBased
                  ? `Team (Max ${selectedEvent.maxTeamSize || 4})`
                  : 'Individual'}
              </Badge>
            </div>

            {selectedEvent.isTeamBased ? (
              <div className="space-y-3">
                <Input
                  label="Team Name *"
                  required
                  placeholder="e.g. Neurons Crew"
                  value={teamName}
                  onChange={(e) => setTeamName(e.target.value)}
                />

                {teamMembersInput.length > 0 && (
                  <div className="space-y-1.5 p-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)]">
                    <div className="text-[11px] font-mono text-[var(--text-muted)]">
                      Added Teammates ({teamMembersInput.length + 1} of{' '}
                      {selectedEvent.maxTeamSize || 4})
                    </div>
                    {teamMembersInput.map((m, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border-subtle)] text-xs flex-wrap"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-[var(--text-primary)] truncate">
                            {m.name}
                          </div>
                          <div className="text-[11px] font-mono text-[var(--text-muted)]">
                            {m.rollNumber} · {m.year} Sec {m.section}
                          </div>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          onClick={() =>
                            setTeamMembersInput(teamMembersInput.filter((_, i) => i !== idx))
                          }
                        >
                          Remove
                        </Button>
                      </div>
                    ))}
                  </div>
                )}

                {teamMembersInput.length < (selectedEvent.maxTeamSize || 4) - 1 ? (
                  <div className="p-3 rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)] space-y-2.5">
                    <div className="text-xs font-semibold text-[var(--text-primary)]">
                      Add Teammate by Roll Number
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <Input
                        placeholder="Enter Roll Number"
                        value={draftRoll}
                        onChange={(e) => setDraftRoll(e.target.value)}
                        containerClassName="flex-1"
                      />
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={onAddTeammateByRoll}
                        className="shrink-0"
                      >
                        + Add Member
                      </Button>
                    </div>
                    {regFeedback && (
                      <p className="text-xs text-[var(--danger)] font-medium">{regFeedback}</p>
                    )}
                  </div>
                ) : (
                  <p className="text-xs font-medium text-[var(--text-muted)] text-center py-2">
                    Maximum team size reached.
                  </p>
                )}
              </div>
            ) : (
              <p className="text-xs text-[var(--text-secondary)]">
                Registering individually as <strong>{user.name}</strong> (
                {user.rollNumber || user.email}).
              </p>
            )}

            {selectedEvent.isRegistrationClosed ? (
              <div className="p-3.5 rounded-xl bg-[var(--danger-soft)] border border-[var(--danger)]/30 text-center space-y-1">
                <p className="text-xs font-semibold text-[var(--danger)]">
                  Registrations Closed by Organizers
                </p>
              </div>
            ) : isCapacityFull ? (
              <div className="p-3.5 rounded-xl bg-[var(--danger-soft)] border border-[var(--danger)]/30 text-center space-y-1">
                <p className="text-xs font-semibold text-[var(--danger)]">
                  Maximum capacity ({selectedEvent.maxParticipants}) reached
                </p>
              </div>
            ) : isDeadlinePassed ? (
              <div className="p-3.5 rounded-xl bg-[var(--warning-soft)] border border-[var(--warning)]/30 text-center space-y-1">
                <p className="text-xs font-semibold text-[var(--warning)]">
                  Registration deadline has passed
                </p>
              </div>
            ) : (
              <Button
                type="button"
                variant="primary"
                fullWidth
                loading={isRegistering}
                onClick={onRegister}
              >
                {selectedEvent.isTeamBased ? 'Confirm Team Registration' : 'Confirm Registration'}
              </Button>
            )}
          </Card>
        )}

        {/* Participants & Attendance Dashboard */}
        {canManageParticipants && (
          <div className="pt-4 border-t border-[var(--border-subtle)] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-display font-bold text-[var(--text-primary)]">
                  Participants & Attendance
                </h4>
                <p className="text-xs text-[var(--text-muted)]">
                  {eventRegistrations.length} students registered
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  loading={isGeneratingBatch}
                  disabled={!eventRegistrations.some((r) => r.status === 'Attended')}
                  leftIcon={<Zap className="w-3.5 h-3.5" />}
                  onClick={() => onGenerateBatch(selectedEvent.eventId)}
                >
                  Generate Batch Certs
                </Button>

                {eventRegistrations.length > 0 && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    leftIcon={<Download className="w-3.5 h-3.5" />}
                    onClick={onExportCSV}
                  >
                    Export CSV
                  </Button>
                )}
              </div>
            </div>

            {batchFeedback && (
              <div className="p-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] text-xs font-medium flex items-center justify-between gap-2">
                <span>{batchFeedback}</span>
                <button
                  type="button"
                  onClick={() => setBatchFeedback('')}
                  className="p-1 rounded-lg hover:bg-[var(--surface)] cursor-pointer"
                  aria-label="Dismiss"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {eventRegistrations.length === 0 ? (
              <EmptyState
                icon={<Users className="w-4 h-4" />}
                title="No registrations yet"
                description="Enrolled students and teams will appear here."
                className="py-6"
              />
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {eventRegistrations.map((reg) => {
                  const regCert = dbCertificates.find(
                    (c) =>
                      c.eventId === selectedEvent.eventId &&
                      (c.studentId === reg.studentId ||
                        (reg.rollNumber &&
                          c.rollNumber.toUpperCase() === reg.rollNumber.toUpperCase()))
                  );
                  const isRegCertIssued = Boolean(regCert && regCert.status !== 'Revoked');

                  return (
                    <div
                      key={reg.registrationId}
                      className="p-3 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2.5"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                            {reg.studentName}
                          </span>
                          <span className="text-[11px] font-mono text-[var(--text-muted)]">
                            {reg.rollNumber}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                          <span className="text-[11px] text-[var(--text-secondary)]">
                            {reg.year}
                          </span>
                          {reg.teamName && <Badge variant="neutral">Team: {reg.teamName}</Badge>}
                        </div>
                        {reg.teamMembers && reg.teamMembers.length > 0 && (
                          <div className="mt-1.5 pl-2.5 border-l-2 border-[var(--border-subtle)] space-y-0.5">
                            {reg.teamMembers.map((m, idx) => (
                              <div
                                key={idx}
                                className="text-[11px] text-[var(--text-secondary)]"
                              >
                                {m.name} ({m.rollNumber}) · {m.year} Sec {m.section}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2 flex-wrap shrink-0">
                        {reg.status === 'Attended' && (
                          <Badge
                            variant={isRegCertIssued ? 'success' : 'neutral'}
                            icon={
                              isRegCertIssued ? (
                                <ShieldCheck className="w-3 h-3" />
                              ) : (
                                <Lock className="w-3 h-3" />
                              )
                            }
                          >
                            {isRegCertIssued ? 'Cert Issued' : 'Cert Pending'}
                          </Badge>
                        )}

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onAttendance(reg.registrationId, reg.status, 'Attended')}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors border ${
                              reg.status === 'Attended'
                                ? 'bg-[var(--success)] text-white border-transparent'
                                : 'bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--success)]'
                            }`}
                          >
                            Present
                          </button>
                          <button
                            type="button"
                            onClick={() => onAttendance(reg.registrationId, reg.status, 'Absent')}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors border ${
                              reg.status === 'Absent'
                                ? 'bg-[var(--danger)] text-white border-transparent'
                                : 'bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--danger)]'
                            }`}
                          >
                            Absent
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Admin Actions: Edit / Hold to Delete */}
        {canEditOrDelete && (
          <Card padding="sm" variant="subtle" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h4 className="text-xs font-semibold text-[var(--text-primary)]">Manage Event</h4>
              <p className="text-[11px] text-[var(--text-muted)]">
                Modify schedule & details or permanently remove this event.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0 flex-wrap">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                leftIcon={<Pencil className="w-3.5 h-3.5" />}
                onClick={() => onOpenEdit(selectedEvent)}
              >
                Edit Event
              </Button>
              <HoldButton
                size="sm"
                holdTime={2000}
                backgroundColor="var(--danger-soft)"
                fillColor="#e11d48"
                textColor="var(--danger)"
                fillTextColor="#ffffff"
                radius={10}
                doneLabel="Deleted"
                onHold={() => onDeleteEvent(selectedEvent)}
                className="text-xs font-semibold"
              >
                Hold to Delete
              </HoldButton>
            </div>
          </Card>
        )}
      </div>
    </Dialog>
  );
}
