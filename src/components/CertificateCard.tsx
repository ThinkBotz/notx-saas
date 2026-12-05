import React, { useState } from 'react';
import {
  Award,
  ShieldCheck,
  CheckCircle2,
  Star,
  Sparkles,
  Copy,
  Check,
  Users,
} from 'lucide-react';
import { CertificateTemplate, DepartmentEvent } from '../types';

interface CertificateCardProps {
  template: CertificateTemplate;
  studentName: string;
  rollNumber: string;
  event: Partial<DepartmentEvent>;
  id?: string;
  className?: string;
  certificateId?: string;
  issueDate?: string;
  onViewPeers?: () => void;
  peersCount?: number;
}

export function formatCertificateBody(
  bodyTemplate: string,
  data: {
    studentName: string;
    rollNumber: string;
    eventTitle: string;
    eventDate: string;
    eventVenue: string;
  }
): string {
  let text =
    bodyTemplate ||
    'has successfully registered and participated in {eventTitle} held on {eventDate} at {eventVenue}.';
  text = text.replace(/\{name\}/gi, data.studentName);
  text = text.replace(/\{rollNumber\}/gi, data.rollNumber);
  text = text.replace(/\{eventTitle\}/gi, data.eventTitle);
  text = text.replace(/\{eventDate\}/gi, data.eventDate);
  text = text.replace(/\{eventVenue\}/gi, data.eventVenue);
  return text;
}

