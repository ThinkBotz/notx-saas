import React, { useState, useEffect, useRef } from 'react';
import { 
  X, Calendar, Clock, MapPin, Users, Check, Copy, 
  Sparkles, CheckCircle2, ShieldCheck, Download, Image as ImageIcon, Printer
} from 'lucide-react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { fireConfetti } from '../utils/confetti';
import { downloadElementAsPng, downloadElementAsPdf } from '../utils/exportElement';
import { notifyUser } from '../utils/notify';
import { generateTicketSignature } from '../utils/auth';
import { DepartmentEvent, EventRegistration, UserProfile, AppBranding, DEFAULT_BRANDING } from '../types';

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
  const [savingImage, setSavingImage] = useState(false);
  const [savingPdf, setSavingPdf] = useState(false);
  const passRef = useRef<HTMLDivElement>(null);

  const handleSaveImage = async () => {
    if (!passRef.current || savingImage) return;
    setSavingImage(true);
    try {
      const safeName = (event.title || 'event-pass').toLowerCase().replace(/[^a-z0-9]+/g, '-');
      await downloadElementAsPng(passRef.current, `${safeName}-pass-${ticketNumber}.png`);
    } catch (err) {
      console.error('Failed to export pass image:', err);
      void notifyUser({ title: 'Export Failed', message: 'Could not save pass image. Please try again.', tone: 'rose' });
    } finally {
      setSavingImage(false);
    }
  };

  const handleSavePdf = async () => {
    if (!passRef.current || savingPdf) return;
    setSavingPdf(true);
    try {
      const safeName = (event.title || 'event-pass').toLowerCase().replace(/[^a-z0-9]+/g, '-');
      await downloadElementAsPdf(passRef.current, `${safeName}-pass-${ticketNumber}.pdf`);
    } catch (err) {
      console.error('Failed to export pass PDF:', err);
      window.print();
    } finally {
      setSavingPdf(false);
    }
  };

  // Generate standardized ticket number
  const roll = (user?.rollNumber || registration?.rollNumber || 'STU').trim().toUpperCase();
  const eventCode = (event.title || 'EVT').replace(/[^a-zA-Z0-9]/g, '').substring(0, 3).toUpperCase();
  const regCode = (registration.registrationId || '0000').replace(/[^a-zA-Z0-9]/g, '').substring(0, 4).toUpperCase();
  const ticketNumber = `NOTX-${roll}-${eventCode}-${regCode}`;

  const [signedQrPayload, setSignedQrPayload] = useState<string>(
    () => registration.registrationId || roll || 'PASS'
  );

  useEffect(() => {
    let active = true;
    const regId = registration.registrationId || roll || 'PASS';
    const evtId = event.eventId || registration.eventId || '';
    const tid = (registration.tenantId || event.tenantId || user?.tenantId || '').trim().toLowerCase();

    if (!regId || !evtId || !tid) {
      setSignedQrPayload(regId);
      return;
    }

    generateTicketSignature(regId, evtId, roll, tid)
      .then((sig) => {
        if (active) {
          setSignedQrPayload(JSON.stringify({ regId, eventId: evtId, roll, tenantId: tid, sig }));
        }
      })
      .catch(() => {
        if (active) setSignedQrPayload(regId);
      });

    return () => {
      active = false;
    };
  }, [registration.registrationId, registration.eventId, registration.tenantId, event.eventId, event.tenantId, user?.tenantId, roll]);

  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&color=000000&bgcolor=ffffff&margin=1&data=${encodeURIComponent(signedQrPayload)}`;

  const handleCopyTicket = () => {
    navigator.clipboard.writeText(ticketNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Google Calendar URL generator
  const getGoogleCalendarUrl = () => {
    try {
      const title = encodeURIComponent(event.title);
      const details = encodeURIComponent(`${event.description || ''}\n\nVenue: ${event.venue}\nTicket ID: ${ticketNumber}`);
      const location = encodeURIComponent(event.venue || 'Campus');
      
      // Parse date and time into YYYYMMDDTHHMMSSZ format
      let startIso = '';
      let endIso = '';
      if (event.date) {
        const dClean = event.date.replace(/-/g, '');
        startIso = `${dClean}T043000Z`; // Default fallback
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
    const unsub = onSnapshot(doc(db, 'registrations', registration.registrationId), (snap) => {
      if (snap.exists()) {
        const fresh = { registrationId: snap.id, ...snap.data() } as EventRegistration;
        setLiveRegistration(prev => {
          if (prev.status !== 'Attended' && fresh.status === 'Attended') {
            try {
              fireConfetti(2200);
            } catch (_) {}
          }
          return fresh;
        });
      }
    }, (err) => {
      console.warn("Realtime ticket listener warning:", err);
    });
    return () => unsub();
  }, [registration?.registrationId]);

  const isCheckedIn = liveRegistration.status === 'Attended';
  const isAbsent = liveRegistration.status === 'Absent';

  return (
    <div 
      className="fixed inset-0 bg-black/80 print:bg-transparent z-[150] flex flex-col items-center justify-center p-4 print:p-0 overflow-y-auto animate-in fade-in duration-150"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Close button */}
      <button 
        type="button"
        onClick={onClose} 
        aria-label="Close Ticket"
        className="nb-btn-close print-hide print:hidden absolute top-4 right-4 z-20"
        title="Close"
      >
        <X className="w-4 h-4 stroke-[2.5]" />
      </button>

      <div className="relative w-full max-w-[360px] my-auto">
        {/* Pass Ticket Container (Hyperactive Cobalt + White Perforated Pass) */}
        <div 
          ref={passRef}
          className="print-pass-only w-full flex flex-col bg-white text-[#0B0B0D] rounded-[28px] overflow-hidden relative shadow-[0_24px_48px_-12px_rgba(0,0,0,0.45)]"
        >
          {/* Header Strip (Hyperactive Cobalt) */}
          <div 
            className="px-5 py-4 flex justify-between items-center bg-[#0047FF] text-white"
          >
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#DAFB71]" />
              <span className="font-display font-extrabold text-sm tracking-tight">
                {branding?.appName || 'NOTX'} Pass
              </span>
            </div>
            <span 
              className="text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-[#DAFB71] text-[#0B0B0D]"
            >
              ADMIT ONE
            </span>
          </div>

          {/* Status Banner */}
          <div className={`px-5 py-2.5 flex items-center justify-between text-[10px] font-mono font-bold uppercase ${
            isCheckedIn 
              ? 'bg-[#DAFB71] text-[#0B0B0D]'
              : isAbsent
              ? 'bg-[#EE3D5A] text-white'
              : 'bg-[#F5F6F8] text-[#0B0B0D]'
          }`}>
            <span className="flex items-center gap-1.5">
              {isCheckedIn ? (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 stroke-[2.5]" />
                  <span>CHECKED IN & ADMITTED</span>
                </>
              ) : isAbsent ? (
                <span>ABSENT FROM EVENT</span>
              ) : (
                <>
                  <ShieldCheck className="w-3.5 h-3.5 stroke-[2.5] text-[var(--nb-accent)]" />
                  <span>VALID PASS • READY FOR SCAN</span>
                </>
              )}
            </span>
            <span className="font-mono text-[10px] bg-black/10 px-1.5 py-0.5 rounded">#{regCode}</span>
          </div>
          
          {/* Event Content & Poster */}
          <div className="p-4 space-y-3">
            <div className="flex gap-3">
              <div 
                className="w-[74px] h-[96px] flex-shrink-0 bg-[var(--nb-surface-accent)] rounded overflow-hidden relative"
                style={{ border: '2px solid var(--nb-ink)' }}
              >
                <img 
                  src={event.posterImage || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=400&q=80'} 
                  alt={event.title} 
                  className="w-full h-full object-cover" 
                />
              </div>
              <div className="flex-1 flex flex-col justify-between min-w-0">
                <div>
                  <span className="nb-tag text-[8.5px] font-mono uppercase inline-block mb-1">
                    {event.category}
                  </span>
                  <h2 className="nb-headline text-base text-[var(--nb-content)] leading-snug line-clamp-2">
                    {event.title}
                  </h2>
                </div>
                
                <div className="space-y-1 text-xs pt-1 border-t border-[var(--nb-ink)]/15">
                  <div className="flex items-center gap-1.5 text-[10.5px]">
                    <Calendar className="w-3 h-3 text-[var(--nb-accent)] shrink-0" />
                    <span className="font-mono font-bold text-[var(--nb-content)]">{event.date}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[10.5px]">
                    <Clock className="w-3 h-3 text-[var(--nb-accent)] shrink-0" />
                    <span className="font-mono font-medium text-[var(--nb-content)] truncate">
                      {event.startTime}{event.endTime && event.endTime !== 'N/A' ? ` – ${event.endTime}` : ''}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-[10.5px]">
                    <MapPin className="w-3 h-3 text-[var(--nb-accent)] shrink-0" />
                    <span className="font-medium text-[var(--nb-secondary)] truncate max-w-[130px]">
                      {event.venue}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Attendee Info Card */}
            <div 
              className="p-2.5 bg-[var(--nb-surface-accent)] rounded text-xs flex justify-between items-center"
              style={{ border: '1.5px solid var(--nb-ink)' }}
            >
              <div className="min-w-0">
                <span className="nb-label text-[8.5px] text-[var(--nb-secondary)] block">ATTENDEE</span>
                <span className="font-bold text-[var(--nb-content)] text-xs truncate block">{user.name}</span>
                <span className="font-mono text-[9.5px] text-[var(--nb-secondary)]">{roll} • {user.year || '3rd Year'}</span>
              </div>
              {liveRegistration.isTeam && (
                <div className="text-right flex-shrink-0 pl-2 border-l border-[var(--nb-ink)]/20">
                  <span className="nb-label text-[8.5px] text-[var(--nb-secondary)] block">TEAM</span>
                  <span className="font-bold text-[10.5px] text-[var(--nb-content)] truncate max-w-[100px] block">
                    {liveRegistration.teamName || 'Solo'}
                  </span>
                  <span className="text-[9px] font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                    {(liveRegistration.teamMembers?.length || 0) + 1} Members
                  </span>
                </div>
              )}
            </div>
          </div>
          
          {/* Perforated Ticket Divider with Notches */}
          <div className="relative py-2.5 bg-white border-y border-dashed border-neutral-300 flex items-center justify-between px-6">
            {/* Left circular cutout notch */}
            <div 
              className="print-hide absolute -left-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-black/80" 
            />
            {/* Right circular cutout notch */}
            <div 
              className="print-hide absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-black/80" 
            />

            <span className="font-mono text-[9px] font-black text-neutral-500 uppercase tracking-wider">
              OFFICIAL ENTRY CODE
            </span>
            <button
              onClick={handleCopyTicket}
              className="flex items-center gap-1 font-mono text-[9px] font-black text-[#0047FF] hover:underline cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3 h-3 text-emerald-500" />
                  <span className="text-emerald-500">COPIED</span>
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
          <div className="p-4 flex items-center gap-4 bg-white">
            <div 
              className="w-28 h-28 bg-white p-1.5 rounded-2xl shrink-0 flex items-center justify-center relative overflow-hidden border-2 border-[#0B0B0D]"
            >
              <img 
                src={qrUrl} 
                alt="Entry QR Pass" 
                crossOrigin="anonymous"
                className="w-full h-full object-contain select-none pointer-events-none" 
                referrerPolicy="no-referrer"
              />
              {isCheckedIn && (
                <div 
                  className="absolute inset-0 bg-emerald-400 flex flex-col items-center justify-center p-1 text-center select-none rotate-[-8deg] border-2 border-[#0B0B0D]"
                >
                  <CheckCircle2 className="w-7 h-7 text-black stroke-[3]" />
                  <span className="font-display font-black text-[11px] text-black tracking-wider leading-none mt-0.5">ADMITTED</span>
                  <span className="font-mono text-[7px] font-black text-black">ENTRY CONFIRMED</span>
                </div>
              )}
            </div>
            
            <div className="flex-1 min-w-0 space-y-1.5">
              <div>
                <span className="font-mono text-[8.5px] font-bold text-neutral-500 uppercase block">
                  FAST SCAN ENTRANCE
                </span>
                <span className="text-xs font-extrabold text-[#0B0B0D] block truncate">
                  Show at Venue Gate
                </span>
              </div>
              <p className="text-[10px] text-neutral-600 leading-tight font-sans">
                Scan with coordinator camera for instant attendance check-in.
              </p>
              
              {/* Decorative mini barcode */}
              <div className="pt-1 opacity-75">
                <div className="flex items-center gap-[1.5px] h-3.5">
                  {[2, 4, 1, 3, 2, 5, 1, 4, 2, 3, 1, 4, 2, 3, 5, 2, 1, 3].map((w, idx) => (
                    <div key={idx} className="h-full bg-[#0B0B0D]" style={{ width: `${w}px` }} />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Export-Included Obsidian Bottom Cap */}
          <div className="bg-[#0B0B0D] text-white px-5 py-2.5 flex items-center justify-between text-[9px] font-mono">
            <span className="flex items-center gap-1.5 font-bold tracking-wider uppercase text-[#DAFB71]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#DAFB71]" />
              {branding?.appName || 'NOTX'} VERIFIED PASS
            </span>
            <span className="text-white/70 font-bold">#{regCode}</span>
          </div>
          
          {/* Footer Action Strip (Excluded from PNG/PDF Export) */}
          <div 
            className="print-hide print:hidden bg-[#141418] text-white px-3 py-3 flex flex-wrap justify-between items-center gap-2 border-t border-white/10"
          >
            <a
              href={getGoogleCalendarUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[40px] px-3 py-1.5 rounded-full bg-[#DAFB71] text-[#0B0B0D] font-mono text-[10px] font-black uppercase flex items-center gap-1.5 border border-[#0B0B0D] hover:brightness-95 transition-all cursor-pointer"
            >
              <Calendar className="w-3.5 h-3.5" />
              Cal
            </a>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleSaveImage}
                disabled={savingImage}
                className="min-h-[40px] px-3 py-1.5 rounded-full bg-white/15 text-white hover:bg-white/25 font-mono text-[10px] font-bold uppercase flex items-center gap-1.5 border border-white/20 transition-colors cursor-pointer disabled:opacity-60"
              >
                <ImageIcon className="w-3.5 h-3.5 text-[#DAFB71]" />
                {savingImage ? 'Saving...' : 'Image'}
              </button>

              <button
                type="button"
                onClick={handleSavePdf}
                disabled={savingPdf}
                className="min-h-[40px] px-3 py-1.5 rounded-full bg-white/10 text-white hover:bg-white/20 font-mono text-[10px] font-bold uppercase flex items-center gap-1.5 border border-white/20 transition-colors cursor-pointer disabled:opacity-60"
              >
                <Printer className="w-3.5 h-3.5" />
                {savingPdf ? 'Saving...' : 'PDF'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
