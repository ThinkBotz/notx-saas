import React, { useState, useEffect } from 'react';
import {
  Trash2,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Archive,
  Lock,
  Check,
  RefreshCw,
} from 'lucide-react';
import { Tenant, UserProfile } from '../types';
import { deleteTenant, DEFAULT_TENANT_ID } from '../firebase';
import { resolveTenantTheme } from '../utils/themePresets';
import { Dialog, Button, Card, StatCard, Badge, Input, Select } from './ui';

interface DeleteTenantModalProps {
  isOpen: boolean;
  tenant: Tenant | null;
  onClose: () => void;
  onSuccess: (deletedTenantId: string, backupId?: string) => void;
  onViewVault?: () => void;
  stats?: {
    users: number;
    events: number;
    registrations: number;
  };
  currentUser: UserProfile;
}

type StepKey = 'impact' | 'checklist' | 'verification' | 'executing' | 'completed';

const REASON_OPTIONS = [
  'End of Academic Year / Term Completed',
  'Department Merged or Restructured',
  'Sandbox / Staging Fleet Cleanup',
  'Formal Request by College Administration',
  'Administrative Re-provisioning Required',
  'Other Administrative Reason',
];

const STEPS: Array<{ key: StepKey; label: string }> = [
  { key: 'impact', label: '1. Impact' },
  { key: 'checklist', label: '2. Safeguards' },
  { key: 'verification', label: '3. Verify' },
  { key: 'executing', label: '4. Archive' },
];

