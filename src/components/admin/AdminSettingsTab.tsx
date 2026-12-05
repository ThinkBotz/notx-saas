import React from 'react';
import {
  SlidersHorizontal,
  Edit3,
  Award,
  PhoneCall,
  Mail,
  Phone,
  FolderArchive,
  Download,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import { AppBranding, SupportInfo, UserProfile, isSuperAdmin as checkIsSuperAdmin } from '../../types';
import BrandLogo from '../BrandLogo';
import { Card, StatCard, Badge, Button, Switch } from '../ui';

export interface AdminSettingsTabProps {
  currentUser: UserProfile;
  branding: AppBranding;
  supportInfo: SupportInfo;
  isCertificatesEnabled: boolean;
  usersCount: number;
  eventsCount: number;
  registrationsCount: number;
  certificatesCount: number;
  onOpenBrandingModal: () => void;
  onToggleCertificates: (next: boolean) => void;
  onOpenCertStudioModal: () => void;
  onOpenSupportBoxModal: () => void;
  onOpenDataExportModal: () => void;
  onOpenTermResetModal: () => void;
}

export default function AdminSettingsTab({
  currentUser,
  branding,
  supportInfo,
  isCertificatesEnabled,
  usersCount,
  eventsCount,
  registrationsCount,
  certificatesCount,
  onOpenBrandingModal,
  onToggleCertificates,
  onOpenCertStudioModal,
  onOpenSupportBoxModal,
  onOpenDataExportModal,
  onOpenTermResetModal,
}: AdminSettingsTabProps) {
  const canEditBrand =
    currentUser.role === 'admin' || checkIsSuperAdmin(currentUser);

  return (
    <div className="space-y-5">
      {/* Brand Name & Logo Customizer */}
      <Card padding="md" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="space-y-1">
            <Badge variant="accent" icon={<SlidersHorizontal className="w-3 h-3" />}>
              Portal Identity & Logo
            </Badge>
            <h4 className="text-base font-display font-bold text-[var(--text-primary)]">
              Brand Name & Logo Customizer
            </h4>
            <p className="text-xs text-[var(--text-secondary)]">
              Customize portal name, tagline, department badge, and adjacent logo across this workspace.
            </p>
          </div>

          {canEditBrand ? (
            <Button
              type="button"
              size="sm"
              variant="primary"
              leftIcon={<Edit3 className="w-3.5 h-3.5" />}
              onClick={onOpenBrandingModal}
              className="shrink-0"
            >
              Edit Name & Logo
            </Button>
          ) : (
            <Badge variant="warning">Admin Only</Badge>
          )}
        </div>

        <div className="p-3.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2.5">
            <BrandLogo branding={branding} size="md" />
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm font-semibold text-[var(--text-primary)]">
                  {branding.appName || 'NOTX'}
                </span>
                {branding.subtitle && <Badge variant="neutral">{branding.subtitle}</Badge>}
              </div>
              {branding.tagline && (
                <p className="text-[11px] font-mono text-[var(--text-muted)]">
                  {branding.tagline}
                </p>
              )}
            </div>
          </div>
          <Badge variant="success">Live Synced</Badge>
        </div>
      </Card>

      {/* E-Certificates Feature Toggle & Template Studio */}
      <Card padding="md" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <Badge variant="info" icon={<Award className="w-3 h-3" />}>
              Event Credentials
            </Badge>
            <h4 className="text-base font-display font-bold text-[var(--text-primary)]">
              E-Certificates Feature
            </h4>
            <p className="text-xs text-[var(--text-secondary)]">
              Toggle student certificate visibility or customize the printable template.
            </p>
          </div>

          <div className="flex items-center gap-3 flex-wrap shrink-0">
            <Switch
              checked={isCertificatesEnabled}
              onChange={(checked) => onToggleCertificates(checked)}
              label={isCertificatesEnabled ? 'Enabled' : 'Paused'}
            />
            <Button
              type="button"
              size="sm"
              variant="secondary"
              onClick={onOpenCertStudioModal}
            >
              Template Studio
            </Button>
          </div>
        </div>
      </Card>

      {/* Support Box Config */}
      <Card padding="md" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="space-y-1">
            <Badge variant="neutral" icon={<PhoneCall className="w-3 h-3" />}>
              Support Desk
            </Badge>
            <h4 className="text-base font-display font-bold text-[var(--text-primary)]">
              {supportInfo.title || 'Help & Support Desk'}
            </h4>
            <p className="text-xs text-[var(--text-secondary)]">{supportInfo.subtitle}</p>
          </div>

          <Button
            type="button"
            size="sm"
            variant="secondary"
            leftIcon={<Edit3 className="w-3.5 h-3.5" />}
            onClick={onOpenSupportBoxModal}
            className="shrink-0"
          >
            Edit Support Info
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          <div className="p-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] flex items-center gap-2 min-w-0">
            <Mail className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
            <span className="font-mono truncate">{supportInfo.email}</span>
          </div>
          <div className="p-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] flex items-center gap-2">
            <Phone className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
            <span className="font-mono">{supportInfo.phone}</span>
          </div>
        </div>
      </Card>

      {/* Overall Data Export Hub */}
      <Card padding="md" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="space-y-1">
            <Badge variant="neutral" icon={<FolderArchive className="w-3 h-3" />}>
              Database Backup
            </Badge>
            <h4 className="text-base font-display font-bold text-[var(--text-primary)]">
              Overall Data Export & Archive
            </h4>
            <p className="text-xs text-[var(--text-secondary)]">
              Export full JSON snapshots or CSV spreadsheets for students and attendance.
            </p>
          </div>

          <Button
            type="button"
            size="sm"
            variant="primary"
            leftIcon={<Download className="w-3.5 h-3.5" />}
            onClick={onOpenDataExportModal}
            className="shrink-0"
          >
            Data Export Hub
          </Button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <StatCard label="Users" value={usersCount} tone="neutral" />
          <StatCard label="Events" value={eventsCount} tone="accent" />
          <StatCard label="Registrations" value={registrationsCount} tone="success" />
          <StatCard label="Credentials" value={certificatesCount} tone="info" />
        </div>
      </Card>

      {/* Danger Zone: Term Reset */}
      <Card padding="md" className="border-[var(--danger)]/40 bg-[var(--danger-soft)]/25 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <Badge variant="danger" icon={<AlertTriangle className="w-3 h-3" />}>
              Danger Zone
            </Badge>
            <h4 className="text-base font-display font-bold text-[var(--text-primary)]">
              Reset Association for New Academic Term
            </h4>
            <p className="text-xs text-[var(--text-secondary)]">
              Permanently wipe prior term students, events, registrations, and credentials while keeping root admin access.
            </p>
          </div>

          <Button
            type="button"
            size="sm"
            variant="destructive"
            leftIcon={<Trash2 className="w-3.5 h-3.5" />}
            onClick={onOpenTermResetModal}
            className="shrink-0"
          >
            Launch Reset Wizard
          </Button>
        </div>
      </Card>
    </div>
  );
}