export const CertificateCard: React.FC<CertificateCardProps> = ({
  template,
  studentName,
  rollNumber,
  event,
  id = 'digital-certificate-card',
  className = '',
  certificateId,
  issueDate,
  onViewPeers,
  peersCount,
}) => {
  const [copied, setCopied] = useState(false);
  const theme = template.theme || 'indigo';

  const handleCopyId = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!certificateId) return;
    navigator.clipboard.writeText(certificateId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const themeConfig = {
    indigo: {
      border: 'border-indigo-500/40',
      badgeBg: 'bg-indigo-600 text-white',
      accentText: 'text-indigo-600 dark:text-indigo-400',
      highlightBadge:
        'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/30',
    },
    gold: {
      border: 'border-amber-500/50',
      badgeBg: 'bg-amber-500 text-neutral-950',
      accentText: 'text-amber-600 dark:text-amber-400',
      highlightBadge:
        'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30',
    },
    emerald: {
      border: 'border-emerald-500/40',
      badgeBg: 'bg-emerald-600 text-white',
      accentText: 'text-emerald-600 dark:text-emerald-400',
      highlightBadge:
        'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
    },
    crimson: {
      border: 'border-rose-500/40',
      badgeBg: 'bg-rose-600 text-white',
      accentText: 'text-rose-600 dark:text-rose-400',
      highlightBadge:
        'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/30',
    },
    slate: {
      border: 'border-slate-500/40',
      badgeBg: 'bg-slate-800 text-white',
      accentText: 'text-slate-700 dark:text-slate-300',
      highlightBadge:
        'bg-slate-500/10 text-slate-700 dark:text-slate-300 border-slate-500/30',
    },
  }[theme];

  const bodyContent = formatCertificateBody(template.bodyText, {
    studentName: studentName || 'STUDENT NAME',
    rollNumber: rollNumber || 'ROLL NUMBER',
    eventTitle: event.title || 'Department Event',
    eventDate: event.date || 'Event Date',
    eventVenue: event.venue || 'Campus Auditorium',
  });

  return (
    <div
      id={id}
      className={`relative rounded-2xl p-6 sm:p-8 bg-[var(--surface)] text-[var(--text-primary)] border-2 ${themeConfig.border} shadow-md flex flex-col justify-between text-center overflow-hidden min-h-[380px] select-none ${className}`}
    >
      {template.accentBorder && (
        <div
          className={`absolute inset-3 rounded-xl border border-dashed pointer-events-none ${themeConfig.border}`}
        />
      )}

      {/* Header Seal & Issuing Org */}
      <div className="relative z-10 flex flex-col items-center">
        <div
          className={`w-12 h-12 rounded-2xl ${themeConfig.badgeBg} flex items-center justify-center mb-3 shadow-sm`}
        >
          {template.badgeStyle === 'shield' ? (
            <ShieldCheck className="w-6 h-6" />
          ) : template.badgeStyle === 'star' ? (
            <Star className="w-6 h-6" />
          ) : template.badgeStyle === 'ribbon' ? (
            <Sparkles className="w-6 h-6" />
          ) : (
            <Award className="w-6 h-6" />
          )}
        </div>

        <span
          className={`font-display font-bold text-xs sm:text-sm tracking-widest uppercase ${themeConfig.accentText}`}
        >
          {template.orgName || 'NOTX ASSOCIATION'}
        </span>
        <span className="text-[11px] font-medium text-[var(--text-secondary)] mt-0.5 max-w-sm mx-auto">
          {template.departmentName || 'Academic Department'}
        </span>
        {template.institutionName && (
          <span className="text-[10px] font-mono text-[var(--text-muted)] mt-0.5">
            {template.institutionName}
          </span>
        )}

        <div className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-[11px] font-mono font-semibold uppercase tracking-wider bg-[var(--surface-subtle)] border border-[var(--border-subtle)] text-[var(--text-primary)]">
          <Award className={`w-3.5 h-3.5 ${themeConfig.accentText}`} />
          <span>{template.certificateTitle || 'Certificate of Participation'}</span>
        </div>
      </div>

      {/* Recipient Body */}
      <div className="relative z-10 my-5 space-y-2.5">
        <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)] block">
          {template.certifyStatement || 'This is to certify that'}
        </span>

        <h2 className="text-xl sm:text-2xl font-display font-bold text-[var(--text-primary)] tracking-tight uppercase">
          {studentName.toUpperCase() || 'RECIPIENT NAME'}
        </h2>

        <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg border text-[11px] font-mono font-semibold ${themeConfig.highlightBadge}`}
          >
            <span>ROLL:</span>
            <span>{rollNumber || 'N/A'}</span>
          </span>

          {certificateId && (
            <button
              type="button"
              onClick={handleCopyId}
              title="Click to copy Certificate ID"
              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg text-[11px] font-mono font-medium bg-[var(--surface-subtle)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer transition-colors"
            >
              <ShieldCheck className={`w-3 h-3 ${themeConfig.accentText}`} />
              <span>ID: {certificateId}</span>
              {copied ? (
                <Check className="w-3 h-3 text-[var(--success)]" />
              ) : (
                <Copy className="w-3 h-3" />
              )}
            </button>
          )}
        </div>

        <p className="text-xs sm:text-sm text-[var(--text-secondary)] max-w-md mx-auto leading-relaxed pt-1 px-2">
          {bodyContent}
        </p>
      </div>

      {/* Signatories & Footer */}
      <div className="relative z-10 pt-4 border-t border-[var(--border-subtle)] space-y-3">
        <div className="grid grid-cols-2 gap-4 items-end">
          <div className="text-left space-y-0.5">
            <div className="w-24 mb-1.5 border-b border-[var(--border-strong)]" />
            <div className="text-[11px] font-semibold text-[var(--text-primary)] font-mono uppercase">
              {template.signatory1Name || 'Head of Department'}
            </div>
            <div className="text-[10px] text-[var(--text-muted)]">
              {template.signatory1Title || 'Head of Department'}
            </div>
            {template.signatory1Dept && (
              <div className="text-[9.5px] text-[var(--text-muted)]">
                {template.signatory1Dept}
              </div>
            )}
          </div>

          <div className="text-right space-y-0.5">
            <div className="w-24 mb-1.5 ml-auto border-b border-[var(--border-strong)]" />
            <div
              className={`text-[11px] font-semibold ${themeConfig.accentText} font-mono uppercase`}
            >
              {template.signatory2Name || 'NOTX Connect'}
            </div>
            <div className="text-[10px] text-[var(--text-muted)]">
              {template.signatory2Title || 'Faculty Lead'}
            </div>
            {template.signatory2Dept && (
              <div className="text-[9.5px] text-[var(--text-muted)]">
                {template.signatory2Dept}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center justify-between gap-2 text-[10px] font-mono text-[var(--text-muted)] pt-2.5 border-t border-[var(--border-subtle)]/70">
          <div className="flex items-center gap-1.5 flex-wrap justify-center">
            {template.showVerificationBadge && (
              <>
                <CheckCircle2 className={`w-3.5 h-3.5 ${themeConfig.accentText}`} />
                <span className="font-medium text-[var(--text-secondary)]">
                  {template.footerNote || 'Verified Academic Credential · NotX Connect'}
                </span>
              </>
            )}
            {issueDate && <span>· Issued: {issueDate}</span>}
          </div>

          {onViewPeers && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onViewPeers();
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border-subtle)] hover:border-[var(--accent)] text-[10px] font-medium text-[var(--text-primary)] cursor-pointer transition-colors"
            >
              <Users className="w-3 h-3 text-[var(--accent)]" />
              <span>See Recipients</span>
              {peersCount !== undefined && peersCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-[var(--accent-soft)] text-[var(--accent)] font-bold">
                  {peersCount}
                </span>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default CertificateCard;
