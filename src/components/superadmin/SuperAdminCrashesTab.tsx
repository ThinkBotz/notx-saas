import React from 'react';
import {
  Flame,
  CheckCheck,
  Search,
  Trash2,
  Eye,
  Copy,
  Check,
  Activity,
  CheckCircle2,
} from 'lucide-react';
import { SystemLogEntry, SystemLogLevel, Tenant } from '../../types';
import { Card, StatCard, Badge, Button, Input, Select, EmptyState } from '../ui';

export interface SuperAdminCrashesTabProps {
  systemLogs: SystemLogEntry[];
  filteredSystemLogs: SystemLogEntry[];
  unresolvedCrashesCount: number;
  logsLoading: boolean;
  tenants: Tenant[];
  logSearch: string;
  setLogSearch: (v: string) => void;
  logLevelFilter: 'all' | SystemLogLevel;
  setLogLevelFilter: (v: 'all' | SystemLogLevel) => void;
  logCategoryFilter: string;
  setLogCategoryFilter: (v: string) => void;
  logStatusFilter: 'all' | 'unresolved' | 'resolved';
  setLogStatusFilter: (v: 'all' | 'unresolved' | 'resolved') => void;
  logTenantFilter: string;
  setLogTenantFilter: (v: string) => void;
  isPurgingLogs: boolean;
  copiedLogId: string | null;
  onTriggerDiagnosticPing: () => void;
  onPurgeLogs: (days: number) => void;
  onToggleResolveLog: (log: SystemLogEntry) => void;
  onCopyLogReport: (log: SystemLogEntry) => void;
  onInspectLog: (log: SystemLogEntry) => void;
}

