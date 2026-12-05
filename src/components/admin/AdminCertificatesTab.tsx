import React from 'react';
import {
  Award,
  ShieldCheck,
  PlusCircle,
  RefreshCw,
  SlidersHorizontal,
  Search,
  Copy,
  Check,
  Eye,
  Users,
  Trash2,
  Zap,
  Lock,
  ChevronDown,
  ChevronRight,
} from 'lucide-react';
import { DepartmentEvent, EventRegistration, IssuedCertificate } from '../../types';
import { Card, StatCard, Badge, Button, Input, Select, EmptyState } from '../ui';

export interface AdminCertificatesTabProps {
  events: DepartmentEvent[];
  registrations: EventRegistration[];
  dbCertificates: IssuedCertificate[];
  isCertificatesEnabled: boolean;
  isSyncingCerts: boolean;
  certSubTab: 'batch' | 'db' | 'template';
  setCertSubTab: (t: 'batch' | 'db' | 'template') => void;
  certEventFilter: string;
  setCertEventFilter: (v: string) => void;
  certSearch: string;
  setCertSearch: (v: string) => void;
  copiedCertId: string | null;
  batchEventStatusFilter: 'all' | 'pending' | 'completed';
  setBatchEventStatusFilter: (v: 'all' | 'pending' | 'completed') => void;
  batchEventSearch: string;
  setBatchEventSearch: (v: string) => void;
  expandedEventId: string | null;
  setExpandedEventId: (id: string | null) => void;
  selectedParticipantsMap: Record<string, string[]>;
  isGeneratingBatchEventId: string | null;
  participantSearchMap: Record<string, string>;
  setParticipantSearchMap: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  onSyncCertificates: () => void;
  onOpenVerifyModal: () => void;
  onOpenManualIssueModal: () => void;
  onOpenTemplateStudio: () => void;
  onToggleCertificatesEnabled: () => void;
  onGenerateBatch: (eventId: string, specificStudentIds?: string[]) => void;
  onRevokeBatch: (eventId: string, specificStudentIds?: string[]) => void;
  onToggleParticipantSelect: (eventId: string, studentId: string) => void;
  onSelectAllParticipants: (eventId: string, studentIds: string[]) => void;
  onCopyCertId: (id: string, e: React.MouseEvent) => void;
  onPreviewCert: (cert: IssuedCertificate) => void;
  onOpenPeersModal: (ev: DepartmentEvent) => void;
  onDeleteCert: (certId: string) => void;
}