export default function DeleteTenantModal({
  isOpen,
  tenant,
  onClose,
  onSuccess,
  onViewVault,
  stats,
  currentUser,
}: DeleteTenantModalProps) {
  const [currentStep, setCurrentStep] = useState<StepKey>('impact');
  const [check1, setCheck1] = useState(false);
  const [check2, setCheck2] = useState(false);
  const [check3, setCheck3] = useState(false);

  const [typedConfirmation, setTypedConfirmation] = useState('');
  const [reasonCategory, setReasonCategory] = useState(REASON_OPTIONS[0]);
  const [reasonNotes, setReasonNotes] = useState('');

  const [executionStep, setExecutionStep] = useState<number>(1);
  const [executionMessage, setExecutionMessage] = useState<string>(
    'Preparing de-provisioning sequence…'
  );
  const [completedBackupId, setCompletedBackupId] = useState<string | null>(null);
  const [executionError, setExecutionError] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setCurrentStep('impact');
      setCheck1(false);
      setCheck2(false);
      setCheck3(false);
      setTypedConfirmation('');
      setReasonCategory(REASON_OPTIONS[0]);
      setReasonNotes('');
      setExecutionStep(1);
      setExecutionMessage('Preparing de-provisioning sequence…');
      setCompletedBackupId(null);
      setExecutionError(null);
      setIsDeleting(false);
    }
  }, [isOpen, tenant]);

  if (!tenant) return null;

  const isDefaultTenant = tenant.tenantId.trim().toLowerCase() === DEFAULT_TENANT_ID;
  const themeConfig = tenant.branding?.theme || resolveTenantTheme(tenant.branding);
  const targetSlug = tenant.tenantId.trim().toLowerCase();
  const normalizedTyped = typedConfirmation.trim().toLowerCase();
  const isMatch = normalizedTyped === targetSlug || normalizedTyped === `delete ${targetSlug}`;
  const allChecksPassed = check1 && check2 && check3;

  const getStepStatus = (stepKey: StepKey) => {
    const order: StepKey[] = ['impact', 'checklist', 'verification', 'executing', 'completed'];
    const curIdx = order.indexOf(currentStep);
    const targetIdx = order.indexOf(stepKey);
    if (curIdx > targetIdx || currentStep === 'completed') return 'done';
    if (curIdx === targetIdx) return 'active';
    return 'pending';
  };

  const handleExecuteDeletion = async () => {
    if (!isMatch || isDeleting) return;
    setIsDeleting(true);
    setCurrentStep('executing');
    setExecutionError(null);

    try {
      const fullReason = reasonNotes.trim()
        ? `${reasonCategory}: ${reasonNotes.trim()}`
        : reasonCategory;

      const backup = await deleteTenant(
        tenant.tenantId,
        {
          uid: currentUser.uid,
          email: currentUser.email || 'superadmin@notx.app',
          name: currentUser.name || 'Super Admin',
          role: 'superadmin',
          isSuperAdmin: true,
        },
        {
          reason: fullReason,
          onProgress: (step, _total, message) => {
            setExecutionStep(step);
            setExecutionMessage(message);
          },
        }
      );

      setCompletedBackupId(backup.backupId);
      setCurrentStep('completed');
      onSuccess(tenant.tenantId, backup.backupId);
    } catch (err: any) {
      console.error('Error during tenant de-provisioning:', err);
      setExecutionError(
        err?.message || 'An unexpected error occurred during tenant de-provisioning.'
      );
      setIsDeleting(false);
    }
  };

  const renderFooter = () => {
    if (isDefaultTenant) {
      return (
        <Button type="button" variant="secondary" onClick={onClose}>
          Close
        </Button>
      );
    }
    if (currentStep === 'executing') {
      return (
        <span className="text-xs font-mono text-[var(--text-muted)] w-full text-center">
          De-provisioning in progress — do not close this window…
        </span>
      );
    }
    if (currentStep === 'completed') {
      return (
        <div className="flex items-center justify-between gap-2 w-full flex-wrap">
          {onViewVault ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              leftIcon={<Archive className="w-4 h-4" />}
              onClick={() => {
                onClose();
                onViewVault();
              }}
            >
              Inspect in Vault
            </Button>
          ) : (
            <span />
          )}
          <Button type="button" variant="primary" size="sm" onClick={onClose}>
            Done
          </Button>
        </div>
      );
    }

    return (
      <div className="flex items-center justify-between gap-2 w-full">
        {currentStep === 'impact' ? (
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
        ) : (
          <Button
            type="button"
            variant="ghost"
            leftIcon={<ArrowLeft className="w-3.5 h-3.5" />}
            onClick={() =>
              setCurrentStep(currentStep === 'verification' ? 'checklist' : 'impact')
            }
          >
            Back
          </Button>
        )}

        {currentStep === 'impact' ? (
          <Button
            type="button"
            variant="primary"
            rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
            onClick={() => setCurrentStep('checklist')}
          >
            Continue
          </Button>
        ) : currentStep === 'checklist' ? (
          <Button
            type="button"
            variant="primary"
            disabled={!allChecksPassed}
            rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
            onClick={() => setCurrentStep('verification')}
          >
            Verify Identity
          </Button>
        ) : (
          <Button
            type="button"
            variant="destructive"
            disabled={!isMatch || isDeleting}
            leftIcon={<Trash2 className="w-3.5 h-3.5" />}
            onClick={handleExecuteDeletion}
          >
            Archive & Delete Tenant
          </Button>
        )}
      </div>
    );
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={currentStep === 'executing' ? () => {} : onClose}
      title={`Decommission Tenant: ${tenant.name}`}
      description="Zero-data-loss archive to Deleted Vault before taking organization offline"
      size="lg"
      mode="adaptive"
      footer={renderFooter()}
    >
      <div className="space-y-4">
        {/* Stepper Bar */}
        <div className="grid grid-cols-4 gap-1.5 p-1.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)]">
          {STEPS.map((s) => {
            const status = getStepStatus(s.key);
            return (
              <div
                key={s.key}
                className={`px-2 py-1.5 rounded-lg text-center text-[11px] font-mono font-semibold truncate ${
                  status === 'done'
                    ? 'bg-[var(--success-soft)] text-[var(--success)]'
                    : status === 'active'
                    ? 'bg-[var(--danger-soft)] text-[var(--danger)]'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                {s.label}
              </div>
            );
          })}
        </div>

        {isDefaultTenant ? (
          <div className="p-4 rounded-2xl bg-[var(--danger-soft)] border border-[var(--danger)]/30 space-y-2">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--danger)]">
              <Lock className="w-4 h-4" />
              <span>Protected Root Organization</span>
            </div>
            <p className="text-xs text-[var(--text-primary)] leading-relaxed">
              The default platform organization ({DEFAULT_TENANT_ID}) cannot be deleted to guarantee system fallback integrity.
            </p>
          </div>
        ) : currentStep === 'impact' ? (
          <div className="space-y-4">
            <Card padding="md" variant="subtle" className="space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-3">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center font-display font-bold text-sm shrink-0"
                    style={{
                      backgroundColor: themeConfig?.heroBg || 'var(--accent)',
                      color: themeConfig?.heroFg || '#ffffff',
                    }}
                  >
                    {(tenant.shortCode || tenant.name.substring(0, 3)).toUpperCase()}
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                      {tenant.name}
                    </h4>
                    <p className="text-xs text-[var(--text-muted)]">
                      {tenant.institution || 'Main Campus'}
                    </p>
                  </div>
                </div>
                <Badge variant="neutral">ID: {tenant.tenantId}</Badge>
              </div>
              <p className="text-xs font-mono text-[var(--text-secondary)] pt-2 border-t border-[var(--border-subtle)]">
                Admin: <strong>{tenant.adminEmail}</strong>
              </p>
            </Card>

            <div className="grid grid-cols-3 gap-2.5">
              <StatCard label="Users" value={stats ? stats.users : 0} tone="info" />
              <StatCard label="Events" value={stats ? stats.events : 0} tone="accent" />
              <StatCard label="Passes" value={stats ? stats.registrations : 0} tone="success" />
            </div>

            <div className="p-3.5 rounded-xl bg-[var(--info-soft)] border border-[var(--info)]/30 text-xs space-y-1">
              <div className="flex items-center gap-1.5 font-semibold text-[var(--info)]">
                <Archive className="w-4 h-4" />
                <span>Deleted Vault Recovery Enabled</span>
              </div>
              <p className="text-[var(--text-secondary)] leading-relaxed">
                Archiving immediately disconnects the live portal while bundling users, events, passes, and branding into a recoverable Vault snapshot.
              </p>
            </div>
          </div>
        ) : currentStep === 'checklist' ? (
          <div className="space-y-3">
            <div className="p-3 rounded-xl bg-[var(--warning-soft)] border border-[var(--warning)]/30 text-xs flex items-start gap-2 text-[var(--warning)]">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>Confirm all three administrative safeguards before proceeding.</span>
            </div>

            {[
              {
                checked: check1,
                onChange: setCheck1,
                title: 'Revoke Organization Portal Access',
                desc: `Administrator ${tenant.adminEmail} and associated members will lose active portal login.`,
              },
              {
                checked: check2,
                onChange: setCheck2,
                title: 'Archive Events, Passes & Certificates to Vault',
                desc: 'Active events and registrations will be archived into a recoverable cascade backup.',
              },
              {
                checked: check3,
                onChange: setCheck3,
                title: 'Record Immutable Super Admin Audit Entry',
                desc: `Action will be logged permanently under ${currentUser.email}.`,
              },
            ].map((item) => (
              <label
                key={item.title}
                className={`p-3.5 rounded-xl border flex items-start gap-3 cursor-pointer transition-colors ${
                  item.checked
                    ? 'border-[var(--danger)]/50 bg-[var(--danger-soft)]/30'
                    : 'border-[var(--border-subtle)] bg-[var(--surface-subtle)]'
                }`}
              >
                <input
                  type="checkbox"
                  checked={item.checked}
                  onChange={(e) => item.onChange(e.target.checked)}
                  className="mt-0.5 accent-[var(--danger)]"
                />
                <div className="space-y-0.5">
                  <span className="text-xs font-semibold text-[var(--text-primary)] block">
                    {item.title}
                  </span>
                  <span className="text-[11px] text-[var(--text-secondary)] leading-relaxed block">
                    {item.desc}
                  </span>
                </div>
              </label>
            ))}
          </div>
        ) : currentStep === 'verification' ? (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-[var(--danger-soft)]/40 border border-[var(--danger)]/40 space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--danger)]">
                <Lock className="w-4 h-4" />
                <span>Security Confirmation Required</span>
              </div>
              <p className="text-xs text-[var(--text-secondary)]">
                Type <strong className="font-mono text-[var(--danger)]">{tenant.tenantId}</strong>{' '}
                below to authorize archiving and deletion:
              </p>
              <Input
                placeholder={`Type "${tenant.tenantId}"`}
                value={typedConfirmation}
                onChange={(e) => setTypedConfirmation(e.target.value)}
                rightElement={
                  isMatch ? <Check className="w-4 h-4 text-[var(--success)]" /> : undefined
                }
              />
            </div>

            <Select
              label="De-provisioning Reason (Audit Trail)"
              value={reasonCategory}
              onChange={(e) => setReasonCategory(e.target.value)}
            >
              {REASON_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </Select>

            <Input
              label="Administrative Notes (Optional)"
              placeholder="e.g. Requested by administration on Oct 2"
              value={reasonNotes}
              onChange={(e) => setReasonNotes(e.target.value)}
            />
          </div>
        ) : currentStep === 'executing' ? (
          <div className="py-8 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[var(--danger-soft)] text-[var(--danger)] flex items-center justify-center mx-auto">
              <RefreshCw className="w-6 h-6 animate-spin" />
            </div>
            <div>
              <h4 className="text-base font-display font-bold text-[var(--text-primary)]">
                Archiving & De-provisioning…
              </h4>
              <p className="text-xs font-mono text-[var(--text-muted)] mt-1">
                Step {executionStep}: {executionMessage}
              </p>
            </div>
            {executionError && (
              <div className="p-3 rounded-xl bg-[var(--danger-soft)] border border-[var(--danger)]/30 text-xs text-[var(--danger)]">
                {executionError}
              </div>
            )}
          </div>
        ) : (
          <div className="py-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-[var(--success-soft)] text-[var(--success)] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <div>
              <h4 className="text-lg font-display font-bold text-[var(--text-primary)]">
                Tenant Archived & Decommissioned
              </h4>
              <p className="text-xs text-[var(--text-secondary)] max-w-md mx-auto mt-1">
                <strong>{tenant.name}</strong> ({tenant.tenantId}) is offline and archived in the Deleted Vault.
              </p>
            </div>
            {completedBackupId && (
              <Card padding="sm" variant="subtle" className="max-w-sm mx-auto text-xs font-mono space-y-1">
                <div className="flex justify-between">
                  <span className="text-[var(--text-muted)]">Archive ID:</span>
                  <strong>{completedBackupId}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--text-muted)]">Recovery:</span>
                  <span className="text-[var(--success)]">Zero Data Loss</span>
                </div>
              </Card>
            )}
          </div>
        )}
      </div>
    </Dialog>
  );
}
