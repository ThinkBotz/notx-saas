import React from 'react';
import {
  Search,
  LayoutGrid,
  List,
  Plus,
  ExternalLink,
  Copy,
  Check,
  Edit3,
  Power,
  PowerOff,
  Trash2,
  Building2,
  RefreshCw,
} from 'lucide-react';
import { Tenant } from '../../types';
import { resolveTenantTheme } from '../../utils/themePresets';
import { Card, StatCard, Badge, Button, Input, Select, EmptyState, DataTable } from '../ui';

export interface TenantStats {
  users: number;
  events: number;
  registrations: number;
}

export interface SuperAdminTenantsTabProps {
  tenants: Tenant[];
  loading: boolean;
  statsLoading: boolean;
  tenantStats: Record<string, TenantStats>;
  searchQuery: string;
  setSearchQuery: (v: string) => void;
  statusFilter: 'all' | 'active' | 'inactive';
  setStatusFilter: (v: 'all' | 'active' | 'inactive') => void;
  viewMode: 'grid' | 'table';
  setViewMode: (v: 'grid' | 'table') => void;
  copiedTenantId: string | null;
  onRefreshStats: () => void;
  onOpenCreate: () => void;
  onEnterTenant: (tenantId: string) => void;
  onCopyLink: (tenantId: string) => void;
  onEditTenant: (tenant: Tenant) => void;
  onToggleStatus: (tenant: Tenant) => void;
  onDeleteTenant: (tenant: Tenant) => void;
}

