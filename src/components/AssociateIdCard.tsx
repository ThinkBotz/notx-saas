import React, { useState } from 'react';
import { Linkedin, Copy, Check, Edit3, Trash2, ShieldCheck } from 'lucide-react';
import { UserProfile, AssociateMember } from '../types';
import { Card, Badge, Button } from './ui';
import { getRoleBadgeVariant } from '../utils/uiHelpers';

interface AssociateIdCardProps {
  member: AssociateMember | UserProfile;
  tenantId?: string;
  tenantName?: string;
  departmentName?: string;
  collegeCode?: string;
  yearBatch?: string;
  canEdit?: boolean;
  onEdit?: () => void;
  onDelete?: () => void;
}

export default function AssociateIdCard({
  member,
  tenantId,
  tenantName = 'Organization',
  departmentName = 'Department',
  collegeCode = 'CAMPUS',
  canEdit = false,
  onEdit,
  onDelete,
}: AssociateIdCardProps) {
  const [copied, setCopied] = useState(false);

  const cleanName = member.name
    ? member.name.replace(/\s*\([A-Za-z0-9]+\)\s*$/, '').trim()
    : member.rollNumber || 'Associate';

  const memberKey =
    member.rollNumber || (member as any).id || (member as any).uid || 'assoc';
  const fallbackAvatar = `https://api.dicebear.com/9.x/notionists/svg?seed=${memberKey}`;
  const avatarUrl = member.profile_pic || fallbackAvatar;

  const departmentLabel = member.department || member.branch || departmentName;

  const isExecutive =
    member.role === 'president' ||
    Boolean(
      member.position &&
        (member.position.toLowerCase().includes('president') ||
          member.position.toLowerCase().includes('secretary') ||
          member.position.toLowerCase().includes('treasurer'))
    );

  const statusText = isExecutive ? 'Core Executive' : 'Associate Lead';

  const formatYearSec = () => {
    const parts: string[] = [];
    parts.push(member.year ? member.year : departmentLabel);
    if (member.section) {
      parts.push(`Sec ${member.section.toUpperCase()}`);
    }
    return parts.join(' · ');
  };

  const cleanResponsibilities = member.responsibilities
    ? member.responsibilities.replace(/\s+\./g, '.').trim()
    : member.skills
    ? `Focus & Skills: ${member.skills}`
    : 'Active association lead driving student community initiatives, workshops, and technical programs.';

  const memberIdFallback = (member as any).id || (member as any).uid || 'ASSOC';
  const roll = member.rollNumber
    ? member.rollNumber.toUpperCase().trim()
    : memberIdFallback.substring(0, 8).toUpperCase();

  const handleCopyLink = () => {
    const prefix = tenantId ? `/${tenantId}` : '';
    const url = `${window.location.origin}${prefix}/associates#${roll.toLowerCase()}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <Card
      id={roll.toLowerCase()}
      padding="none"
      className="flex flex-col justify-between overflow-hidden h-full hover:border-[var(--accent)] transition-colors"
    >
      {/* Top Credential Strip */}
      <div className="px-4 py-3 bg-[var(--surface-subtle)] border-b border-[var(--border-subtle)] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-2.5 h-2.5 rounded-full bg-[var(--accent)] shrink-0" />
          <span className="font-display font-bold text-xs sm:text-sm text-[var(--text-primary)] truncate">
            {tenantName}
          </span>
        </div>
        <Badge variant="neutral">{collegeCode}</Badge>
      </div>

      {/* Main Content */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between space-y-4">
        <div className="flex items-start gap-3.5">
          {/* Portrait */}
          <div className="w-20 h-24 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] shrink-0 overflow-hidden relative">
            <img
              src={avatarUrl}
              alt={cleanName}
              className="w-full h-full object-cover"
              onError={(e) => {
                (e.target as HTMLImageElement).src = fallbackAvatar;
              }}
            />
            <div className="absolute bottom-1 inset-x-1 rounded-md bg-black/75 text-white text-[9px] font-mono text-center py-0.5 flex items-center justify-center gap-0.5">
              <ShieldCheck className="w-2.5 h-2.5 text-emerald-400" />
              <span>Verified</span>
            </div>
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0 space-y-2">
            <div>
              <h3 className="font-display font-bold text-base text-[var(--text-primary)] truncate">
                {cleanName}
              </h3>
              <div className="mt-1">
                <Badge variant={getRoleBadgeVariant(member.role)}>
                  {member.position || member.role || 'Associate'}
                </Badge>
              </div>
            </div>

            <div className="space-y-1 text-xs font-mono">
              <div className="flex items-center gap-1.5 truncate">
                <span className="text-[var(--text-muted)]">ID:</span>
                <span className="font-semibold text-[var(--text-primary)]">
                  {member.rollNumber || 'N/A'}
                </span>
              </div>
              <div className="flex items-center gap-1.5 truncate">
                <span className="text-[var(--text-muted)]">Batch:</span>
                <span className="text-[var(--text-secondary)] truncate">{formatYearSec()}</span>
              </div>
              <div className="flex items-center gap-1.5 truncate">
                <span className="text-[var(--text-muted)]">Tier:</span>
                <span className="text-[var(--accent)] font-semibold">{statusText}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Responsibilities */}
        <div className="pt-3 border-t border-dashed border-[var(--border-subtle)] space-y-1">
          <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
            Responsibilities
          </div>
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed line-clamp-3">
            {cleanResponsibilities}
          </p>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="px-4 py-3 bg-[var(--surface-subtle)] border-t border-[var(--border-subtle)] flex items-center justify-end gap-1.5 flex-wrap">
        {canEdit && onEdit && (
          <Button
            type="button"
            size="sm"
            variant="secondary"
            leftIcon={<Edit3 className="w-3.5 h-3.5" />}
            onClick={onEdit}
          >
            Edit
          </Button>
        )}
        {canEdit && onDelete && (
          <Button
            type="button"
            size="sm"
            variant="destructive"
            onClick={onDelete}
            title={`Remove ${cleanName}'s ID badge`}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </Button>
        )}
        {member.linkedin && (
          <a
            href={member.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0A66C2] hover:opacity-90 text-white text-xs font-medium transition-opacity"
            title="LinkedIn Profile"
          >
            <Linkedin className="w-3.5 h-3.5" />
            <span>LinkedIn</span>
          </a>
        )}
        <Button
          type="button"
          size="sm"
          variant="outline"
          leftIcon={
            copied ? (
              <Check className="w-3.5 h-3.5 text-[var(--success)]" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )
          }
          onClick={handleCopyLink}
        >
          {copied ? 'Copied' : 'Share'}
        </Button>
      </div>
    </Card>
  );
}
