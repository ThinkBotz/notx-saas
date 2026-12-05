import React, { useState, useEffect, useRef } from 'react';
import {
  Trophy,
  Sparkles,
  Calendar,
  CheckCircle2,
  Copy,
  Check,
  Edit3,
  Trash2,
  Award,
} from 'lucide-react';
import { EventWinner, Tenant } from '../types';
import HoldButton from './HoldButton';
import { Dialog } from './ui/Dialog';
import { Button } from './ui/Button';
import { Badge } from './ui/Badge';

interface WinnerDetailsModalProps {
  winner: EventWinner | null;
  isOpen: boolean;
  onClose: () => void;
  canManageWinners?: boolean;
  onEdit?: (winner: EventWinner) => void;
  onDelete?: (winner: EventWinner) => void;
  activeTenant?: Tenant | null;
}

export default function WinnerDetailsModal({
  winner,
  isOpen,
  onClose,
  canManageWinners = false,
  onEdit,
  onDelete,
  activeTenant,
}: WinnerDetailsModalProps) {
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const deleteTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
      if (deleteTimerRef.current) clearTimeout(deleteTimerRef.current);
    };
  }, []);

  if (!isOpen || !winner) return null;

  const isFirst = winner.position.includes('1st');
  const isSecond = winner.position.includes('2nd');
  const isThird = winner.position.includes('3rd');
  const rankVariant = isFirst ? 'warning' : isSecond ? 'neutral' : isThird ? 'accent' : 'info';

  const handleCopyCitation = () => {
    const code = (activeTenant?.shortCode || 'ORG').replace(/[^a-zA-Z0-9]/g, '');
    const deptTag = activeTenant?.name ? `#${activeTenant.name.replace(/[^a-zA-Z0-9]/g, '')}` : `#${code}`;
    const text = `Wall of Champions: Congratulations to ${winner.studentName} (${winner.rollNumber || code}) for securing ${winner.position} [${winner.prizeTitle || 'Champion'}] in "${winner.eventTitle}"! ${winner.awardDetails ? `Award: ${winner.awardDetails}.` : ''} ${deptTag} #NOTXConnect`;
    navigator.clipboard.writeText(text);
    setCopied(true);
    if (copyTimerRef.current) clearTimeout(copyTimerRef.current);
    copyTimerRef.current = setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={
        <span className="flex items-center gap-2 flex-wrap">
          <Badge variant={rankVariant} icon={<Trophy className="w-3 h-3" />}>
            {winner.position}
          </Badge>
          <span>Champion Spotlight</span>
        </span>
      }
      size="sm"
      footer={
        <div className="w-full flex flex-wrap items-center justify-between gap-2">
          {canManageWinners ? (
            <div className="flex flex-wrap items-center gap-2">
              {onEdit && (
                <Button
                  size="sm"
                  variant="secondary"
                  leftIcon={<Edit3 className="w-3.5 h-3.5" />}
                  onClick={() => {
                    onClose();
                    onEdit(winner);
                  }}
                >
                  Edit
                </Button>
              )}
              {onDelete && (
                <HoldButton
                  size="sm"
                  holdTime={1600}
                  radius={10}
                  backgroundColor="var(--status-danger-bg)"
                  fillColor="var(--status-danger)"
                  textColor="var(--status-danger)"
                  fillTextColor="#ffffff"
                  doneLabel="Deleted"
                  icon={<Trash2 className="w-3.5 h-3.5" />}
                  onHold={() => {
                    deleteTimerRef.current = setTimeout(() => {
                      onClose();
                      onDelete(winner);
                    }, 350);
                  }}
                  className="text-xs font-semibold"
                >
                  Hold to Delete
                </HoldButton>
              )}
            </div>
          ) : (
            <span className="text-xs text-[var(--text-tertiary)]">Academic Achiever Credential</span>
          )}

          <div className="flex items-center gap-2 ml-auto">
            <Button
              size="sm"
              variant="outline"
              onClick={handleCopyCitation}
              leftIcon={copied ? <Check className="w-3.5 h-3.5 text-[var(--status-success)]" /> : <Copy className="w-3.5 h-3.5" />}
            >
              {copied ? 'Copied' : 'Share'}
            </Button>
            <Button size="sm" variant="secondary" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-[var(--bg-surface-subtle)] border border-[var(--border-subtle)]">
          <img
            src={winner.studentPhoto || `https://api.dicebear.com/9.x/notionists/svg?seed=${winner.rollNumber || winner.studentId}`}
            alt={winner.studentName}
            className="w-16 h-16 rounded-2xl object-cover bg-[var(--bg-surface)] border border-[var(--border-default)] shrink-0"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <h3 className="text-base font-bold text-[var(--text-primary)] truncate">
                {winner.studentName}
              </h3>
              <CheckCircle2 className="w-4 h-4 text-[var(--status-success)] shrink-0" />
            </div>
            <div className="flex items-center gap-1.5 flex-wrap mt-1">
              {winner.rollNumber && (
                <Badge variant="neutral" className="font-mono">
                  {winner.rollNumber}
                </Badge>
              )}
              <span className="text-xs text-[var(--text-secondary)] truncate">
                {winner.department || activeTenant?.shortCode || activeTenant?.name || 'Department'}
              </span>
              {(winner.year || winner.section) && (
                <span className="text-xs text-[var(--text-tertiary)]">
                  • {winner.year}{winner.section ? ` Sec ${winner.section}` : ''}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="rounded-2xl p-4 bg-[var(--bg-surface)] border border-[var(--border-default)] space-y-3">
          <div>
            <div className="text-xs font-medium text-[var(--text-secondary)] flex items-center gap-1.5 mb-1">
              <Calendar className="w-3.5 h-3.5 text-[var(--tenant-accent)]" />
              <span>Department Event</span>
            </div>
            <div className="text-sm font-bold text-[var(--text-primary)]">{winner.eventTitle}</div>
            {winner.eventDate && (
              <div className="text-xs text-[var(--text-tertiary)] font-mono mt-0.5">
                Conducted on {winner.eventDate}
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-[var(--border-subtle)]">
            <div className="text-xs font-medium text-[var(--text-secondary)] flex items-center gap-1.5 mb-1">
              <Trophy className="w-3.5 h-3.5 text-[var(--status-warning)]" />
              <span>Prize & Distinction</span>
            </div>
            <div className="text-xs sm:text-sm font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[var(--status-warning)] shrink-0" />
              <span>{winner.prizeTitle || winner.position}</span>
            </div>
            {winner.awardDetails && (
              <div className="mt-2 text-xs text-[var(--text-secondary)] bg-[var(--bg-surface-subtle)] rounded-xl p-3">
                {winner.awardDetails}
              </div>
            )}
          </div>

          {winner.projectTitle && (
            <div className="pt-3 border-t border-[var(--border-subtle)]">
              <div className="text-xs font-medium text-[var(--tenant-accent)] mb-1">
                Winning Project / Topic
              </div>
              <div className="text-xs font-mono font-medium text-[var(--text-primary)] bg-[var(--bg-surface-subtle)] rounded-xl p-3">
                {winner.projectTitle}
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
          <span className="flex items-center gap-1.5 text-[var(--status-success)] font-semibold">
            <Award className="w-4 h-4" />
            Verified Department Winner
          </span>
          <span>{winner.addedBy ? `By ${winner.addedBy}` : 'Admin Verified'}</span>
        </div>
      </div>
    </Dialog>
  );
}
