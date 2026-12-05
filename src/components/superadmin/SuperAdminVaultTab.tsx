import React from 'react';
import { Archive, Search, RotateCcw, Trash2, Eye } from 'lucide-react';
import { DeletedBackup, Tenant } from '../../types';
import { Card, StatCard, Badge, Button, Input, Select, EmptyState } from '../ui';

export interface SuperAdminVaultTabProps {
  filteredBackups: DeletedBackup[];
  vaultLoading: boolean;
  tenants: Tenant[];
  vaultMetrics: {
    total: number;
    cascades: number;
    restored: number;
    resets: number;
  };
  vaultSearch: string;
  setVaultSearch: (v: string) => void;
  vaultTenantFilter: string;
  setVaultTenantFilter: (v: string) => void;
  vaultTypeFilter: string;
  setVaultTypeFilter: (v: string) => void;
  isRestoringBackupId: string | null;
  isPurgingBackupId: string | null;
  onInspect: (b: DeletedBackup) => void;
  onRestore: (b: DeletedBackup) => void;
  onPurge: (b: DeletedBackup) => void;
}

export default function SuperAdminVaultTab({
  filteredBackups,
  vaultLoading,
  tenants,
  vaultMetrics,
  vaultSearch,
  setVaultSearch,
  vaultTenantFilter,
  setVaultTenantFilter,
  vaultTypeFilter,
  setVaultTypeFilter,
  isRestoringBackupId,
  isPurgingBackupId,
  onInspect,
  onRestore,
  onPurge,
}: SuperAdminVaultTabProps) {
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Archived Records" value={vaultMetrics.total} tone="accent" />
        <StatCard label="Event Cascades" value={vaultMetrics.cascades} tone="info" />
        <StatCard label="Restored" value={vaultMetrics.restored} tone="success" />
        <StatCard label="Term Resets" value={vaultMetrics.resets} tone="warning" />
      </div>

      <Card padding="md" className="space-y-3">
        <div className="flex flex-col lg:flex-row gap-2.5">
          <Input
            leftIcon={<Search className="w-4 h-4" />}
            placeholder="Search backup name, ID, or deleted-by email…"
            value={vaultSearch}
            onChange={(e) => setVaultSearch(e.target.value)}
            containerClassName="flex-1"
          />
          <Select
            value={vaultTenantFilter}
            onChange={(e) => setVaultTenantFilter(e.target.value)}
            containerClassName="lg:w-44"
          >
            <option value="all">All Tenants</option>
            {tenants.map((t) => (
              <option key={t.tenantId} value={t.tenantId}>
                {t.name}
              </option>
            ))}
          </Select>
          <Select
            value={vaultTypeFilter}
            onChange={(e) => setVaultTypeFilter(e.target.value)}
            containerClassName="lg:w-44"
          >
            <option value="all">All Archive Types</option>
            <option value="tenant_cascade">Tenant Cascade</option>
            <option value="event_cascade">Event Cascade</option>
            <option value="association_reset">Term Reset</option>
            <option value="user">User Profile</option>
          </Select>
        </div>
      </Card>

      {vaultLoading ? (
        <div className="py-12 text-center text-sm text-[var(--text-muted)]">
          Loading vault archives…
        </div>
      ) : filteredBackups.length === 0 ? (
        <EmptyState
          icon={<Archive className="w-6 h-6" />}
          title="Deleted Vault is empty"
          description="Deleted tenants, cascaded events, and archive snapshots appear here for recovery."
        />
      ) : (
        <div className="space-y-2.5">
          {filteredBackups.map((backup) => (
            <Card
              key={backup.backupId}
              padding="md"
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0 space-y-1 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant="accent">{backup.entityType}</Badge>
                  <Badge variant="neutral">{backup.tenantId}</Badge>
                  {backup.restoredAt && <Badge variant="success">Restored</Badge>}
                </div>
                <h4 className="text-sm font-semibold text-[var(--text-primary)] truncate">
                  {backup.entityName || backup.entityId}
                </h4>
                <p className="text-[11px] font-mono text-[var(--text-muted)]">
                  ID: {backup.backupId} · Archived by{' '}
                  {backup.deletedBy?.email || 'system'} on{' '}
                  {new Date(backup.deletedAt).toLocaleString()}
                </p>
              </div>

              <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  leftIcon={<Eye className="w-3.5 h-3.5" />}
                  onClick={() => onInspect(backup)}
                >
                  Inspect
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="primary"
                  loading={isRestoringBackupId === backup.backupId}
                  leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
                  onClick={() => onRestore(backup)}
                >
                  Restore
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="destructive"
                  loading={isPurgingBackupId === backup.backupId}
                  leftIcon={<Trash2 className="w-3.5 h-3.5" />}
                  onClick={() => onPurge(backup)}
                >
                  Purge
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
