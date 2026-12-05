import React, { useState, useEffect } from 'react';
import {
  Download,
  Trash2,
  AlertTriangle,
  ShieldAlert,
  CheckCircle2,
  FileText,
  Database,
  RefreshCw,
} from 'lucide-react';
import { UserProfile, DepartmentEvent, EventRegistration, Tenant } from '../types';
import HoldButton from './HoldButton';
import {
  exportAllDatabaseData,
  resetEntireDatabaseForNewAssociation,
  SystemBackupData,
} from '../firebase';
import { Dialog, Button, Input, Card, Badge } from './ui';

interface ResetAssociationModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserProfile;
  allUsers: UserProfile[];
  events: DepartmentEvent[];
  registrations: EventRegistration[];
  initialTab?: 'export' | 'reset';
  onResetComplete: () => void;
  activeTenant?: Tenant | null;
}

const CONFIRM_PHRASE = 'RESET-ASSOCIATION';

export default function ResetAssociationModal({
  isOpen,
  onClose,
  currentUser,
  allUsers,
  events,
  registrations,
  initialTab = 'export',
  onResetComplete,
  activeTenant,
}: ResetAssociationModalProps) {
  const [activeTab, setActiveTab] = useState<'export' | 'reset'>(initialTab);

  const [isExporting, setIsExporting] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);
  const [lastExportName, setLastExportName] = useState('');

  const [hasBackedUp, setHasBackedUp] = useState(false);
  const [confirmCheckbox, setConfirmCheckbox] = useState(false);
  const [confirmationInput, setConfirmationInput] = useState('');
  const [isResetting, setIsResetting] = useState(false);
  const [resetStage, setResetStage] = useState('');
  const [resetPercent, setResetPercent] = useState(0);
  const [resetCompleteSummary, setResetCompleteSummary] = useState<any | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setConfirmationInput('');
      setConfirmCheckbox(false);
      setResetCompleteSummary(null);
    }
  }, [isOpen, initialTab]);

  const downloadBlob = (content: string, mimeType: string, filename: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleDownloadFullBackup = async () => {
    setIsExporting(true);
    setExportSuccess(false);
    try {
      const backupData: SystemBackupData = await exportAllDatabaseData(
        currentUser.name,
        currentUser.tenantId
      );
      const dateStr = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
      const filename = `NOTX_Connect_Full_Backup_${dateStr}.json`;
      downloadBlob(
        JSON.stringify(backupData, null, 2),
        'application/json;charset=utf-8;',
        filename
      );
      setLastExportName(filename);
      setExportSuccess(true);
      setHasBackedUp(true);
      setTimeout(() => setExportSuccess(false), 5000);
    } catch (err) {
      console.error('Backup export failed:', err);
      alert('Failed to generate full backup. Check console for details.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportStudentsCSV = () => {
    const students = allUsers.filter((u) => u.role === 'student');
    const headers = [
      'Roll Number',
      'Name',
      'Email',
      'Department',
      'Year',
      'Section',
      'Phone',
      'Created At',
    ];
    const rows = students.map((s) => [
      `"${(s.rollNumber || '').replace(/"/g, '""')}"`,
      `"${(s.name || '').replace(/"/g, '""')}"`,
      `"${(s.email || '').replace(/"/g, '""')}"`,
      `"${(s.department || '').replace(/"/g, '""')}"`,
      `"${(s.year || '').replace(/"/g, '""')}"`,
      `"${(s.section || '').replace(/"/g, '""')}"`,
      `"${(s.phone || '').replace(/"/g, '""')}"`,
      `"${(s.created_at || '').replace(/"/g, '""')}"`,
    ]);
    downloadBlob(
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n'),
      'text/csv;charset=utf-8;',
      `Students_Directory_${new Date().toISOString().split('T')[0]}.csv`
    );
  };

  const handleExportRegistrationsCSV = () => {
    const headers = [
      'Registration ID',
      'Event ID',
      'Student Name',
      'Roll Number',
      'Status',
      'Applied At',
      'Team Name',
    ];
    const rows = registrations.map((r) => [
      `"${(r.registrationId || '').replace(/"/g, '""')}"`,
      `"${(r.eventId || '').replace(/"/g, '""')}"`,
      `"${(r.studentName || '').replace(/"/g, '""')}"`,
      `"${(r.rollNumber || '').replace(/"/g, '""')}"`,
      `"${(r.status || '').replace(/"/g, '""')}"`,
      `"${(r.appliedAt || '').replace(/"/g, '""')}"`,
      `"${(r.teamName || 'Solo').replace(/"/g, '""')}"`,
    ]);
    downloadBlob(
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n'),
      'text/csv;charset=utf-8;',
      `Event_Registrations_${new Date().toISOString().split('T')[0]}.csv`
    );
  };

  const handleExecuteReset = async () => {
    if (confirmationInput.trim() !== CONFIRM_PHRASE || !confirmCheckbox) return;

    setIsResetting(true);
    setResetStage('Preparing system clean…');
    setResetPercent(5);

    try {
      const summary = await resetEntireDatabaseForNewAssociation(
        currentUser,
        currentUser.tenantId || '',
        (stage, percent) => {
          setResetStage(stage);
          setResetPercent(percent);
        }
      );
      setResetCompleteSummary(summary);
      onResetComplete();
    } catch (err: any) {
      console.error('Reset execution failed:', err);
      alert('Error during reset: ' + (err.message || 'Unknown error'));
      setIsResetting(false);
    }
  };

  const isConfirmDisabled =
    confirmationInput.trim() !== CONFIRM_PHRASE || !confirmCheckbox || isResetting;

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title="Data Archive & Term Reset"
      description={`${activeTenant?.name || 'Organization'} · Backup records or wipe term data cleanly`}
      size="lg"
      mode="adaptive"
    >
      <div className="space-y-4">
        {/* Tabs */}
        {!resetCompleteSummary && (
          <div className="flex gap-2 p-1 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => setActiveTab('export')}
              className={`flex-1 py-2 px-3 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                activeTab === 'export'
                  ? 'bg-[var(--surface)] text-[var(--text-primary)] shadow-xs font-semibold'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              <Download className="w-3.5 h-3.5" />
              Export Archive
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('reset')}
              className={`flex-1 py-2 px-3 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                activeTab === 'reset'
                  ? 'bg-[var(--danger-soft)] text-[var(--danger)] font-semibold'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              <Trash2 className="w-3.5 h-3.5" />
              New Term Reset
            </button>
          </div>
        )}

        {resetCompleteSummary ? (
          <div className="py-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[var(--success-soft)] text-[var(--success)] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-lg font-display font-bold text-[var(--text-primary)]">
                Association Reset Complete
              </h4>
              <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto mt-1">
                Previous student accounts, events, registrations, and certificates have been cleared.
              </p>
            </div>

            <Card padding="sm" variant="subtle" className="max-w-sm mx-auto text-left space-y-1.5 text-xs font-mono">
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Events Cleared:</span>
                <span className="font-semibold">
                  {resetCompleteSummary.deletedCounts.events || 0}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Registrations Cleared:</span>
                <span className="font-semibold">
                  {resetCompleteSummary.deletedCounts.registrations || 0}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Certificates Cleared:</span>
                <span className="font-semibold">
                  {resetCompleteSummary.deletedCounts.certificates || 0}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--text-muted)]">Accounts Cleared:</span>
                <span className="font-semibold">
                  {resetCompleteSummary.deletedCounts.users || 0}
                </span>
              </div>
              <div className="flex justify-between pt-1.5 border-t border-[var(--border-subtle)] text-[11px]">
                <span className="text-[var(--text-muted)]">Root Admin Kept:</span>
                <span className="text-[var(--success)] truncate max-w-[160px]">
                  {resetCompleteSummary.preservedAdmin?.email}
                </span>
              </div>
            </Card>

            <Button
              type="button"
              variant="primary"
              onClick={() => {
                onClose();
                window.location.reload();
              }}
            >
              Reload App & Start New Term
            </Button>
          </div>
        ) : activeTab === 'export' ? (
          <div className="space-y-4">
            <Card padding="md" variant="subtle" className="space-y-3">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
                  <Database className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                    Complete JSON System Archive
                  </h4>
                  <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                    Includes {allUsers.length} users, {events.length} events, and{' '}
                    {registrations.length} registrations.
                  </p>
                </div>
              </div>

              <Button
                type="button"
                variant="primary"
                fullWidth
                loading={isExporting}
                leftIcon={<Download className="w-4 h-4" />}
                onClick={handleDownloadFullBackup}
              >
                Download Full JSON Backup
              </Button>

              {exportSuccess && (
                <p className="text-xs font-mono text-[var(--success)] text-center">
                  Saved: {lastExportName}
                </p>
              )}
            </Card>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Button
                type="button"
                variant="outline"
                leftIcon={<FileText className="w-4 h-4" />}
                onClick={handleExportStudentsCSV}
              >
                Export Students CSV
              </Button>
              <Button
                type="button"
                variant="outline"
                leftIcon={<FileText className="w-4 h-4" />}
                onClick={handleExportRegistrationsCSV}
              >
                Export Registrations CSV
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-[var(--danger-soft)] border border-[var(--danger)]/30 space-y-2">
              <div className="flex items-center gap-2 text-[var(--danger)] font-semibold text-sm">
                <ShieldAlert className="w-4 h-4" />
                <span>Destructive Operation Warning</span>
              </div>
              <p className="text-xs text-[var(--text-primary)] leading-relaxed">
                This permanently removes all student/coordinator records, events, registrations, certificates, announcements, and galleries for this organization while preserving the root administrator.
              </p>
            </div>

            {!hasBackedUp && (
              <Card padding="sm" variant="subtle" className="flex items-center justify-between gap-3 flex-wrap">
                <span className="text-xs text-[var(--warning)] inline-flex items-center gap-1.5 font-medium">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  Recommended: Export a backup before resetting.
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setActiveTab('export')}
                >
                  Go to Backup
                </Button>
              </Card>
            )}

            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] cursor-pointer text-xs text-[var(--text-primary)]">
              <input
                type="checkbox"
                checked={confirmCheckbox}
                onChange={(e) => setConfirmCheckbox(e.target.checked)}
                className="mt-0.5 rounded accent-[var(--danger)]"
              />
              <span>
                I confirm that all necessary backups are downloaded and understand this action cannot be undone.
              </span>
            </label>

            <Input
              label={`Type "${CONFIRM_PHRASE}" to unlock`}
              placeholder={CONFIRM_PHRASE}
              value={confirmationInput}
              onChange={(e) => setConfirmationInput(e.target.value)}
            />

            {isResetting ? (
              <Card padding="sm" variant="subtle" className="space-y-2">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="inline-flex items-center gap-1.5">
                    <RefreshCw className="w-3.5 h-3.5 animate-spin text-[var(--danger)]" />
                    {resetStage}
                  </span>
                  <Badge variant="danger">{resetPercent}%</Badge>
                </div>
                <div className="h-2 w-full rounded-full bg-[var(--surface)] overflow-hidden">
                  <div
                    className="h-full bg-[var(--danger)] transition-all duration-300"
                    style={{ width: `${resetPercent}%` }}
                  />
                </div>
              </Card>
            ) : (
              <HoldButton
                size="md"
                holdTime={2500}
                disabled={isConfirmDisabled}
                backgroundColor="var(--danger-soft)"
                fillColor="#dc2626"
                textColor="var(--danger)"
                fillTextColor="#ffffff"
                radius={12}
                doneLabel="Reset Triggered"
                onHold={handleExecuteReset}
                className="w-full text-xs font-semibold"
              >
                Hold 2.5s to Reset Association Term
              </HoldButton>
            )}
          </div>
        )}
      </div>
    </Dialog>
  );
}