export default function SuperAdminTenantsTab({
  tenants,
  loading,
  statsLoading,
  tenantStats,
  searchQuery,
  setSearchQuery,
  statusFilter,
  setStatusFilter,
  viewMode,
  setViewMode,
  copiedTenantId,
  onRefreshStats,
  onOpenCreate,
  onEnterTenant,
  onCopyLink,
  onEditTenant,
  onToggleStatus,
  onDeleteTenant,
}: SuperAdminTenantsTabProps) {
  const filteredTenants = tenants.filter((t) => {
    if (statusFilter !== 'all' && t.status !== statusFilter) return false;
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      t.name.toLowerCase().includes(q) ||
      t.tenantId.toLowerCase().includes(q) ||
      t.shortCode.toLowerCase().includes(q) ||
      t.adminEmail.toLowerCase().includes(q) ||
      (t.institution || '').toLowerCase().includes(q)
    );
  });

  const activeCount = tenants.filter((t) => t.status === 'active').length;
  const totalUsers = Object.values(tenantStats).reduce((s, x) => s + x.users, 0);
  const totalEvents = Object.values(tenantStats).reduce((s, x) => s + x.events, 0);

  return (
    <div className="space-y-5">
      {/* KPI Bento Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Organizations" value={tenants.length} tone="accent" />
        <StatCard label="Active Portals" value={activeCount} tone="success" />
        <StatCard label="Fleet Users" value={totalUsers} tone="info" />
        <StatCard label="Total Events" value={totalEvents} tone="neutral" />
      </div>

      {/* Controls Bar */}
      <Card padding="md" className="space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-col sm:flex-row gap-2.5 flex-1">
            <Input
              leftIcon={<Search className="w-4 h-4" />}
              placeholder="Search tenants by name, slug, admin email, or institution…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              containerClassName="flex-1"
            />
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              containerClassName="sm:w-36"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </Select>
          </div>

          <div className="flex items-center gap-2 flex-wrap shrink-0">
            <div className="inline-flex p-0.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-[var(--surface)] text-[var(--text-primary)] shadow-xs'
                    : 'text-[var(--text-muted)]'
                }`}
                aria-label="Grid view"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
                  viewMode === 'table'
                    ? 'bg-[var(--surface)] text-[var(--text-primary)] shadow-xs'
                    : 'text-[var(--text-muted)]'
                }`}
                aria-label="Table view"
              >
                <List className="w-4 h-4" />
              </button>
            </div>

            <Button
              type="button"
              size="sm"
              variant="outline"
              loading={statsLoading}
              leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
              onClick={onRefreshStats}
            >
              Sync Stats
            </Button>

            <Button
              type="button"
              size="sm"
              variant="primary"
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={onOpenCreate}
            >
              Provision Tenant
            </Button>
          </div>
        </div>
      </Card>

      {/* Tenant List */}
      {loading ? (
        <div className="py-12 text-center text-sm text-[var(--text-muted)]">
          Loading organization fleet…
        </div>
      ) : filteredTenants.length === 0 ? (
        <EmptyState
          icon={<Building2 className="w-6 h-6" />}
          title="No matching tenants"
          description="Provision a new campus organization or clear your filter."
          action={
            <Button type="button" size="sm" variant="primary" onClick={onOpenCreate}>
              Provision New Tenant
            </Button>
          }
        />
      ) : viewMode === 'table' ? (
        <DataTable
          data={filteredTenants}
          keyExtractor={(t) => t.tenantId}
          columns={[
            {
              key: 'name',
              header: 'Organization',
              render: (t) => (
                <div>
                  <div className="font-semibold text-[var(--text-primary)]">{t.name}</div>
                  <div className="text-[11px] font-mono text-[var(--text-muted)]">
                    {t.tenantId} · {t.adminEmail}
                  </div>
                </div>
              ),
            },
            {
              key: 'status',
              header: 'Status',
              render: (t) => (
                <Badge variant={t.status === 'active' ? 'success' : 'danger'}>
                  {t.status}
                </Badge>
              ),
            },
            {
              key: 'stats',
              header: 'Users / Events',
              render: (t) => {
                const st = tenantStats[t.tenantId] || {
                  users: 0,
                  events: 0,
                  registrations: 0,
                };
                return (
                  <span className="font-mono text-xs text-[var(--text-secondary)]">
                    {st.users} users · {st.events} events
                  </span>
                );
              },
            },
            {
              key: 'actions',
              header: 'Actions',
              align: 'right',
              render: (t) => (
                <div className="flex items-center justify-end gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="primary"
                    onClick={() => onEnterTenant(t.tenantId)}
                  >
                    Open
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => onEditTenant(t)}
                  >
                    Edit
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    onClick={() => onDeleteTenant(t)}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              ),
            },
          ]}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredTenants.map((tenant) => {
            const st = tenantStats[tenant.tenantId] || {
              users: 0,
              events: 0,
              registrations: 0,
            };
            const theme = tenant.branding?.theme || resolveTenantTheme(tenant.branding);

            return (
              <Card
                key={tenant.tenantId}
                padding="none"
                className="overflow-hidden flex flex-col justify-between"
              >
                {/* Theme Top Strip */}
                <div
                  className="px-4 py-3 flex items-center justify-between gap-2 border-b border-[var(--border-subtle)]"
                  style={{
                    backgroundColor: theme.heroBg,
                    color: theme.heroFg,
                  }}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="px-2 py-0.5 rounded-lg bg-black/25 backdrop-blur-xs font-mono text-xs font-bold shrink-0">
                      {tenant.shortCode}
                    </span>
                    <span className="font-display font-bold text-sm truncate">
                      {tenant.name}
                    </span>
                  </div>
                  <Badge variant={tenant.status === 'active' ? 'success' : 'danger'}>
                    {tenant.status}
                  </Badge>
                </div>

                {/* Body */}
                <div className="p-4 space-y-3 flex-1">
                  <div className="space-y-1 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[var(--text-muted)]">Slug:</span>
                      <span className="font-mono font-semibold text-[var(--text-primary)]">
                        {tenant.tenantId}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[var(--text-muted)]">Admin:</span>
                      <span className="font-mono text-[var(--text-secondary)] truncate max-w-[190px]">
                        {tenant.adminEmail}
                      </span>
                    </div>
                    {tenant.institution && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[var(--text-muted)]">Campus:</span>
                        <span className="text-[var(--text-secondary)] truncate max-w-[190px]">
                          {tenant.institution}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[var(--border-subtle)] text-center">
                    <div className="p-2 rounded-xl bg-[var(--surface-subtle)]">
                      <div className="text-sm font-display font-bold text-[var(--text-primary)]">
                        {st.users}
                      </div>
                      <div className="text-[10px] font-mono text-[var(--text-muted)]">Users</div>
                    </div>
                    <div className="p-2 rounded-xl bg-[var(--surface-subtle)]">
                      <div className="text-sm font-display font-bold text-[var(--accent)]">
                        {st.events}
                      </div>
                      <div className="text-[10px] font-mono text-[var(--text-muted)]">Events</div>
                    </div>
                    <div className="p-2 rounded-xl bg-[var(--surface-subtle)]">
                      <div className="text-sm font-display font-bold text-[var(--success)]">
                        {st.registrations}
                      </div>
                      <div className="text-[10px] font-mono text-[var(--text-muted)]">Passes</div>
                    </div>
                  </div>
                </div>

                {/* Footer Actions */}
                <div className="px-4 py-3 bg-[var(--surface-subtle)] border-t border-[var(--border-subtle)] flex items-center justify-between gap-1.5 flex-wrap">
                  <Button
                    type="button"
                    size="sm"
                    variant="primary"
                    rightIcon={<ExternalLink className="w-3.5 h-3.5" />}
                    onClick={() => onEnterTenant(tenant.tenantId)}
                  >
                    Enter Portal
                  </Button>

                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      title="Copy invite link"
                      onClick={() => onCopyLink(tenant.tenantId)}
                    >
                      {copiedTenantId === tenant.tenantId ? (
                        <Check className="w-3.5 h-3.5 text-[var(--success)]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      title="Edit tenant"
                      onClick={() => onEditTenant(tenant)}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      title={
                        tenant.status === 'active'
                          ? 'Deactivate tenant'
                          : 'Activate tenant'
                      }
                      onClick={() => onToggleStatus(tenant)}
                    >
                      {tenant.status === 'active' ? (
                        <PowerOff className="w-3.5 h-3.5 text-[var(--warning)]" />
                      ) : (
                        <Power className="w-3.5 h-3.5 text-[var(--success)]" />
                      )}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      title="Archive & Delete tenant"
                      onClick={() => onDeleteTenant(tenant)}
                    >
                      <Trash2 className="w-3.5 h-3.5 text-[var(--danger)]" />
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
