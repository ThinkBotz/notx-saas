import React from 'react';
import { History, Download, Search, ChevronDown, ChevronUp } from 'lucide-react';
import { AuditLogEntry, Tenant } from '../../types';
import { Card, StatCard, Badge, Button, Input, Select, EmptyState } from '../ui';

export interface SuperAdminAuditTabProps {
  auditLogs: AuditLogEntry[];
  filteredAuditLogs: AuditLogEntry[];
  auditLoading: boolean;
  tenants: Tenant[];
  auditMetrics: {
    total: number;
    critical: number;
    warning: number;
    info: number;
  };
  auditSearch: string;
  setAuditSearch: (v: string) => void;
  auditTenantFilter: string;
  setAuditTenantFilter: (v: string) => void;
  auditSeverityFilter: 'all' | 'critical' | 'warning' | 'info';
  setAuditSeverityFilter: (v: 'all' | 'critical' | 'warning' | 'info') => void;
  auditCategoryFilter: string;
  setAuditCategoryFilter: (v: string) => void;
  expandedLogId: string | null;
  setExpandedLogId: (id: string | null) => void;
  onExportCSV: () => void;
}

export default function SuperAdminAuditTab({
  filteredAuditLogs,
  auditLoading,
  tenants,
  auditMetrics,
  auditSearch,
  setAuditSearch,
  auditTenantFilter,
  setAuditTenantFilter,
  auditSeverityFilter,
  setAuditSeverityFilter,
  auditCategoryFilter,
  setAuditCategoryFilter,
  expandedLogId,
  setExpandedLogId,
  onExportCSV,
}: SuperAdminAuditTabProps) {
  return (
    <div className="space-y-5">
      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Total Entries" value={auditMetrics.total} tone="accent" />
        <StatCard label="Critical" value={auditMetrics.critical} tone="warning" />
        <StatCard label="Warnings" value={auditMetrics.warning} tone="warning" />
        <StatCard label="Info" value={auditMetrics.info} tone="info" />
      </div>

      {/* Filters */}
      <Card padding="md" className="space-y-3">
        <div className="flex flex-col lg:flex-row gap-2.5">
          <Input
            leftIcon={<Search className="w-4 h-4" />}
            placeholder="Search action, actor email, entity, or details…"
            value={auditSearch}
            onChange={(e) => setAuditSearch(e.target.value)}
            containerClassName="flex-1"
          />
          <Select
            value={auditTenantFilter}
            onChange={(e) => setAuditTenantFilter(e.target.value)}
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
            value={auditSeverityFilter}
            onChange={(e) => setAuditSeverityFilter(e.target.value as any)}
            containerClassName="lg:w-36"
          >
            <option value="all">All Severities</option>
            <option value="critical">Critical</option>
            <option value="warning">Warning</option>
            <option value="info">Info</option>
          </Select>
          <Select
            value={auditCategoryFilter}
            onChange={(e) => setAuditCategoryFilter(e.target.value)}
            containerClassName="lg:w-36"
          >
            <option value="all">All Actions</option>
            <option value="tenant">Tenant Ops</option>
            <option value="event">Event Ops</option>
            <option value="user">User Ops</option>
            <option value="cert">Certificates</option>
          </Select>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            leftIcon={<Download className="w-4 h-4" />}
            onClick={onExportCSV}
            className="shrink-0"
          >
            Export CSV
          </Button>
        </div>
      </Card>

      {/* Logs Feed */}
      {auditLoading ? (
        <div className="py-12 text-center text-sm text-[var(--text-muted)]">
          Loading immutable audit trail…
        </div>
      ) : filteredAuditLogs.length === 0 ? (
        <EmptyState
          icon={<History className="w-6 h-6" />}
          title="No audit events match"
          description="Try broadening your severity, tenant, or search filters."
        />
      ) : (
        <div className="space-y-2">
          {filteredAuditLogs.map((log) => {
            const expanded = expandedLogId === log.logId;
            return (
              <Card key={log.logId} padding="sm" className="space-y-2">
                <div
                  onClick={() => setExpandedLogId(expanded ? null : log.logId)}
                  className="flex items-start justify-between gap-3 cursor-pointer"
                >
                  <div className="min-w-0 space-y-1 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge
                        variant={
                          log.severity === 'critical'
                            ? 'danger'
                            : log.severity === 'warning'
                            ? 'warning'
                            : 'info'
                        }
                      >
                        {log.severity}
                      </Badge>
                      <span className="font-mono text-xs font-semibold text-[var(--text-primary)]">
                        {log.action}
                      </span>
                      <Badge variant="neutral">{log.tenantId}</Badge>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)]">{log.details}</p>
                    <p className="text-[11px] font-mono text-[var(--text-muted)]">
                      {log.actor?.email || 'system'} ·{' '}
                      {new Date(log.timestamp).toLocaleString()}
                    </p>
                  </div>

                  {expanded ? (
                    <ChevronUp className="w-4 h-4 text-[var(--accent)] shrink-0 mt-1" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[var(--text-muted)] shrink-0 mt-1" />
                  )}
                </div>

                {expanded && (
                  <div className="pt-2 border-t border-[var(--border-subtle)] text-[11px] font-mono space-y-1.5">
                    <div className="flex flex-wrap gap-3 text-[var(--text-secondary)]">
                      <span>Log ID: {log.logId}</span>
                      <span>Entity: {log.entityType}</span>
                      {log.entityName && <span>Target: {log.entityName}</span>}
                    </div>
                    {log.metadata && (
                      <pre className="p-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] overflow-x-auto text-[11px]">
                        {JSON.stringify(log.metadata, null, 2)}
                      </pre>
                    )}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
