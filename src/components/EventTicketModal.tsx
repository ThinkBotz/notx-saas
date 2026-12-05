import React, { useState, useEffect } from 'react';
import {
  X,
  Calendar,
  Clock,
  MapPin,
  Check,
  Copy,
  Sparkles,
  CheckCircle2,
  ShieldCheck,
  Download,
} from 'lucide-react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { fireConfetti } from '../utils/confetti';
import { DepartmentEvent, EventRegistration, UserProfile, AppBranding, DEFAULT_BRANDING } from '../types';
import { Badge } from './ui/Badge';

interface EventTicketModalProps {
  event: DepartmentEvent;
  registration: EventRegistration;
  user: UserProfile;
  onClose: () => void;
  branding?: AppBranding;
}

export default function EventTicketModal({
  event,
  registration,
  user,
  onClose,
  branding = DEFAULT_BRANDING,
}: EventTicketModalProps) {
  const [copied, setCopied] = useState(false);

  const roll = user?.rollNumber || registration?.rollNumber || 'STU';
  const eventCode = (event.title || 'EVT').replace(/[^a-zA-Z0-9]/g, '').substring(0, 3).toUpperCase();
  const regCode = (registration.registrationId || '0000').replace(/[^a-zA-Z0-9]/g, '').substring(0, 4).toUpperCase();
  const ticketNumber = `NOTX-${roll}-${eventCode}-${regCode}`;

  const qrPayload = registration.registrationId || (roll ? roll.toUpperCase() : 'PASS');
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&color=000000&bgcolor=ffffff&margin=1&data=${encodeURIComponent(qrPayload)}`;

  const handleCopyTicket = () => {
    navigator.clipboard.writeText(ticketNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getGoogleCalendarUrl = () => {
    try {
      const title = encodeURIComponent(event.title);
      const details = encodeURIComponent(`${event.description || ''}\n\nVenue: ${event.venue}\nTicket ID: ${ticketNumber}`);
      const location = encodeURIComponent(event.venue || 'Campus');

      let startIso = '';
      let endIso = '';
      if (event.date) {
        const dClean = event.date.replace(/-/g, '');
        startIso = `${dClean}T043000Z`;
        endIso = `${dClean}T073000Z`;
      }
      return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${startIso}/${endIso}&details=${details}&location=${location}`;
    } catch {
      return '#';
    }
  };

  const [liveRegistration, setLiveRegistration] = useState<EventRegistration>(registration);

  useEffect(() => {
    setLiveRegistration(registration);
  }, [registration]);

  useEffect(() => {
    if (!registration?.registrationId) return;
    const unsub = onSnapshot(
      doc(db, 'registrations', registration.registrationId),
      (snap) => {
        if (snap.exists()) {
          const fresh = { registrationId: snap.id, ...snap.data() } as EventRegistration;
          setLiveRegistration((prev) => {
            if (prev.status !== 'Attended' && fresh.status === 'Attended') {
              try {
                fireConfetti(2200);
              } catch (_) {}
            }
            return fresh;
          });
        }
      },
      (err) => {
        console.warn('Realtime ticket listener warning:', err);
      }
    );
    return () => unsub();
  }, [registration?.registrationId]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const isCheckedIn = liveRegistration.status === 'Attended';
  const isAbsent = liveRegistration.status === 'Absent';

  return (
    <div
      className="fixed inset-0 bg-[var(--bg-scrim)] backdrop-blur-xs z-[var(--z-toast)] flex flex-col items-center justify-center p-4 overflow-y-auto animate-fadeIn print:bg-white print:p-0"
      role="dialog"
      aria-modal="true"
      aria-label="Event Entry Pass"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-[360px] my-auto">
        <div className="w-full flex flex-col bg-[var(--bg-surface)] border border-[var(--border-default)] rounded-3xl shadow-[var(--shadow-lg)] overflow-hidden relative print:shadow-none">
          {/* Header Strip */}
          <div
            className="px-4 py-3.5 flex justify-between items-center border-b border-[var(--border-subtle)]"
            style={{ background: 'var(--tenant-hero-surface)', color: 'var(--tenant-hero-ink)' }}
          >
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-[var(--tenant-accent)] text-[var(--tenant-accent-fg)] flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <span className="block text-xs font-bold truncate">
                  {branding?.appName || 'NOTX'} Official Pass
                </span>
                <span className="block text-[10px] font-mono text-[var(--text-secondary)]">
                  Admit One • #{regCode}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Ticket"
              className="w-8 h-8 rounded-full bg-[var(--bg-surface)]/80 border border-[var(--border-default)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-subtle)] flex items-center justify-center cursor-pointer transition-colors shrink-0 print:hidden"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Live Status Banner */}
          <div
            className={[
              'px-4 py-2 flex items-center justify-between text-xs font-semibold border-b border-[var(--border-subtle)]',
              isCheckedIn
                ? 'bg-[var(--status-success-bg)] text-[var(--status-success)]'
                : isAbsent
                ? 'bg-[var(--status-danger-bg)] text-[var(--status-danger)]'
                : 'bg-[var(--bg-surface-subtle)] text-[var(--text-primary)]',
            ].join(' ')}
          >
            <span className="flex items-center gap-1.5">
              {isCheckedIn ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Checked In & Admitted</span>
                </>
              ) : isAbsent ? (
                <span>Marked Absent</span>
              ) : (
                <>
                  <ShieldCheck className="w-3.5 h-3.5 text-[var(--tenant-accent)]" />
                  <span>Valid Pass • Ready for Scan</span>
                </>
              )}
            </span>
            <Badge variant={isCheckedIn ? 'success' : isAbsent ? 'danger' : 'accent'}>
              {liveRegistration.status}
            </Badge>
          </div>

          {/* Event Content & Poster */}
          <div className="p-4 space-y-3.5">
            <div className="flex gap-3">
              <div className="w-[74px] h-[96px] shrink-0 bg-[var(--bg-surface-subtle)] rounded-2xl overflow-hidden border border-[var(--border-subtle)]">
                <img
                  src={
                    event.posterImage ||
                    'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=400&q=80'
                  }
                  alt={event.title}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex-1 flex flex-col justify-between min-w-0">
                <div>
                  <Badge variant="neutral" className="mb-1">
                    {event.category}
                  </Badge>
                  <h2 className="text-sm font-bold text-[var(--text-primary)] leading-snug line-clamp-2">
                    {event.title}
                  </h2>
                </div>

                <div className="space-y-1 text-xs pt-1.5 border-t border-[var(--border-subtle)]">
                  <div className="flex items-center gap-1.5 text-[11px]">
                    <Calendar className="w-3 h-3 text-[var(--tenant-accent)] shrink-0" />
                    <span className="font-mono font-medium text-[var(--text-primary)]">{event.date}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px]">
                    <Clock className="w-3 h-3 text-[var(--tenant-accent)] shrink-0" />
                    <span className="font-mono text-[var(--text-secondary)] truncate">
                      {event.startTime}
                      {event.endTime && event.endTime !== 'N/A' ? ` – ${event.endTime}` : ''}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[11px]">
                    <MapPin className="w-3 h-3 text-[var(--tenant-accent)] shrink-0" />
                    <span className="text-[var(--text-secondary)] truncate">{event.venue}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Attendee Info */}
            <div className="p-3 bg-[var(--bg-surface-subtle)] rounded-2xl border border-[var(--border-subtle)] text-xs flex justify-between items-center gap-2">
              <div className="min-w-0">
                <span className="text-[11px] text-[var(--text-secondary)] block">Attendee</span>
                <span className="font-semibold text-[var(--text-primary)] truncate block">
                  {user.name}
                </span>
                <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                  {roll} • {user.year || 'Student'}
                </span>
              </div>
              {liveRegistration.isTeam && (
                <div className="text-right shrink-0 pl-3 border-l border-[var(--border-default)]">
                  <span className="text-[11px] text-[var(--text-secondary)] block">Team</span>
                  <span className="font-semibold text-xs text-[var(--text-primary)] truncate max-w-[100px] block">
                    {liveRegistration.teamName || 'Solo'}
                  </span>
                  <span className="text-[11px] font-mono text-[var(--status-success)] font-semibold">
                    {(liveRegistration.teamMembers?.length || 0) + 1} Members
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Perforated Ticket Divider */}
          <div className="relative py-2.5 border-y border-dashed border-[var(--border-strong)] flex items-center justify-between px-5 bg-[var(--bg-surface-subtle)]/50">
            <span className="text-[11px] font-medium text-[var(--text-secondary)]">Entry Code</span>
            <button
              type="button"
              onClick={handleCopyTicket}
              className="flex items-center gap-1 font-mono text-[11px] font-semibold text-[var(--tenant-accent)] hover:underline cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3 h-3 text-[var(--status-success)]" />
                  <span className="text-[var(--status-success)]">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  <span>{ticketNumber}</span>
                </>
              )}
            </button>
          </div>

          {/* QR Code Section */}
          <div className="p-4 flex items-center gap-4 bg-[var(--bg-surface)]">
            <div className="w-28 h-28 bg-white p-2 rounded-2xl border border-[var(--border-default)] shadow-[var(--shadow-xs)] shrink-0 flex items-center justify-center relative overflow-hidden">
              <img
                src={qrUrl}
                alt="Entry QR Pass"
                className="w-full h-full object-contain select-none pointer-events-none"
                referrerPolicy="no-referrer"
              />
              {isCheckedIn && (
                <div className="absolute inset-0 bg-emerald-500/95 text-white flex flex-col items-center justify-center p-1 text-center select-none">
                  <CheckCircle2 className="w-7 h-7" />
                  <span className="font-bold text-[11px] tracking-wide mt-1">ADMITTED</span>
                  <span className="font-mono text-[9px] opacity-90">ENTRY CONFIRMED</span>
                </div>
              )}
            </div>

            <div className="flex-1 min-w-0 space-y-1.5">
              <div>
                <span className="text-[11px] font-semibold text-[var(--tenant-accent)] block">
                  Fast Scan Gate Pass
                </span>
                <span className="text-xs font-bold text-[var(--text-primary)] block truncate">
                  Show at Venue Entrance
                </span>
              </div>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                Present this QR code to the event coordinator for instant check-in.
              </p>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="bg-[var(--bg-surface-subtle)] px-4 py-3 flex justify-between items-center border-t border-[var(--border-subtle)] print:hidden">
            <a
              href={getGoogleCalendarUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-semibold text-[var(--text-primary)] hover:text-[var(--tenant-accent)] flex items-center gap-1.5 transition-colors"
            >
              <Calendar className="w-3.5 h-3.5 text-[var(--tenant-accent)]" />
              Add to Calendar
            </a>

            <button
              type="button"
              onClick={() => window.print()}
              className="text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Print / Save
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