export default function AdminCertificatesTab({
  events,
  registrations,
  dbCertificates,
  isCertificatesEnabled,
  isSyncingCerts,
  certSubTab,
  setCertSubTab,
  certEventFilter,
  setCertEventFilter,
  certSearch,
  setCertSearch,
  copiedCertId,
  batchEventStatusFilter,
  setBatchEventStatusFilter,
  batchEventSearch,
  setBatchEventSearch,
  expandedEventId,
  setExpandedEventId,
  selectedParticipantsMap,
  isGeneratingBatchEventId,
  participantSearchMap,
  setParticipantSearchMap,
  onSyncCertificates,
  onOpenVerifyModal,
  onOpenManualIssueModal,
  onOpenTemplateStudio,
  onToggleCertificatesEnabled,
  onGenerateBatch,
  onRevokeBatch,
  onToggleParticipantSelect,
  onSelectAllParticipants,
  onCopyCertId,
  onPreviewCert,
  onOpenPeersModal,
  onDeleteCert,
}: AdminCertificatesTabProps) {
  const filteredBatchEvents = events.filter((ev) => {
    const q = batchEventSearch.toLowerCase().trim();
    if (q && !ev.title.toLowerCase().includes(q) && !ev.date.toLowerCase().includes(q)) {
      return false;
    }
    const attendees = registrations.filter(
      (r) => r.eventId === ev.eventId && r.status === 'Attended'
    );
    const issuedForEv = dbCertificates.filter(
      (c) => c.eventId === ev.eventId && c.status !== 'Revoked'
    );
    const hasPending = attendees.some(
      (att) =>
        !issuedForEv.some(
          (c) =>
            c.studentId === att.studentId ||
            (att.rollNumber && c.rollNumber.toUpperCase() === att.rollNumber.toUpperCase())
        )
    );
    if (batchEventStatusFilter === 'pending') return attendees.length > 0 && hasPending;
    if (batchEventStatusFilter === 'completed') return attendees.length > 0 && !hasPending;
    return true;
  });

  const filteredCerts = dbCertificates.filter((cert) => {
    if (certEventFilter !== 'all' && cert.eventId !== certEventFilter) return false;
    const q = certSearch.toLowerCase().trim();
    if (!q) return true;
    return (
      (cert.studentName || '').toLowerCase().includes(q) ||
      (cert.rollNumber || '').toLowerCase().includes(q) ||
      (cert.certificateId || '').toLowerCase().includes(q) ||
      (cert.eventTitle || '').toLowerCase().includes(q)
    );
  });

  const activeCertsCount = dbCertificates.filter((c) => c.status !== 'Revoked').length;

  return (
    <div className="space-y-5">
      {/* Header + Quick Actions */}
      <Card padding="md" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base font-display font-bold text-[var(--text-primary)]">
                Certificate Console
              </h3>
              <Badge variant={isCertificatesEnabled ? 'success' : 'warning'}>
                {isCertificatesEnabled ? 'Student Access Active' : 'Paused'}
              </Badge>
            </div>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Batch-issue credentials, verify institutional IDs, and customize certificate templates.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              leftIcon={<ShieldCheck className="w-3.5 h-3.5" />}
              onClick={onOpenVerifyModal}
            >
              Verify ID
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              leftIcon={<PlusCircle className="w-3.5 h-3.5" />}
              onClick={onOpenManualIssueModal}
            >
              Issue Custom
            </Button>
            <Button
              type="button"
              size="sm"
              variant="primary"
              loading={isSyncingCerts}
              leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
              onClick={onSyncCertificates}
            >
              Sync Attended
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          <StatCard label="Issued Credentials" value={activeCertsCount} tone="success" />
          <StatCard label="Events Tracked" value={events.length} tone="accent" />
          <StatCard
            label="Status"
            value={isCertificatesEnabled ? 'Live' : 'Paused'}
            tone={isCertificatesEnabled ? 'info' : 'warning'}
            className="col-span-2 sm:col-span-1"
          />
        </div>

        {/* Sub-tab Switcher */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-[var(--border-subtle)]">
          {[
            { id: 'batch', label: 'Batch Generation' },
            { id: 'db', label: `Registry (${dbCertificates.length})` },
            { id: 'template', label: 'Template & Visibility' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCertSubTab(tab.id as any)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium border cursor-pointer transition-colors ${
                certSubTab === tab.id
                  ? 'bg-[var(--accent)] text-[var(--accent-contrast)] border-transparent font-semibold'
                  : 'bg-[var(--surface-subtle)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </Card>

      {certSubTab === 'batch' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <Input
              leftIcon={<Search className="w-4 h-4" />}
              placeholder="Search events for batch generation…"
              value={batchEventSearch}
              onChange={(e) => setBatchEventSearch(e.target.value)}
              containerClassName="flex-1"
            />
            <Select
              value={batchEventStatusFilter}
              onChange={(e) => setBatchEventStatusFilter(e.target.value as any)}
              containerClassName="sm:w-44"
            >
              <option value="all">All Events</option>
              <option value="pending">Pending Issuance</option>
              <option value="completed">Completed</option>
            </Select>
          </div>

          {filteredBatchEvents.length === 0 ? (
            <EmptyState
              icon={<Award className="w-5 h-5" />}
              title="No matching events"
              description="Try another filter or event search term."
            />
          ) : (
            <div className="space-y-3">
              {filteredBatchEvents.map((ev) => {
                const attendees = registrations.filter(
                  (r) => r.eventId === ev.eventId && r.status === 'Attended'
                );
                const issuedForEv = dbCertificates.filter(
                  (c) => c.eventId === ev.eventId && c.status !== 'Revoked'
                );
                const isExpanded = expandedEventId === ev.eventId;
                const selectedIds = selectedParticipantsMap[ev.eventId] || [];
                const pSearch = (participantSearchMap[ev.eventId] || '').toLowerCase();
                const visibleAttendees = attendees.filter(
                  (a) =>
                    !pSearch ||
                    a.studentName.toLowerCase().includes(pSearch) ||
                    (a.rollNumber || '').toLowerCase().includes(pSearch)
                );

                return (
                  <Card key={ev.eventId} padding="md" className="space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedEventId(isExpanded ? null : ev.eventId)
                        }
                        className="flex items-start gap-2.5 text-left min-w-0 cursor-pointer"
                      >
                        {isExpanded ? (
                          <ChevronDown className="w-4 h-4 text-[var(--accent)] mt-0.5 shrink-0" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-[var(--text-muted)] mt-0.5 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <h4 className="text-sm font-semibold text-[var(--text-primary)] truncate">
                            {ev.title}
                          </h4>
                          <p className="text-xs font-mono text-[var(--text-muted)]">
                            {ev.date} · {attendees.length} Attended · {issuedForEv.length} Issued
                          </p>
                        </div>
                      </button>

                      <div className="flex items-center gap-2 flex-wrap shrink-0">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          leftIcon={<Users className="w-3.5 h-3.5" />}
                          onClick={() => onOpenPeersModal(ev)}
                        >
                          Recipients
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="primary"
                          loading={isGeneratingBatchEventId === ev.eventId}
                          disabled={attendees.length === 0}
                          leftIcon={<Zap className="w-3.5 h-3.5" />}
                          onClick={() =>
                            onGenerateBatch(
                              ev.eventId,
                              selectedIds.length > 0 ? selectedIds : undefined
                            )
                          }
                        >
                          {selectedIds.length > 0
                            ? `Issue (${selectedIds.length})`
                            : 'Issue Batch'}
                        </Button>
                        {issuedForEv.length > 0 && (
                          <Button
                            type="button"
                            size="sm"
                            variant="destructive"
                            leftIcon={<Lock className="w-3.5 h-3.5" />}
                            onClick={() =>
                              onRevokeBatch(
                                ev.eventId,
                                selectedIds.length > 0 ? selectedIds : undefined
                              )
                            }
                          >
                            Revoke
                          </Button>
                        )}
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2.5">
                        <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
                          <Input
                            placeholder="Filter attended students…"
                            value={participantSearchMap[ev.eventId] || ''}
                            onChange={(e) =>
                              setParticipantSearchMap((prev) => ({
                                ...prev,
                                [ev.eventId]: e.target.value,
                              }))
                            }
                            containerClassName="flex-1"
                          />
                          {attendees.length > 0 && (
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() =>
                                onSelectAllParticipants(
                                  ev.eventId,
                                  attendees.map((a) => a.studentId)
                                )
                              }
                            >
                              {selectedIds.length === attendees.length
                                ? 'Clear Selection'
                                : 'Select All Attended'}
                            </Button>
                          )}
                        </div>

                        {visibleAttendees.length === 0 ? (
                          <p className="text-xs text-[var(--text-muted)] text-center py-4">
                            No attended students found for this event.
                          </p>
                        ) : (
                          <div className="space-y-1.5 max-h-60 overflow-y-auto">
                            {visibleAttendees.map((att) => {
                              const cert = issuedForEv.find(
                                (c) =>
                                  c.studentId === att.studentId ||
                                  (att.rollNumber &&
                                    c.rollNumber.toUpperCase() === att.rollNumber.toUpperCase())
                              );
                              const isChecked = selectedIds.includes(att.studentId);

                              return (
                                <label
                                  key={att.registrationId}
                                  className="p-2.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] flex items-center justify-between gap-2 cursor-pointer text-xs"
                                >
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <input
                                      type="checkbox"
                                      checked={isChecked}
                                      onChange={() =>
                                        onToggleParticipantSelect(ev.eventId, att.studentId)
                                      }
                                      className="rounded accent-[var(--accent)]"
                                    />
                                    <div className="min-w-0">
                                      <span className="font-semibold text-[var(--text-primary)] truncate block">
                                        {att.studentName}
                                      </span>
                                      <span className="text-[11px] font-mono text-[var(--text-muted)]">
                                        {att.rollNumber}
                                      </span>
                                    </div>
                                  </div>

                                  <Badge variant={cert ? 'success' : 'warning'}>
                                    {cert ? cert.certificateId : 'Pending'}
                                  </Badge>
                                </label>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}

      {certSubTab === 'db' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <Input
              leftIcon={<Search className="w-4 h-4" />}
              placeholder="Search certificate ID, student name, or roll number…"
              value={certSearch}
              onChange={(e) => setCertSearch(e.target.value)}
              containerClassName="flex-1"
            />
            <Select
              value={certEventFilter}
              onChange={(e) => setCertEventFilter(e.target.value)}
              containerClassName="sm:w-52"
            >
              <option value="all">All Events</option>
              {events.map((ev) => (
                <option key={ev.eventId} value={ev.eventId}>
                  {ev.title}
                </option>
              ))}
            </Select>
          </div>

          {filteredCerts.length === 0 ? (
            <EmptyState
              icon={<Award className="w-5 h-5" />}
              title="No certificates found"
              description="Adjust your search or issue batch certificates from attended participants."
            />
          ) : (
            <div className="space-y-2.5">
              {filteredCerts.map((cert) => (
                <Card
                  key={cert.certificateId}
                  padding="sm"
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-[var(--text-primary)] truncate">
                        {cert.studentName}
                      </span>
                      <Badge variant="neutral">{cert.rollNumber}</Badge>
                      <Badge variant={cert.status === 'Revoked' ? 'danger' : 'success'}>
                        {cert.status || 'Issued'}
                      </Badge>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] truncate">
                      {cert.eventTitle} · {cert.eventDate}
                    </p>
                    <button
                      type="button"
                      onClick={(e) => onCopyCertId(cert.certificateId, e)}
                      className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[var(--accent)] cursor-pointer"
                    >
                      <span>{cert.certificateId}</span>
                      {copiedCertId === cert.certificateId ? (
                        <Check className="w-3 h-3 text-[var(--success)]" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      leftIcon={<Eye className="w-3.5 h-3.5" />}
                      onClick={() => onPreviewCert(cert)}
                    >
                      Preview
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="destructive"
                      onClick={() => onDeleteCert(cert.certificateId)}
                      title="Revoke & Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {certSubTab === 'template' && (
        <Card padding="md" className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                Certificate Template & Global Visibility
              </h4>
              <p className="text-xs text-[var(--text-muted)]">
                Control whether students can view earned certificates and customize branding, seals, and signatories.
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <Button
                type="button"
                size="sm"
                variant={isCertificatesEnabled ? 'outline' : 'secondary'}
                onClick={onToggleCertificatesEnabled}
              >
                {isCertificatesEnabled ? 'Pause Student Viewing' : 'Enable Student Viewing'}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="primary"
                leftIcon={<SlidersHorizontal className="w-3.5 h-3.5" />}
                onClick={onOpenTemplateStudio}
              >
                Open Template Studio
              </Button>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
