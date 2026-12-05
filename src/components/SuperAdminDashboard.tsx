import React, { useState, useEffect, useMemo } from 'react';
import {
  Layers,
  LogOut,
  Building2,
  Code2,
  Palette,
  History,
  Archive,
  Ticket,
  Flame,
  FlaskConical,
  CheckCircle2,
  XCircle,
  Copy,
  Check,
  RotateCcw,
  Trash2,
  RefreshCw,
} from 'lucide-react';
import {
  Tenant,
  UserProfile,
  PlatformDevConfig,
  DEFAULT_PLATFORM_BUILDERS,
  DEFAULT_PLATFORM_DEV_CONFIG,
  AuditLogEntry,
  DeletedBackup,
  SupportTicket,
  TicketStatus,
  SystemLogEntry,
  SystemLogLevel,
  AppBranding,
} from '../types';
import {
  logger,
  subscribeToSystemLogs,
  updateLogResolvedStatus,
  purgeSystemLogs,
} from '../services/logger';
import {
  createTenant,
  updateTenant,
  updateAppBranding,
  subscribeToTenants,
  fetchUsers,
  fetchEvents,
  fetchRegistrations,
  updatePlatformDevConfig,
  subscribeToPlatformDevConfig,
  subscribeToAuditLogs,
  subscribeToDeletedBackups,
  restoreDeletedBackup,
  purgeDeletedBackup,
  subscribeToAllTickets,
  addTicketReply,
  updateTicketStatus,
  markTicketRead,
  deleteSupportTicket,
  updatePlatformBranding,
  subscribeToPlatformBranding,
  DEFAULT_PLATFORM_BRANDING,
} from '../firebase';
import { runSecurityAndTenantValidation, TestResult } from '../utils/testTenantSecurity';
import {
  THEME_PRESETS,
  ThemePresetKey,
  resolveTenantTheme,
} from '../utils/themePresets';
import ManagePlatformDevelopersModal from './ManagePlatformDevelopersModal';
import DeleteTenantModal from './DeleteTenantModal';
import SuperAdminTenantsTab, { TenantStats } from './superadmin/SuperAdminTenantsTab';
import SuperAdminDevelopersTab from './superadmin/SuperAdminDevelopersTab';
import SuperAdminBrandingTab from './superadmin/SuperAdminBrandingTab';
import SuperAdminAuditTab from './superadmin/SuperAdminAuditTab';
import SuperAdminVaultTab from './superadmin/SuperAdminVaultTab';
import SuperAdminTicketsTab from './superadmin/SuperAdminTicketsTab';
import SuperAdminCrashesTab from './superadmin/SuperAdminCrashesTab';
import { Button, Badge, Dialog, Input, ThemeToggle, Card } from './ui';

interface SuperAdminDashboardProps {
  currentUser: UserProfile;
  onEnterTenant: (tenantId: string) => void;
  onLogout: () => void;
}

type SuperAdminTab =
  | 'tenants'
  | 'developers'
  | 'branding'
  | 'audit'
  | 'vault'
  | 'tickets'
  | 'crashes';

