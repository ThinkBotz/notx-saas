import React from 'react';
import {
  Search,
  Inbox,
  MessageSquare,
  Send,
  Trash2,
  CheckCircle2,
  User,
} from 'lucide-react';
import { SupportTicket, Tenant, TicketStatus } from '../../types';
import { Card, Badge, Button, Input, Select, Textarea, EmptyState } from '../ui';

export interface SuperAdminTicketsTabProps {
  filteredTickets: SupportTicket[];
  ticketsLoading: boolean;
  tenants: Tenant[];
  selectedTicket: SupportTicket | null;
  selectedTicketId: string | null;
  setSelectedTicketId: (id: string | null) => void;
  ticketSearch: string;
  setTicketSearch: (v: string) => void;
  ticketTenantFilter: string;
  setTicketTenantFilter: (v: string) => void;
  ticketStatusFilter: 'all' | 'open' | 'in_progress' | 'resolved' | 'closed';
  setTicketStatusFilter: (
    v: 'all' | 'open' | 'in_progress' | 'resolved' | 'closed'
  ) => void;
  ticketCategoryFilter: string;
  setTicketCategoryFilter: (v: string) => void;
  ticketReplyText: string;
  setTicketReplyText: (v: string) => void;
  isSendingTicketReply: boolean;
  isUpdatingTicketStatus: boolean;
  onSendReply: (e: React.FormEvent) => void;
  onUpdateStatus: (ticketId: string, newStatus: TicketStatus) => void;
  onDeleteTicket: (ticket: SupportTicket) => void;
}

const getTicketBadge = (status: TicketStatus) => {
  switch (status) {
    case 'open':
      return { variant: 'warning' as const, label: 'Open' };
    case 'in_progress':
      return { variant: 'info' as const, label: 'In Progress' };
    case 'resolved':
      return { variant: 'success' as const, label: 'Resolved' };
    case 'closed':
      return { variant: 'neutral' as const, label: 'Closed' };
  }
};