export default function SuperAdminCrashesTab({
  systemLogs,
  filteredSystemLogs,
  unresolvedCrashesCount,
  logsLoading,
  tenants,
  logSearch,
  setLogSearch,
  logLevelFilter,
  setLogLevelFilter,
  logCategoryFilter,
  setLogCategoryFilter,
  logStatusFilter,
  setLogStatusFilter,
  logTenantFilter,
  setLogTenantFilter,
  isPurgingLogs,
  copiedLogId,
  onTriggerDiagnosticPing,
  onPurgeLogs,
  onToggleResolveLog,
  onCopyLogReport,
  onInspectLog,
}: SuperAdminCrashesTabProps) {
  const resolvedCount = systemLogs.filter((l) => l.resolved).length;

  return (
    <div className="space-y-5">
      {/* KPI Header */}
      <Card padding="md" className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="space-y-1">
            <Badge variant="danger" icon={<Flame className="w-3 h-3" />}>
              Continuous Telemetry Shield
            </Badge>
            <h3 className="text-lg font-display font-bold text-[var(--text-primary)]">
              System Diagnostics & Crash Reports
            </h3>
            <p className="text-xs text-[var(--text-secondary)]">
              Captures React error boundaries, unhandled rejections, and runtime exceptions across tenants.
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap shrink-0">
            <Button
              type="button"
              size="sm"
              variant="outline"
              leftIcon={<Activity className="w-3.5 h-3.5" />}
              onClick={onTriggerDiagnosticPing}
            >
              Diagnostic Ping
            </Button>
            <Button
              type="button"
              size="sm"
              variant="destructive"
              loading={isPurgingLogs}
              leftIcon={<Trash2 className="w-3.5 h-3.5" />}
              onClick={() => onPurgeLogs(30)}
            >
              Purge &gt;30d
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <StatCard label="Total Logs" value={systemLogs.length} tone="neutral" />
          <StatCard label="Unresolved" value={unresolvedCrashesCount} tone="warning" />
          <StatCard label="Resolved" value={resolvedCount} tone="success" />
        </div>
      </Card>

      {/* Filters */}
      <Card padding="md">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          <Input
            leftIcon={<Search className="w-4 h-4" />}
            placeholder="Search error message, URL, or user…"
            value={logSearch}
            onChange={(e) => setLogSearch(e.target.value)}
            containerClassName="sm:col-span-2 lg:col-span-2"
          />
          <Select
            value={logLevelFilter}
            onChange={(e) => setLogLevelFilter(e.target.value as any)}
          >
            <option value="all">All Levels</option>
            <option value="error">Error</option>
            <option value="warn">Warning</option>
            <option value="info">Info</option>
          </Select>
          <Select
            value={logStatusFilter}
            onChange={(e) => setLogStatusFilter(e.target.value as any)}
          >
            <option value="all">All Statuses</option>
            <option value="unresolved">Unresolved</option>
            <option value="resolved">Resolved</option>
          </Select>
          <Select
            value={logTenantFilter}
            onChange={(e) => setLogTenantFilter(e.target.value)}
          >
            <option value="all">All Tenants</option>
            {tenants.map((t) => (
              <option key={t.tenantId} value={t.tenantId}>
                {t.name}
              </option>
            ))}
          </Select>
        </div>
      </Card>

      {/* Logs Feed */}
      {logsLoading ? (
        <div className="py-12 text-center text-sm text-[var(--text-muted)]">
          Loading telemetry stream…
        </div>
      ) : filteredSystemLogs.length === 0 ? (
        <EmptyState
          icon={<CheckCheck className="w-6 h-6 text-[var(--success)]" />}
          title={
            systemLogs.length === 0
              ? 'Zero Crashes Detected'
              : 'No Logs Match Filters'
          }
          description={
            systemLogs.length === 0
              ? 'Runtime health is clean across all portals.'
              : 'Reset filters to inspect all captured telemetry entries.'
          }
          action={
            systemLogs.length > 0 && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setLogSearch('');
                  setLogLevelFilter('all');
                  setLogCategoryFilter('all');
                  setLogStatusFilter('all');
                  setLogTenantFilter('all');
                }}
              >
                Reset Filters
              </Button>
            )
          }
        />
      ) : (
        <div className="space-y-2.5">
          {filteredSystemLogs.map((log) => {
            const isError =
              log.level === 'error' || log.category === 'react_crash';
            const isWarn = log.level === 'warn';

            return (
              <Card
                key={log.logId}
                padding="md"
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-1 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant={isError ? 'danger' : isWarn ? 'warning' : 'info'}>
                      {log.level}
                    </Badge>
                    <Badge variant="neutral">{log.category}</Badge>
                    <Badge variant={log.resolved ? 'success' : 'warning'}>
                      {log.resolved ? 'Resolved' : 'Unresolved'}
                    </Badge>
                    {(log.hitCount || 1) > 1 && (
                      <Badge variant="neutral">×{log.hitCount}</Badge>
                    )}
                  </div>
                  <h4 className="text-sm font-mono font-semibold text-[var(--text-primary)] break-words">
                    {log.errorName ? `${log.errorName}: ` : ''}
                    {log.message}
                  </h4>
                  <p className="text-[11px] font-mono text-[var(--text-muted)]">
                    {log.context?.tenantId || 'global'} ·{' '}
                    {log.context?.userEmail || 'Anonymous'} ·{' '}
                    {new Date(log.timestamp).toLocaleString()}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap shrink-0">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    leftIcon={<Eye className="w-3.5 h-3.5" />}
                    onClick={() => onInspectLog(log)}
                  >
                    Inspect
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    leftIcon={
                      copiedLogId === log.logId ? (
                        <Check className="w-3.5 h-3.5 text-[var(--success)]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )
                    }
                    onClick={() => onCopyLogReport(log)}
                  >
                    {copiedLogId === log.logId ? 'Copied' : 'Copy'}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant={log.resolved ? 'secondary' : 'primary'}
                    leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                    onClick={() => onToggleResolveLog(log)}
                  >
                    {log.resolved ? 'Reopen' : 'Resolve'}
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