export default function SuperAdminDashboard({
  currentUser,
  onEnterTenant,
  onLogout,
}: SuperAdminDashboardProps) {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedTenantId, setCopiedTenantId] = useState<string | null>(null);
  const [tenantStats, setTenantStats] = useState<Record<string, TenantStats>>({});
  const [statsLoading, setStatsLoading] = useState(false);

  const [activeMainTab, setActiveMainTab] = useState<SuperAdminTab>('tenants');

  // Global Platform Branding State
  const [platformBranding, setPlatformBranding] = useState<AppBranding>(
    DEFAULT_PLATFORM_BRANDING
  );
  const [platformBrandingForm, setPlatformBrandingForm] = useState<AppBranding>(
    DEFAULT_PLATFORM_BRANDING
  );
  const [isSavingBranding, setIsSavingBranding] = useState(false);
  const [brandingSaveSuccess, setBrandingSaveSuccess] = useState(false);

  // Tenant Fleet Controls
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  // Support Tickets
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [ticketsLoading, setTicketsLoading] = useState(true);
  const [ticketSearch, setTicketSearch] = useState('');
  const [ticketTenantFilter, setTicketTenantFilter] = useState('all');
  const [ticketStatusFilter, setTicketStatusFilter] = useState<
    'all' | 'open' | 'in_progress' | 'resolved' | 'closed'
  >('all');
  const [ticketCategoryFilter, setTicketCategoryFilter] = useState('all');
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [ticketReplyText, setTicketReplyText] = useState('');
  const [isSendingTicketReply, setIsSendingTicketReply] = useState(false);
  const [isUpdatingTicketStatus, setIsUpdatingTicketStatus] = useState(false);

  // System Crash Telemetry
  const [systemLogs, setSystemLogs] = useState<SystemLogEntry[]>([]);
  const [logsLoading, setLogsLoading] = useState(true);
  const [logSearch, setLogSearch] = useState('');
  const [logLevelFilter, setLogLevelFilter] = useState<'all' | SystemLogLevel>('all');
  const [logCategoryFilter, setLogCategoryFilter] = useState<string>('all');
  const [logStatusFilter, setLogStatusFilter] = useState<
    'all' | 'unresolved' | 'resolved'
  >('all');
  const [logTenantFilter, setLogTenantFilter] = useState('all');
  const [inspectingLog, setInspectingLog] = useState<SystemLogEntry | null>(null);
  const [isPurgingLogs, setIsPurgingLogs] = useState(false);
  const [copiedLogId, setCopiedLogId] = useState<string | null>(null);

  // Audit Trail
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [auditLoading, setAuditLoading] = useState(true);
  const [auditSearch, setAuditSearch] = useState('');
  const [auditTenantFilter, setAuditTenantFilter] = useState('all');
  const [auditSeverityFilter, setAuditSeverityFilter] = useState<
    'all' | 'critical' | 'warning' | 'info'
  >('all');
  const [auditCategoryFilter, setAuditCategoryFilter] = useState('all');
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);

  // Deleted Vault
  const [deletedBackups, setDeletedBackups] = useState<DeletedBackup[]>([]);
  const [vaultLoading, setVaultLoading] = useState(true);
  const [vaultSearch, setVaultSearch] = useState('');
  const [vaultTenantFilter, setVaultTenantFilter] = useState('all');
  const [vaultTypeFilter, setVaultTypeFilter] = useState('all');
  const [inspectingBackup, setInspectingBackup] = useState<DeletedBackup | null>(null);
  const [isRestoringBackupId, setIsRestoringBackupId] = useState<string | null>(null);
  const [isPurgingBackupId, setIsPurgingBackupId] = useState<string | null>(null);

  // Create & Edit Tenant Modals
  const [modalTab, setModalTab] = useState<'credentials' | 'theme'>('credentials');
  const [editingTenant, setEditingTenant] = useState<Tenant | null>(null);
  const [editName, setEditName] = useState('');
  const [editShortCode, setEditShortCode] = useState('');
  const [editAdminEmail, setEditAdminEmail] = useState('');
  const [editAdminPassword, setEditAdminPassword] = useState('');
  const [editInstitution, setEditInstitution] = useState('');
  const [editAccentColor, setEditAccentColor] = useState('indigo');
  const [editThemePreset, setEditThemePreset] = useState<ThemePresetKey>('cyber-gold');
  const [editLoginHeroText, setEditLoginHeroText] = useState('');
  const [editFormError, setEditFormError] = useState('');
  const [editSubmitting, setEditSubmitting] = useState(false);
  const [editFeedback, setEditFeedback] = useState('');

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newTenantId, setNewTenantId] = useState('');
  const [newName, setNewName] = useState('');
  const [newShortCode, setNewShortCode] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [newInstitution, setNewInstitution] = useState('');
  const [newAccentColor, setNewAccentColor] = useState('indigo');
  const [newThemePreset, setNewThemePreset] = useState<ThemePresetKey>('cobalt-tech');
  const [newLoginHeroText, setNewLoginHeroText] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [globalFeedback, setGlobalFeedback] = useState('');
  const [deletingTenant, setDeletingTenant] = useState<Tenant | null>(null);

  // Developers Roster & Validation Modals
  const [platformDevConfig, setPlatformDevConfig] = useState<PlatformDevConfig>(() => {
    try {
      const cached = localStorage.getItem('notx_platform_devs');
      if (cached) return JSON.parse(cached);
    } catch {
      // ignore
    }
    return DEFAULT_PLATFORM_DEV_CONFIG;
  });
  const [isManageDevsModalOpen, setIsManageDevsModalOpen] = useState(false);

  const [isValidationModalOpen, setIsValidationModalOpen] = useState(false);
  const [validationResults, setValidationResults] = useState<{
    total: number;
    passed: number;
    failed: number;
    results: TestResult[];
  } | null>(null);
  const [isValidating, setIsValidating] = useState(false);

  // Subscriptions
  useEffect(() => {
    const unsub = subscribeToTenants((list) => {
      setTenants(list);
      setLoading(false);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const unsub = subscribeToPlatformDevConfig((cfg) => {
      setPlatformDevConfig(cfg);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const unsub = subscribeToPlatformBranding((brand) => {
      setPlatformBranding(brand);
      setPlatformBrandingForm(brand);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const unsub = subscribeToAuditLogs((logs) => {
      setAuditLogs(logs);
      setAuditLoading(false);
    }, 250);
    return () => unsub();
  }, []);

  useEffect(() => {
    const unsub = subscribeToDeletedBackups((backups) => {
      setDeletedBackups(backups);
      setVaultLoading(false);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const unsub = subscribeToAllTickets((list) => {
      setTickets(list);
      setTicketsLoading(false);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const unsub = subscribeToSystemLogs((logs) => {
      setSystemLogs(logs);
      setLogsLoading(false);
    }, 200);
    return () => unsub();
  }, []);

  const loadTenantStats = async () => {
    if (tenants.length === 0) return;
    setStatsLoading(true);
    try {
      const entries = await Promise.all(
        tenants.map(async (tenant) => {
          try {
            const [users, events, regs] = await Promise.all([
              fetchUsers(tenant.tenantId),
              fetchEvents(tenant.tenantId),
              fetchRegistrations(tenant.tenantId),
            ]);
            const tenantAdminEmail = tenant.adminEmail?.trim().toLowerCase();
            const nonSuperUsers = users.filter(
              (u) => !u.isSuperAdmin && u.uid !== 'admin_master'
            );
            const hasRealAdmin = nonSuperUsers.some(
              (u) =>
                u.role === 'admin' &&
                !u.uid.startsWith(`admin_${tenant.tenantId}`) &&
                u.email?.trim().toLowerCase() === tenantAdminEmail
            );
            const dedupedUsers = hasRealAdmin
              ? nonSuperUsers.filter((u) => !u.uid.startsWith(`admin_${tenant.tenantId}`))
              : nonSuperUsers;

            return [
              tenant.tenantId,
              {
                users: dedupedUsers.length,
                events: events.length,
                registrations: regs.length,
              },
            ] as const;
          } catch {
            return [
              tenant.tenantId,
              { users: 0, events: 0, registrations: 0 },
            ] as const;
          }
        })
      );
      setTenantStats(Object.fromEntries(entries));
    } finally {
      setStatsLoading(false);
    }
  };

  useEffect(() => {
    if (tenants.length > 0 && Object.keys(tenantStats).length === 0) {
      loadTenantStats();
    }
  }, [tenants]);

  // Platform Branding handler
  const handleSavePlatformBranding = async () => {
    setIsSavingBranding(true);
    setBrandingSaveSuccess(false);
    try {
      await updatePlatformBranding(platformBrandingForm);
      setPlatformBranding(platformBrandingForm);
      setBrandingSaveSuccess(true);
      setTimeout(() => setBrandingSaveSuccess(false), 3000);
    } catch (err: any) {
      console.error('Error saving platform branding:', err);
      alert('Failed to save platform branding: ' + (err.message || err));
    } finally {
      setIsSavingBranding(false);
    }
  };

  // Audit Log filtering & export
  const filteredAuditLogs = useMemo(() => {
    const q = auditSearch.trim().toLowerCase();
    return auditLogs.filter((log) => {
      if (auditTenantFilter !== 'all' && log.tenantId !== auditTenantFilter) return false;
      if (auditSeverityFilter !== 'all' && log.severity !== auditSeverityFilter) return false;
      if (
        auditCategoryFilter !== 'all' &&
        !log.action.toLowerCase().startsWith(auditCategoryFilter.toLowerCase())
      ) {
        return false;
      }
      if (!q) return true;
      return (
        log.action.toLowerCase().includes(q) ||
        (log.actor?.email || '').toLowerCase().includes(q) ||
        (log.actor?.name || '').toLowerCase().includes(q) ||
        (log.entityName || '').toLowerCase().includes(q) ||
        (log.entityType || '').toLowerCase().includes(q) ||
        (log.details || '').toLowerCase().includes(q) ||
        (log.logId || '').toLowerCase().includes(q)
      );
    });
  }, [auditLogs, auditSearch, auditTenantFilter, auditSeverityFilter, auditCategoryFilter]);

  const auditMetrics = useMemo(
    () => ({
      total: auditLogs.length,
      critical: auditLogs.filter((l) => l.severity === 'critical').length,
      warning: auditLogs.filter((l) => l.severity === 'warning').length,
      info: auditLogs.filter((l) => l.severity === 'info').length,
    }),
    [auditLogs]
  );

  const exportAuditLogsToCSV = () => {
    if (filteredAuditLogs.length === 0) {
      alert('No audit logs available for current filter.');
      return;
    }
    const headers = [
      'Timestamp',
      'Log ID',
      'Action',
      'Severity',
      'Tenant ID',
      'Actor Email',
      'Actor Name',
      'Actor Role',
      'Entity Type',
      'Entity ID',
      'Entity Name',
      'Details',
    ];
    const rows = filteredAuditLogs.map((log) => [
      `"${log.timestamp}"`,
      `"${log.logId}"`,
      `"${log.action}"`,
      `"${log.severity}"`,
      `"${log.tenantId}"`,
      `"${log.actor?.email || ''}"`,
      `"${log.actor?.name || ''}"`,
      `"${log.actor?.role || ''}"`,
      `"${log.entityType}"`,
      `"${log.entityId || ''}"`,
      `"${(log.entityName || '').replace(/"/g, '""')}"`,
      `"${(log.details || '').replace(/"/g, '""')}"`,
    ]);
    const csvString = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute(
      'download',
      `NOTX_Audit_Logs_${new Date().toISOString().split('T')[0]}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Vault filtering & handlers
  const filteredDeletedBackups = useMemo(() => {
    const q = vaultSearch.trim().toLowerCase();
    return deletedBackups.filter((item) => {
      if (vaultTenantFilter !== 'all' && item.tenantId !== vaultTenantFilter) return false;
      if (vaultTypeFilter !== 'all' && item.entityType !== vaultTypeFilter) return false;
      if (!q) return true;
      return (
        (item.entityName || '').toLowerCase().includes(q) ||
        item.entityId.toLowerCase().includes(q) ||
        item.backupId.toLowerCase().includes(q) ||
        (item.deletedBy?.email || '').toLowerCase().includes(q) ||
        (item.deletedBy?.name || '').toLowerCase().includes(q)
      );
    });
  }, [deletedBackups, vaultSearch, vaultTenantFilter, vaultTypeFilter]);

  const vaultMetrics = useMemo(
    () => ({
      total: deletedBackups.length,
      cascades: deletedBackups.filter((b) => b.entityType === 'event_cascade').length,
      restored: deletedBackups.filter((b) => Boolean(b.restoredAt)).length,
      resets: deletedBackups.filter((b) => b.entityType === 'association_reset').length,
    }),
    [deletedBackups]
  );

  const handleRestoreBackup = async (backup: DeletedBackup) => {
    const isTenant =
      backup.entityType === 'tenant' || backup.entityType === 'tenant_cascade';
    const msg = isTenant
      ? `Revive organization "${backup.entityName}" (${backup.entityId}) and restore users/events?`
      : `Restore "${backup.entityName}" back to the active database?`;
    if (!window.confirm(msg)) return;

    setIsRestoringBackupId(backup.backupId);
    try {
      await restoreDeletedBackup(backup.backupId, {
        uid: currentUser.uid,
        email: currentUser.email,
        name: currentUser.name,
        role: currentUser.role,
        isSuperAdmin: true,
      });
      setGlobalFeedback(`Restored "${backup.entityName}" successfully.`);
      setTimeout(() => setGlobalFeedback(''), 5000);
      if (inspectingBackup?.backupId === backup.backupId) {
        setInspectingBackup(null);
      }
    } catch (err: any) {
      console.error('Failed to restore backup:', err);
      alert(`Restore failed: ${err.message || 'Unknown error'}`);
    } finally {
      setIsRestoringBackupId(null);
    }
  };

  const handlePurgeBackup = async (backup: DeletedBackup) => {
    if (
      !window.confirm(
        `Permanently purge "${backup.entityName}" from the Deleted Vault? This cannot be undone.`
      )
    ) {
      return;
    }
    setIsPurgingBackupId(backup.backupId);
    try {
      await purgeDeletedBackup(backup.backupId, {
        uid: currentUser.uid,
        email: currentUser.email,
        name: currentUser.name,
        role: currentUser.role,
        isSuperAdmin: true,
      });
      setGlobalFeedback(`Purged "${backup.entityName}" from vault.`);
      setTimeout(() => setGlobalFeedback(''), 5000);
      if (inspectingBackup?.backupId === backup.backupId) {
        setInspectingBackup(null);
      }
    } catch (err: any) {
      console.error('Failed to purge backup:', err);
      alert(`Purge failed: ${err.message || 'Unknown error'}`);
    } finally {
      setIsPurgingBackupId(null);
    }
  };

  // Developer quick actions
  const handleQuickReorderBuilder = async (index: number, direction: 'up' | 'down') => {
    const members =
      platformDevConfig.members && platformDevConfig.members.length > 0
        ? [...platformDevConfig.members]
        : [...DEFAULT_PLATFORM_BUILDERS];
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= members.length) return;
    const [moved] = members.splice(index, 1);
    members.splice(targetIdx, 0, moved);
    const updated: PlatformDevConfig = {
      ...platformDevConfig,
      members: members.map((m, idx) => ({ ...m, order: idx })),
    };
    setPlatformDevConfig(updated);
    try {
      await updatePlatformDevConfig(updated);
      setGlobalFeedback('Developer order updated.');
      setTimeout(() => setGlobalFeedback(''), 3000);
    } catch (e) {
      console.error(e);
    }
  };

  const handleQuickDeleteBuilder = async (id: string, name: string) => {
    if (!window.confirm(`Remove ${name} from the platform developers list?`)) return;
    const currentMembers =
      platformDevConfig.members && platformDevConfig.members.length > 0
        ? platformDevConfig.members
        : DEFAULT_PLATFORM_BUILDERS;
    const updated: PlatformDevConfig = {
      ...platformDevConfig,
      members: currentMembers.filter((m) => m.id !== id),
    };
    setPlatformDevConfig(updated);
    try {
      await updatePlatformDevConfig(updated);
      setGlobalFeedback(`Removed ${name} from platform developers list.`);
      setTimeout(() => setGlobalFeedback(''), 3000);
    } catch (e) {
      console.error(e);
    }
  };

  // Security validation runner
  const handleRunValidation = async () => {
    setIsValidating(true);
    setIsValidationModalOpen(true);
    try {
      const res = await runSecurityAndTenantValidation();
      setValidationResults(res);
    } catch (e) {
      console.error('Validation error:', e);
    } finally {
      setIsValidating(false);
    }
  };

  // Tenant fleet actions
  const handleCopyLink = (tenantId: string) => {
    const url = `${window.location.origin}${window.location.pathname}?tenant=${tenantId}`;
    navigator.clipboard.writeText(url);
    setCopiedTenantId(tenantId);
    setTimeout(() => setCopiedTenantId(null), 2500);
  };

  const handleToggleTenantStatus = async (tenant: Tenant) => {
    const newStatus = tenant.status === 'active' ? 'inactive' : 'active';
    const action = newStatus === 'inactive' ? 'deactivate' : 'reactivate';
    if (!window.confirm(`Are you sure you want to ${action} "${tenant.name}"?`)) return;
    try {
      await updateTenant(tenant.tenantId, { status: newStatus });
      setGlobalFeedback(
        `Tenant "${tenant.name}" ${
          newStatus === 'active' ? 'reactivated' : 'deactivated'
        }.`
      );
      setTimeout(() => setGlobalFeedback(''), 4000);
    } catch (err) {
      console.error(err);
      setGlobalFeedback('Failed to update tenant status.');
      setTimeout(() => setGlobalFeedback(''), 3000);
    }
  };

  const openEditModal = (tenant: Tenant) => {
    setEditingTenant(tenant);
    setEditName(tenant.name);
    setEditShortCode(tenant.shortCode);
    setEditAdminEmail(tenant.adminEmail);
    setEditAdminPassword('');
    setEditInstitution(tenant.institution || tenant.branding?.institution || '');
    setEditAccentColor(tenant.branding?.accentColor || 'indigo');
    const resolvedTheme = resolveTenantTheme(tenant.branding);
    setEditThemePreset(
      tenant.branding?.theme?.presetKey || resolvedTheme.presetKey || 'cyber-gold'
    );
    setEditLoginHeroText(tenant.branding?.loginHeroText || '');
    setEditFormError('');
    setEditFeedback('');
    setModalTab('credentials');
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTenant) return;
    setEditFormError('');
    if (!editName.trim() || !editAdminEmail.trim()) {
      setEditFormError('Organization Name and Admin Gmail are required.');
      setModalTab('credentials');
      return;
    }

    setEditSubmitting(true);
    try {
      const chosenTheme =
        THEME_PRESETS[editThemePreset as Exclude<ThemePresetKey, 'custom'>] ||
        THEME_PRESETS['cyber-gold'];
      const updates: Partial<Tenant> = {
        name: editName.trim(),
        shortCode: (editShortCode.trim() || editingTenant.shortCode).substring(0, 10),
        adminEmail: editAdminEmail.trim().toLowerCase(),
        institution: editInstitution.trim(),
        branding: {
          ...(editingTenant.branding || {
            appName: 'NOTX',
            tagline: 'Connect',
            logoType: 'preset' as const,
            logoIcon: 'Cpu',
          }),
          appName:
            editingTenant.branding?.appName ||
            editName.trim().split(' ')[0].toUpperCase(),
          subtitle: editShortCode.trim() || editName.trim(),
          institution: editInstitution.trim(),
          loginHeroText: editLoginHeroText.trim(),
          accentColor: editAccentColor,
          theme: chosenTheme,
        },
      };
      await updateTenant(
        editingTenant.tenantId,
        updates,
        editAdminPassword.trim() || undefined
      );
      if (updates.branding) {
        await updateAppBranding(updates.branding, editingTenant.tenantId).catch(
          console.warn
        );
      }
      await loadTenantStats();
      setEditFeedback('Organization updated cleanly!');
      setTimeout(() => {
        setEditingTenant(null);
        setEditFeedback('');
      }, 900);
    } catch (err) {
      console.error(err);
      setEditFormError('Failed to save changes. Please verify database permissions.');
    } finally {
      setEditSubmitting(false);
    }
  };

  const handleCreateTenant = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const cleanSlug = newTenantId.trim().toLowerCase().replace(/[^a-z0-9-]/g, '-');
    if (!cleanSlug || !newName.trim() || !newAdminEmail.trim()) {
      setFormError('Tenant Slug, Organization Name, and Admin Gmail are required.');
      setModalTab('credentials');
      return;
    }
    if (tenants.some((t) => t.tenantId === cleanSlug)) {
      setFormError(`A tenant with ID "${cleanSlug}" already exists.`);
      setModalTab('credentials');
      return;
    }

    setSubmitting(true);
    try {
      const chosenTheme =
        THEME_PRESETS[newThemePreset as Exclude<ThemePresetKey, 'custom'>] ||
        THEME_PRESETS['cobalt-tech'];
      const newTenant: Tenant = {
        tenantId: cleanSlug,
        name: newName.trim(),
        shortCode: (newShortCode.trim() || cleanSlug.toUpperCase()).substring(0, 10),
        adminEmail: newAdminEmail.trim().toLowerCase(),
        institution: newInstitution.trim(),
        status: 'active',
        branding: {
          appName: newName.trim().split(' ')[0].toUpperCase(),
          tagline: 'Connect',
          subtitle: newShortCode.trim() || cleanSlug.toUpperCase(),
          institution: newInstitution.trim(),
          loginHeroText:
            newLoginHeroText.trim() ||
            'Universal department pass verification, live notifications, and digital credentials.',
          logoType: 'preset',
          logoIcon: 'Cpu',
          accentColor: newAccentColor,
          theme: chosenTheme,
        },
        createdAt: new Date().toISOString(),
        createdBy: currentUser.email,
      };

      await createTenant(newTenant, newAdminPassword.trim() || undefined);
      await updateAppBranding(newTenant.branding!, newTenant.tenantId).catch(
        console.warn
      );
      setIsAddModalOpen(false);
      setNewTenantId('');
      setNewName('');
      setNewShortCode('');
      setNewAdminEmail('');
      setNewAdminPassword('');
      setNewLoginHeroText('');
      setGlobalFeedback(`Tenant "${newTenant.name}" provisioned!`);
      setTimeout(() => setGlobalFeedback(''), 4000);
      loadTenantStats();
    } catch (err) {
      console.error(err);
      setFormError('Failed to create tenant. Please verify permissions.');
    } finally {
      setSubmitting(false);
    }
  };

  // Tickets handlers
  const filteredTickets = useMemo(() => {
    return tickets.filter((t) => {
      const q = ticketSearch.trim().toLowerCase();
      const matchesSearch =
        !q ||
        t.subject.toLowerCase().includes(q) ||
        t.userName.toLowerCase().includes(q) ||
        (t.userRoll && t.userRoll.toLowerCase().includes(q)) ||
        t.userEmail.toLowerCase().includes(q) ||
        (t.readableId && t.readableId.toLowerCase().includes(q));
      const matchesTenant =
        ticketTenantFilter === 'all' ||
        t.tenantId.toLowerCase() === ticketTenantFilter.toLowerCase();
      const matchesStatus =
        ticketStatusFilter === 'all' || t.status === ticketStatusFilter;
      const matchesCategory =
        ticketCategoryFilter === 'all' || t.category === ticketCategoryFilter;
      return matchesSearch && matchesTenant && matchesStatus && matchesCategory;
    });
  }, [tickets, ticketSearch, ticketTenantFilter, ticketStatusFilter, ticketCategoryFilter]);

  const openTicketsCount = tickets.filter(
    (t) => t.status === 'open' || t.status === 'in_progress'
  ).length;
  const selectedTicket = tickets.find((t) => t.id === selectedTicketId) || null;

  useEffect(() => {
    if (selectedTicket && selectedTicket.unreadByAdmin) {
      markTicketRead(selectedTicket.id, 'admin').catch(console.warn);
    }
  }, [selectedTicket?.id, selectedTicket?.unreadByAdmin]);

  const handleSendSuperAdminReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !ticketReplyText.trim() || isSendingTicketReply) return;
    setIsSendingTicketReply(true);
    try {
      await addTicketReply(
        selectedTicket.id,
        {
          senderId: currentUser.uid,
          senderName: currentUser.name || 'Super Admin',
          senderEmail: currentUser.email,
          senderRole: 'super_admin',
          message: ticketReplyText.trim(),
        },
        true
      );
      setTicketReplyText('');
      setGlobalFeedback(`Reply transmitted to ${selectedTicket.userName}.`);
      setTimeout(() => setGlobalFeedback(''), 4000);
    } catch (err) {
      console.error('Failed to send reply:', err);
      setGlobalFeedback('Failed to transmit reply.');
      setTimeout(() => setGlobalFeedback(''), 3000);
    } finally {
      setIsSendingTicketReply(false);
    }
  };

  const handleUpdateTicketStatus = async (
    ticketId: string,
    newStatus: TicketStatus
  ) => {
    setIsUpdatingTicketStatus(true);
    try {
      await updateTicketStatus(ticketId, newStatus);
      setGlobalFeedback(`Ticket updated to ${newStatus.toUpperCase()}.`);
      setTimeout(() => setGlobalFeedback(''), 3000);
    } catch (err) {
      console.error('Failed to update ticket:', err);
    } finally {
      setIsUpdatingTicketStatus(false);
    }
  };

  const handleDeleteTicket = async (ticket: SupportTicket) => {
    if (
      !window.confirm(
        `Delete ticket #${ticket.readableId || ticket.id.slice(0, 8)} permanently?`
      )
    ) {
      return;
    }
    try {
      await deleteSupportTicket(ticket.id);
      if (selectedTicketId === ticket.id) setSelectedTicketId(null);
      setGlobalFeedback('Ticket deleted.');
      setTimeout(() => setGlobalFeedback(''), 3000);
    } catch (err) {
      console.error(err);
    }
  };

  // System Telemetry handlers
  const unresolvedCrashesCount = useMemo(
    () =>
      systemLogs.filter(
        (l) => !l.resolved && (l.level === 'error' || l.category === 'react_crash')
      ).length,
    [systemLogs]
  );

  const filteredSystemLogs = useMemo(() => {
    return systemLogs.filter((l) => {
      const q = logSearch.trim().toLowerCase();
      const matchesSearch =
        !q ||
        l.message.toLowerCase().includes(q) ||
        (l.errorName && l.errorName.toLowerCase().includes(q)) ||
        l.logId.toLowerCase().includes(q) ||
        (l.context?.userEmail && l.context.userEmail.toLowerCase().includes(q)) ||
        (l.context?.url && l.context.url.toLowerCase().includes(q));
      const matchesLevel = logLevelFilter === 'all' || l.level === logLevelFilter;
      const matchesCategory =
        logCategoryFilter === 'all' || l.category === logCategoryFilter;
      const matchesStatus =
        logStatusFilter === 'all' ||
        (logStatusFilter === 'resolved' ? l.resolved : !l.resolved);
      const matchesTenant =
        logTenantFilter === 'all' || l.context?.tenantId === logTenantFilter;
      return (
        matchesSearch &&
        matchesLevel &&
        matchesCategory &&
        matchesStatus &&
        matchesTenant
      );
    });
  }, [
    systemLogs,
    logSearch,
    logLevelFilter,
    logCategoryFilter,
    logStatusFilter,
    logTenantFilter,
  ]);

  const handleToggleResolveLog = async (log: SystemLogEntry) => {
    try {
      await updateLogResolvedStatus(log.logId, !log.resolved);
      if (inspectingLog?.logId === log.logId) {
        setInspectingLog({ ...inspectingLog, resolved: !log.resolved });
      }
      setGlobalFeedback(
        `Log marked ${!log.resolved ? 'RESOLVED' : 'UNRESOLVED'}.`
      );
      setTimeout(() => setGlobalFeedback(''), 3000);
    } catch (err) {
      console.error(err);
    }
  };

  const handlePurgeLogs = async (olderThanDays: number) => {
    if (
      !window.confirm(`Purge telemetry logs older than ${olderThanDays} days?`)
    ) {
      return;
    }
    setIsPurgingLogs(true);
    try {
      const count = await purgeSystemLogs(olderThanDays);
      setGlobalFeedback(`Purged ${count} logs.`);
      setTimeout(() => setGlobalFeedback(''), 3500);
    } catch (err) {
      console.error(err);
    } finally {
      setIsPurgingLogs(false);
    }
  };

  const handleTriggerTestTelemetry = async () => {
    try {
      await logger.captureMessage('Diagnostic ping from Super Admin Console', 'info', {
        category: 'general',
        context: { userEmail: currentUser.email, userRole: 'super_admin' },
      });
      setGlobalFeedback('Diagnostic telemetry signal logged.');
      setTimeout(() => setGlobalFeedback(''), 3000);
    } catch (err) {
      console.error(err);
    }
  };

  const handleCopyLogReport = (log: SystemLogEntry) => {
    const report = [
      `Incident: ${log.logId}`,
      `Timestamp: ${log.timestamp}`,
      `Level: ${log.level.toUpperCase()} (${log.category})`,
      `Tenant: ${log.context?.tenantId || 'global'}`,
      `Message: ${log.message}`,
      log.stackTrace ? `\nStack:\n${log.stackTrace}` : '',
    ]
      .filter(Boolean)
      .join('\n');
    navigator.clipboard.writeText(report).then(() => {
      setCopiedLogId(log.logId);
      setTimeout(() => setCopiedLogId(null), 2500);
    });
  };

  const renderThemeAllotmentPicker = (
    selectedPreset: ThemePresetKey,
    onSelect: (preset: ThemePresetKey) => void,
    name: string,
    shortCode: string,
    institution: string,
    heroText: string
  ) => {
    const currentConfig =
      THEME_PRESETS[selectedPreset as Exclude<ThemePresetKey, 'custom'>] ||
      THEME_PRESETS['cyber-gold'];

    return (
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-[var(--text-secondary)]">
            Allot Tenant Theme Preset
          </span>
          <Badge variant="accent">7 Presets</Badge>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {Object.entries(THEME_PRESETS).map(([key, preset]) => {
            const selected = selectedPreset === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => onSelect(key as ThemePresetKey)}
                className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                  selected
                    ? 'bg-[var(--surface)] border-[var(--accent)] text-[var(--text-primary)]'
                    : 'bg-[var(--surface-subtle)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span
                    className="w-4 h-4 rounded-full border border-black/15"
                    style={{ background: preset.heroBg }}
                  />
                  <span
                    className="w-3 h-3 rounded-full"
                    style={{ background: preset.accent }}
                  />
                </div>
                <div className="text-xs font-semibold truncate">{preset.name}</div>
                <div className="text-[10px] text-[var(--text-muted)] truncate">
                  {preset.description}
                </div>
              </button>
            );
          })}
        </div>

        {/* Live Hero Card Preview */}
        <div
          className="p-4 rounded-2xl border border-[var(--border-subtle)] space-y-2"
          style={{ background: currentConfig.heroBg, color: currentConfig.heroFg }}
        >
          <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
            <span>{shortCode || 'ORG'} · PREVIEW</span>
            <span className="opacity-80">{currentConfig.name}</span>
          </div>
          <h4 className="font-display font-bold text-base truncate">
            {name || 'Organization Name'}
          </h4>
          <p className="text-xs opacity-90 line-clamp-1">
            {heroText ||
              institution ||
              'Multi-tenant campus operations, passes & credentials.'}
          </p>
        </div>
      </div>
    );
  };

  const navTabs: Array<{
    id: SuperAdminTab;
    label: string;
    badge?: number | string;
    badgeDanger?: boolean;
    icon: React.ReactNode;
  }> = [
    {
      id: 'tenants',
      label: 'Tenants',
      badge: tenants.length,
      icon: <Building2 className="w-3.5 h-3.5" />,
    },
    {
      id: 'developers',
      label: 'Dev Team',
      badge: platformDevConfig.members?.length || DEFAULT_PLATFORM_BUILDERS.length,
      icon: <Code2 className="w-3.5 h-3.5" />,
    },
    {
      id: 'branding',
      label: 'Platform Brand',
      icon: <Palette className="w-3.5 h-3.5" />,
    },
    {
      id: 'audit',
      label: 'Audit Trail',
      badge: auditLogs.length,
      icon: <History className="w-3.5 h-3.5" />,
    },
    {
      id: 'vault',
      label: 'Deleted Vault',
      badge: deletedBackups.length,
      icon: <Archive className="w-3.5 h-3.5" />,
    },
    {
      id: 'tickets',
      label: 'Tickets',
      badge: openTicketsCount > 0 ? openTicketsCount : undefined,
      badgeDanger: openTicketsCount > 0,
      icon: <Ticket className="w-3.5 h-3.5" />,
    },
    {
      id: 'crashes',
      label: 'Telemetry',
      badge: unresolvedCrashesCount > 0 ? unresolvedCrashesCount : undefined,
      badgeDanger: unresolvedCrashesCount > 0,
      icon: <Flame className="w-3.5 h-3.5" />,
    },
  ];

  return (
    <div className="min-h-[100dvh] w-full bg-[var(--bg)] text-[var(--text-primary)] flex flex-col">
      {/* Master Header */}
      <header className="sticky top-0 z-30 saas-glass border-b border-[var(--border-subtle)] px-4 sm:px-6 lg:px-8 py-3">
        <div className="max-w-7xl mx-auto space-y-3">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)] flex items-center justify-center shrink-0">
                <Layers className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="font-display font-bold text-base sm:text-lg text-[var(--text-primary)] truncate">
                    {platformBranding.appName || 'NotX'} Super Admin
                  </h1>
                  <Badge variant="accent">Root Console</Badge>
                </div>
                <p className="text-xs font-mono text-[var(--text-muted)] truncate">
                  {currentUser.email}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <ThemeToggle variant="icon" />
              <Button
                type="button"
                size="sm"
                variant="outline"
                leftIcon={<FlaskConical className="w-3.5 h-3.5" />}
                onClick={handleRunValidation}
              >
                <span className="hidden sm:inline">Security Audit</span>
              </Button>
              <Button
                type="button"
                size="sm"
                variant="destructive"
                leftIcon={<LogOut className="w-3.5 h-3.5" />}
                onClick={onLogout}
              >
                <span className="hidden sm:inline">Sign Out</span>
              </Button>
            </div>
          </div>

          {/* Nav Bar */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 scrollbar-none">
            {navTabs.map((tab) => {
              const active = activeMainTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveMainTab(tab.id)}
                  className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[var(--accent)] text-[var(--accent-contrast)] border-transparent font-semibold'
                      : 'bg-[var(--surface)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                  {tab.badge !== undefined && (
                    <span
                      className={`ml-0.5 px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold ${
                        tab.badgeDanger
                          ? 'bg-[var(--danger)] text-white'
                          : active
                          ? 'bg-white/20 text-white'
                          : 'bg-[var(--surface-subtle)] text-[var(--text-muted)]'
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 space-y-5">
        {globalFeedback && (
          <div className="p-3 rounded-xl bg-[var(--success-soft)] border border-[var(--success)]/30 text-xs font-medium text-[var(--success)] flex items-center justify-between gap-2">
            <span>{globalFeedback}</span>
            <button
              type="button"
              onClick={() => setGlobalFeedback('')}
              className="text-xs underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {activeMainTab === 'tenants' && (
          <SuperAdminTenantsTab
            tenants={tenants}
            loading={loading}
            statsLoading={statsLoading}
            tenantStats={tenantStats}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            statusFilter={statusFilter}
            setStatusFilter={setStatusFilter}
            viewMode={viewMode}
            setViewMode={setViewMode}
            copiedTenantId={copiedTenantId}
            onRefreshStats={loadTenantStats}
            onOpenCreate={() => {
              setModalTab('credentials');
              setFormError('');
              setIsAddModalOpen(true);
            }}
            onEnterTenant={onEnterTenant}
            onCopyLink={handleCopyLink}
            onEditTenant={openEditModal}
            onToggleStatus={handleToggleTenantStatus}
            onDeleteTenant={(t) => setDeletingTenant(t)}
          />
        )}

        {activeMainTab === 'developers' && (
          <SuperAdminDevelopersTab
            platformDevConfig={platformDevConfig}
            onOpenManageModal={() => setIsManageDevsModalOpen(true)}
            onQuickReorder={handleQuickReorderBuilder}
            onQuickDelete={handleQuickDeleteBuilder}
          />
        )}

        {activeMainTab === 'branding' && (
          <SuperAdminBrandingTab
            platformBrandingForm={platformBrandingForm}
            setPlatformBrandingForm={setPlatformBrandingForm}
            isSavingBranding={isSavingBranding}
            brandingSaveSuccess={brandingSaveSuccess}
            onSaveBranding={handleSavePlatformBranding}
          />
        )}

        {activeMainTab === 'audit' && (
          <SuperAdminAuditTab
            auditLogs={auditLogs}
            filteredAuditLogs={filteredAuditLogs}
            auditLoading={auditLoading}
            tenants={tenants}
            auditMetrics={auditMetrics}
            auditSearch={auditSearch}
            setAuditSearch={setAuditSearch}
            auditTenantFilter={auditTenantFilter}
            setAuditTenantFilter={setAuditTenantFilter}
            auditSeverityFilter={auditSeverityFilter}
            setAuditSeverityFilter={setAuditSeverityFilter}
            auditCategoryFilter={auditCategoryFilter}
            setAuditCategoryFilter={setAuditCategoryFilter}
            expandedLogId={expandedLogId}
            setExpandedLogId={setExpandedLogId}
            onExportCSV={exportAuditLogsToCSV}
          />
        )}

        {activeMainTab === 'vault' && (
          <SuperAdminVaultTab
            filteredBackups={filteredDeletedBackups}
            vaultLoading={vaultLoading}
            tenants={tenants}
            vaultMetrics={vaultMetrics}
            vaultSearch={vaultSearch}
            setVaultSearch={setVaultSearch}
            vaultTenantFilter={vaultTenantFilter}
            setVaultTenantFilter={setVaultTenantFilter}
            vaultTypeFilter={vaultTypeFilter}
            setVaultTypeFilter={setVaultTypeFilter}
            isRestoringBackupId={isRestoringBackupId}
            isPurgingBackupId={isPurgingBackupId}
            onInspect={(b) => setInspectingBackup(b)}
            onRestore={handleRestoreBackup}
            onPurge={handlePurgeBackup}
          />
        )}

        {activeMainTab === 'tickets' && (
          <SuperAdminTicketsTab
            filteredTickets={filteredTickets}
            ticketsLoading={ticketsLoading}
            tenants={tenants}
            selectedTicket={selectedTicket}
            selectedTicketId={selectedTicketId}
            setSelectedTicketId={setSelectedTicketId}
            ticketSearch={ticketSearch}
            setTicketSearch={setTicketSearch}
            ticketTenantFilter={ticketTenantFilter}
            setTicketTenantFilter={setTicketTenantFilter}
            ticketStatusFilter={ticketStatusFilter}
            setTicketStatusFilter={setTicketStatusFilter}
            ticketCategoryFilter={ticketCategoryFilter}
            setTicketCategoryFilter={setTicketCategoryFilter}
            ticketReplyText={ticketReplyText}
            setTicketReplyText={setTicketReplyText}
            isSendingTicketReply={isSendingTicketReply}
            isUpdatingTicketStatus={isUpdatingTicketStatus}
            onSendReply={handleSendSuperAdminReply}
            onUpdateStatus={handleUpdateTicketStatus}
            onDeleteTicket={handleDeleteTicket}
          />
        )}

        {activeMainTab === 'crashes' && (
          <SuperAdminCrashesTab
            systemLogs={systemLogs}
            filteredSystemLogs={filteredSystemLogs}
            unresolvedCrashesCount={unresolvedCrashesCount}
            logsLoading={logsLoading}
            tenants={tenants}
            logSearch={logSearch}
            setLogSearch={setLogSearch}
            logLevelFilter={logLevelFilter}
            setLogLevelFilter={setLogLevelFilter}
            logCategoryFilter={logCategoryFilter}
            setLogCategoryFilter={setLogCategoryFilter}
            logStatusFilter={logStatusFilter}
            setLogStatusFilter={setLogStatusFilter}
            logTenantFilter={logTenantFilter}
            setLogTenantFilter={setLogTenantFilter}
            isPurgingLogs={isPurgingLogs}
            copiedLogId={copiedLogId}
            onTriggerDiagnosticPing={handleTriggerTestTelemetry}
            onPurgeLogs={handlePurgeLogs}
            onToggleResolveLog={handleToggleResolveLog}
            onCopyLogReport={handleCopyLogReport}
            onInspectLog={(l) => setInspectingLog(l)}
          />
        )}
      </main>

      {/* Provision Tenant Dialog */}
      <Dialog
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Provision New Tenant"
        description="Launch an isolated organization portal with admin credentials and theme branding."
        size="lg"
        mode="adaptive"
        footer={
          <div className="flex justify-end gap-2 w-full">
            <Button type="button" variant="ghost" onClick={() => setIsAddModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="create-tenant-form" variant="primary" loading={submitting}>
              Provision Portal
            </Button>
          </div>
        }
      >
        <form id="create-tenant-form" onSubmit={handleCreateTenant} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-xl bg-[var(--danger-soft)] border border-[var(--danger)]/30 text-xs text-[var(--danger)]">
              {formError}
            </div>
          )}

          <div className="flex gap-2 p-1 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)]">
            {(['credentials', 'theme'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setModalTab(tab)}
                className={`flex-1 py-1.5 rounded-lg text-xs font-medium capitalize cursor-pointer ${
                  modalTab === tab
                    ? 'bg-[var(--surface)] text-[var(--text-primary)] shadow-xs font-semibold'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {tab === 'credentials' ? '1. Organization & Admin' : '2. Theme & Hero'}
              </button>
            ))}
          </div>

          {modalTab === 'credentials' ? (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Tenant URL Slug *"
                  required
                  placeholder="e.g. ece-club"
                  value={newTenantId}
                  onChange={(e) => setNewTenantId(e.target.value)}
                />
                <Input
                  label="Short Code *"
                  placeholder="e.g. ECE"
                  value={newShortCode}
                  onChange={(e) => setNewShortCode(e.target.value)}
                />
              </div>
              <Input
                label="Organization Name *"
                required
                placeholder="e.g. Robotics & AI Society"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
              />
              <Input
                label="Institution / Campus"
                placeholder="e.g. Main Campus"
                value={newInstitution}
                onChange={(e) => setNewInstitution(e.target.value)}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Primary Admin Email *"
                  type="email"
                  required
                  placeholder="lead@institution.edu"
                  value={newAdminEmail}
                  onChange={(e) => setNewAdminEmail(e.target.value)}
                />
                <Input
                  label="Initial Admin Password (Optional)"
                  type="password"
                  placeholder="Min 6 chars for password login"
                  value={newAdminPassword}
                  onChange={(e) => setNewAdminPassword(e.target.value)}
                />
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {renderThemeAllotmentPicker(
                newThemePreset,
                setNewThemePreset,
                newName,
                newShortCode,
                newInstitution,
                newLoginHeroText
              )}
              <Input
                label="Login Hero Subtitle (Optional)"
                placeholder="Custom tagline shown on login billboard…"
                value={newLoginHeroText}
                onChange={(e) => setNewLoginHeroText(e.target.value)}
              />
            </div>
          )}
        </form>
      </Dialog>

      {/* Edit Tenant Dialog */}
      <Dialog
        isOpen={Boolean(editingTenant)}
        onClose={() => setEditingTenant(null)}
        title={`Edit Tenant: ${editingTenant?.name || ''}`}
        description={`Slug: ${editingTenant?.tenantId || ''}`}
        size="lg"
        mode="adaptive"
        footer={
          <div className="flex justify-end gap-2 w-full">
            <Button type="button" variant="ghost" onClick={() => setEditingTenant(null)}>
              Cancel
            </Button>
            <Button
              type="submit"
              form="edit-tenant-form"
              variant="primary"
              loading={editSubmitting}
            >
              Save Tenant Settings
            </Button>
          </div>
        }
      >
        <form id="edit-tenant-form" onSubmit={handleSaveEdit} className="space-y-4">
          {editFormError && (
            <div className="p-3 rounded-xl bg-[var(--danger-soft)] border border-[var(--danger)]/30 text-xs text-[var(--danger)]">
              {editFormError}
            </div>
          )}
          {editFeedback && (
            <div className="p-3 rounded-xl bg-[var(--success-soft)] border border-[var(--success)]/30 text-xs text-[var(--success)]">
              {editFeedback}
            </div>
          )}

          <div className="flex gap-2 p-1 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)]">
            {(['credentials', 'theme'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setModalTab(tab)}
                className={`flex-1 py-1.5 rounded-lg text-xs font-medium capitalize cursor-pointer ${
                  modalTab === tab
                    ? 'bg-[var(--surface)] text-[var(--text-primary)] shadow-xs font-semibold'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {tab === 'credentials' ? '1. Credentials' : '2. Theme & Hero'}
              </button>
            ))}
          </div>

          {modalTab === 'credentials' ? (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Organization Name *"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                />
                <Input
                  label="Short Code *"
                  value={editShortCode}
                  onChange={(e) => setEditShortCode(e.target.value)}
                />
              </div>
              <Input
                label="Institution / Campus"
                value={editInstitution}
                onChange={(e) => setEditInstitution(e.target.value)}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Admin Email *"
                  type="email"
                  required
                  value={editAdminEmail}
                  onChange={(e) => setEditAdminEmail(e.target.value)}
                />
                <Input
                  label="Reset Admin Password (Optional)"
                  type="password"
                  placeholder="Leave blank to keep existing"
                  value={editAdminPassword}
                  onChange={(e) => setEditAdminPassword(e.target.value)}
                />
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {renderThemeAllotmentPicker(
                editThemePreset,
                setEditThemePreset,
                editName,
                editShortCode,
                editInstitution,
                editLoginHeroText
              )}
              <Input
                label="Login Hero Subtitle"
                value={editLoginHeroText}
                onChange={(e) => setEditLoginHeroText(e.target.value)}
              />
            </div>
          )}
        </form>
      </Dialog>

      {/* Tenant Deletion Wizard */}
      <DeleteTenantModal
        isOpen={Boolean(deletingTenant)}
        tenant={deletingTenant}
        onClose={() => setDeletingTenant(null)}
        currentUser={currentUser}
        stats={deletingTenant ? tenantStats[deletingTenant.tenantId] : undefined}
        onViewVault={() => setActiveMainTab('vault')}
        onSuccess={(deletedId) => {
          setGlobalFeedback(`Tenant "${deletedId}" archived in Deleted Vault.`);
          setTimeout(() => setGlobalFeedback(''), 5000);
          loadTenantStats();
        }}
      />

      {/* Platform Developers Modal */}
      <ManagePlatformDevelopersModal
        isOpen={isManageDevsModalOpen}
        onClose={() => setIsManageDevsModalOpen(false)}
        currentConfig={platformDevConfig}
        branding={platformBranding}
        onSaved={(updated) => setPlatformDevConfig(updated)}
      />

      {/* Security Validation Modal */}
      <Dialog
        isOpen={isValidationModalOpen}
        onClose={() => setIsValidationModalOpen(false)}
        title="Security & Multi-Tenant Validation Suite"
        description="Runs automated cryptographic, isolation, and session checks."
        size="lg"
        mode="adaptive"
        footer={
          <div className="flex justify-between items-center w-full">
            <Button
              type="button"
              size="sm"
              variant="outline"
              loading={isValidating}
              leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
              onClick={handleRunValidation}
            >
              Re-Run Suite
            </Button>
            <Button
              type="button"
              size="sm"
              variant="primary"
              onClick={() => setIsValidationModalOpen(false)}
            >
              Close
            </Button>
          </div>
        }
      >
        {isValidating && !validationResults ? (
          <div className="py-10 text-center text-sm text-[var(--text-muted)]">
            Running security assertions…
          </div>
        ) : validationResults ? (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2.5 text-center">
              <Card padding="sm" variant="subtle">
                <div className="text-lg font-display font-bold">{validationResults.total}</div>
                <div className="text-[11px] font-mono text-[var(--text-muted)]">Total Checks</div>
              </Card>
              <Card padding="sm" variant="subtle">
                <div className="text-lg font-display font-bold text-[var(--success)]">
                  {validationResults.passed}
                </div>
                <div className="text-[11px] font-mono text-[var(--success)]">Passed</div>
              </Card>
              <Card padding="sm" variant="subtle">
                <div className="text-lg font-display font-bold text-[var(--danger)]">
                  {validationResults.failed}
                </div>
                <div className="text-[11px] font-mono text-[var(--danger)]">Failed</div>
              </Card>
            </div>

            <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
              {validationResults.results.map((r, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-[11px] font-mono text-[var(--text-muted)]">
                      {r.suite}
                    </div>
                    <div className="text-xs font-semibold text-[var(--text-primary)]">
                      {r.testName}
                    </div>
                    {(r.details || r.error) && (
                      <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                        {r.error || r.details}
                      </div>
                    )}
                  </div>
                  {r.passed ? (
                    <CheckCircle2 className="w-4 h-4 text-[var(--success)] shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 text-[var(--danger)] shrink-0 mt-0.5" />
                  )}
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </Dialog>

      {/* Vault Archive Inspector */}
      <Dialog
        isOpen={Boolean(inspectingBackup)}
        onClose={() => setInspectingBackup(null)}
        title={`Vault Snapshot: ${inspectingBackup?.entityName || inspectingBackup?.entityId || ''}`}
        description={
          inspectingBackup
            ? `${inspectingBackup.entityType} · Archived ${new Date(
                inspectingBackup.deletedAt
              ).toLocaleString()}`
            : undefined
        }
        size="lg"
        mode="adaptive"
        footer={
          inspectingBackup && (
            <div className="flex items-center justify-between gap-2 w-full flex-wrap">
              <Button
                type="button"
                size="sm"
                variant="destructive"
                loading={isPurgingBackupId === inspectingBackup.backupId}
                leftIcon={<Trash2 className="w-3.5 h-3.5" />}
                onClick={() => handlePurgeBackup(inspectingBackup)}
              >
                Purge Permanently
              </Button>
              <Button
                type="button"
                size="sm"
                variant="primary"
                loading={isRestoringBackupId === inspectingBackup.backupId}
                leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
                onClick={() => handleRestoreBackup(inspectingBackup)}
              >
                Restore Archive
              </Button>
            </div>
          )
        }
      >
        {inspectingBackup && (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 font-mono">
              <div className="p-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)]">
                Backup ID: {inspectingBackup.backupId}
              </div>
              <div className="p-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)]">
                Tenant: {inspectingBackup.tenantId}
              </div>
            </div>
            <pre className="p-3 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] overflow-x-auto max-h-72 text-[11px] font-mono">
              {JSON.stringify(inspectingBackup.originalData, null, 2)}
            </pre>
          </div>
        )}
      </Dialog>

      {/* System Crash Telemetry Inspector */}
      <Dialog
        isOpen={Boolean(inspectingLog)}
        onClose={() => setInspectingLog(null)}
        title={`Telemetry Event: ${inspectingLog?.logId || ''}`}
        description={
          inspectingLog
            ? `${inspectingLog.level.toUpperCase()} · ${inspectingLog.category}`
            : undefined
        }
        size="lg"
        mode="adaptive"
        footer={
          inspectingLog && (
            <div className="flex items-center justify-between gap-2 w-full flex-wrap">
              <Button
                type="button"
                size="sm"
                variant="outline"
                leftIcon={
                  copiedLogId === inspectingLog.logId ? (
                    <Check className="w-3.5 h-3.5 text-[var(--success)]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )
                }
                onClick={() => handleCopyLogReport(inspectingLog)}
              >
                {copiedLogId === inspectingLog.logId ? 'Copied Report' : 'Copy Full Report'}
              </Button>
              <Button
                type="button"
                size="sm"
                variant={inspectingLog.resolved ? 'secondary' : 'primary'}
                onClick={() => handleToggleResolveLog(inspectingLog)}
              >
                {inspectingLog.resolved ? 'Reopen Incident' : 'Mark Resolved'}
              </Button>
            </div>
          )
        }
      >
        {inspectingLog && (
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 font-mono">
              <div className="p-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)]">
                Hits: {inspectingLog.hitCount || 1}
              </div>
              <div className="p-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)]">
                Version: v{inspectingLog.context?.appVersion || '1.3.0'}
              </div>
              <div className="p-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] col-span-2 sm:col-span-1">
                Status: {inspectingLog.resolved ? 'RESOLVED' : 'UNRESOLVED'}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] space-y-1">
              <div className="font-semibold text-[var(--danger)]">
                {inspectingLog.errorName || 'Exception'}
              </div>
              <div className="font-mono break-words">{inspectingLog.message}</div>
              <div className="text-[11px] text-[var(--text-muted)] pt-1">
                URL: {inspectingLog.context?.url || 'N/A'}
              </div>
            </div>

            {inspectingLog.stackTrace && (
              <div className="space-y-1">
                <div className="text-[11px] font-mono text-[var(--text-muted)] uppercase">
                  Call Stack Trace
                </div>
                <pre className="p-3 rounded-xl bg-neutral-950 text-neutral-200 font-mono text-[11px] overflow-x-auto max-h-52 whitespace-pre-wrap">
                  {inspectingLog.stackTrace}
                </pre>
              </div>
            )}

            {inspectingLog.componentStack && (
              <div className="space-y-1">
                <div className="text-[11px] font-mono text-[var(--text-muted)] uppercase">
                  React Component Stack
                </div>
                <pre className="p-3 rounded-xl bg-neutral-950 text-neutral-300 font-mono text-[11px] overflow-x-auto max-h-40 whitespace-pre-wrap">
                  {inspectingLog.componentStack}
                </pre>
              </div>
            )}
          </div>
        )}
      </Dialog>
    </div>
  );
}