export default function SuperAdminTicketsTab({
  filteredTickets,
  ticketsLoading,
  tenants,
  selectedTicket,
  selectedTicketId,
  setSelectedTicketId,
  ticketSearch,
  setTicketSearch,
  ticketTenantFilter,
  setTicketTenantFilter,
  ticketStatusFilter,
  setTicketStatusFilter,
  ticketCategoryFilter,
  setTicketCategoryFilter,
  ticketReplyText,
  setTicketReplyText,
  isSendingTicketReply,
  isUpdatingTicketStatus,
  onSendReply,
  onUpdateStatus,
  onDeleteTicket,
}: SuperAdminTicketsTabProps) {
  return (
    <div className="space-y-4">
      <Card padding="md" className="space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <Input
            leftIcon={<Search className="w-4 h-4" />}
            placeholder="Search subject, ID, or user…"
            value={ticketSearch}
            onChange={(e) => setTicketSearch(e.target.value)}
          />
          <Select
            value={ticketTenantFilter}
            onChange={(e) => setTicketTenantFilter(e.target.value)}
          >
            <option value="all">All Tenants</option>
            {tenants.map((t) => (
              <option key={t.tenantId} value={t.tenantId}>
                {t.name}
              </option>
            ))}
          </Select>
          <Select
            value={ticketStatusFilter}
            onChange={(e) => setTicketStatusFilter(e.target.value as any)}
          >
            <option value="all">All Statuses</option>
            <option value="open">Open</option>
            <option value="in_progress">In Progress</option>
            <option value="resolved">Resolved</option>
            <option value="closed">Closed</option>
          </Select>
          <Select
            value={ticketCategoryFilter}
            onChange={(e) => setTicketCategoryFilter(e.target.value)}
          >
            <option value="all">All Categories</option>
            <option value="General">General</option>
            <option value="Academics">Academics</option>
            <option value="Events">Events</option>
            <option value="Grievance">Grievance</option>
          </Select>
        </div>
      </Card>

      {ticketsLoading ? (
        <div className="py-12 text-center text-sm text-[var(--text-muted)]">
          Loading global support tickets…
        </div>
      ) : filteredTickets.length === 0 ? (
        <EmptyState
          icon={<Inbox className="w-6 h-6" />}
          title="No support tickets found"
          description="Global support queries across all organizations appear here."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-5 space-y-2 max-h-[560px] overflow-y-auto pr-1">
            {filteredTickets.map((t) => {
              const selected = selectedTicketId === t.id;
              const badge = getTicketBadge(t.status);
              return (
                <Card
                  key={t.id}
                  padding="sm"
                  variant={selected ? 'default' : 'subtle'}
                  onClick={() => setSelectedTicketId(t.id)}
                  className={`cursor-pointer space-y-1.5 transition-colors ${
                    selected ? 'border-[var(--accent)]' : 'hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs font-mono font-semibold text-[var(--accent)]">
                      #{t.readableId || t.id.slice(0, 8)}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Badge variant="neutral">{t.tenantId}</Badge>
                      {t.unreadByAdmin && <Badge variant="danger">New</Badge>}
                      <Badge variant={badge.variant}>{badge.label}</Badge>
                    </div>
                  </div>
                  <h4 className="text-sm font-semibold text-[var(--text-primary)] truncate">
                    {t.subject}
                  </h4>
                  <p className="text-[11px] font-mono text-[var(--text-muted)] truncate">
                    {t.userName} ({t.userRoll || t.userEmail})
                  </p>
                </Card>
              );
            })}
          </div>

          <div className="lg:col-span-7">
            {!selectedTicket ? (
              <EmptyState
                icon={<MessageSquare className="w-6 h-6" />}
                title="Select a Support Ticket"
                description="Choose any cross-tenant ticket to review details and respond as Super Admin."
                className="py-16"
              />
            ) : (
              <Card padding="md" className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="accent">
                        #{selectedTicket.readableId || selectedTicket.id.slice(0, 8)}
                      </Badge>
                      <Badge variant="neutral">{selectedTicket.tenantId}</Badge>
                      <Badge variant="neutral">{selectedTicket.category}</Badge>
                    </div>
                    <h4 className="text-base font-display font-bold text-[var(--text-primary)]">
                      {selectedTicket.subject}
                    </h4>
                    <p className="text-xs font-mono text-[var(--text-muted)] flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5" />
                      <span>
                        {selectedTicket.userName} ({selectedTicket.userEmail})
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Select
                      value={selectedTicket.status}
                      disabled={isUpdatingTicketStatus}
                      onChange={(e) =>
                        onUpdateStatus(selectedTicket.id, e.target.value as TicketStatus)
                      }
                      containerClassName="w-36"
                    >
                      <option value="open">Open</option>
                      <option value="in_progress">In Progress</option>
                      <option value="resolved">Resolved</option>
                      <option value="closed">Closed</option>
                    </Select>
                    <Button
                      type="button"
                      size="sm"
                      variant="destructive"
                      onClick={() => onDeleteTicket(selectedTicket)}
                      title="Delete Ticket"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] space-y-1.5">
                  <div className="text-[11px] font-mono text-[var(--text-muted)]">
                    Submitted {new Date(selectedTicket.createdAt).toLocaleString()}
                  </div>
                  <p className="text-xs sm:text-sm text-[var(--text-primary)] whitespace-pre-wrap">
                    {selectedTicket.message}
                  </p>
                </div>

                <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                  {(selectedTicket.replies || []).map((rep) => {
                    const isStaff =
                      rep.senderRole === 'admin' ||
                      rep.senderRole === 'president' ||
                      rep.senderRole === 'super_admin' ||
                      rep.senderRole === 'associate';

                    return (
                      <div
                        key={rep.replyId}
                        className={`p-3 rounded-xl border space-y-1 ${
                          isStaff
                            ? 'bg-[var(--accent-soft)]/45 border-[var(--accent)]/30 ml-3 sm:ml-6'
                            : 'bg-[var(--surface-subtle)] border-[var(--border-subtle)]'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[11px] font-mono flex-wrap gap-1">
                          <span className="font-semibold text-[var(--text-primary)]">
                            {rep.senderName}{' '}
                            <span className="text-[var(--text-muted)]">
                              ({rep.senderRole})
                            </span>
                          </span>
                          <span className="text-[var(--text-muted)]">
                            {new Date(rep.createdAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-[var(--text-primary)] whitespace-pre-wrap">
                          {rep.message}
                        </p>
                      </div>
                    );
                  })}
                </div>

                <form
                  onSubmit={onSendReply}
                  className="pt-3 border-t border-[var(--border-subtle)] space-y-2.5"
                >
                  <Textarea
                    rows={2}
                    placeholder="Write official Super Admin response…"
                    value={ticketReplyText}
                    onChange={(e) => setTicketReplyText(e.target.value)}
                  />
                  <div className="flex items-center justify-end gap-2 flex-wrap">
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      disabled={!ticketReplyText.trim() || isSendingTicketReply}
                      leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                      onClick={async () => {
                        if (!ticketReplyText.trim()) return;
                        await onSendReply({ preventDefault: () => {} } as any);
                        onUpdateStatus(selectedTicket.id, 'resolved');
                      }}
                    >
                      Reply & Resolve
                    </Button>
                    <Button
                      type="submit"
                      size="sm"
                      variant="primary"
                      loading={isSendingTicketReply}
                      disabled={!ticketReplyText.trim()}
                      leftIcon={<Send className="w-3.5 h-3.5" />}
                    >
                      Send Reply
                    </Button>
                  </div>
                </form>
              </Card>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
