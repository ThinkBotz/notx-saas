import React from 'react';
import {
  Search,
  Inbox,
  MessageSquare,
  Send,
  Clock,
  User,
  CheckCircle2,
} from 'lucide-react';
import { SupportTicket, TicketStatus } from '../../types';
import { Card, Badge, Button, Input, Select, Textarea, EmptyState } from '../ui';

export interface AdminSupportTicketsTabProps {
  filteredTickets: SupportTicket[];
  selectedTicket: SupportTicket | null;
  selectedTicketId: string | null;
  setSelectedTicketId: (id: string | null) => void;
  ticketSearch: string;
  setTicketSearch: (v: string) => void;
  ticketStatusFilter: 'all' | 'open' | 'resolved';
  setTicketStatusFilter: (v: 'all' | 'open' | 'resolved') => void;
  ticketReplyText: string;
  setTicketReplyText: (v: string) => void;
  isSendingTicketReply: boolean;
  isUpdatingTicketStatus: boolean;
  onSendReply: (e: React.FormEvent) => void;
  onUpdateStatus: (ticketId: string, newStatus: TicketStatus) => void;
}

const getTicketStatusBadge = (status: TicketStatus) => {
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

export default function AdminSupportTicketsTab({
  filteredTickets,
  selectedTicket,
  selectedTicketId,
  setSelectedTicketId,
  ticketSearch,
  setTicketSearch,
  ticketStatusFilter,
  setTicketStatusFilter,
  ticketReplyText,
  setTicketReplyText,
  isSendingTicketReply,
  isUpdatingTicketStatus,
  onSendReply,
  onUpdateStatus,
}: AdminSupportTicketsTabProps) {
  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-2.5">
        <Input
          leftIcon={<Search className="w-4 h-4" />}
          placeholder="Search tickets by subject, ID, student name, or roll…"
          value={ticketSearch}
          onChange={(e) => setTicketSearch(e.target.value)}
          containerClassName="flex-1"
        />
        <div className="flex items-center gap-1.5">
          {(['all', 'open', 'resolved'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setTicketStatusFilter(st)}
              className={`px-3 py-2 rounded-xl text-xs font-medium border capitalize cursor-pointer transition-colors ${
                ticketStatusFilter === st
                  ? 'bg-[var(--accent)] text-[var(--accent-contrast)] border-transparent font-semibold'
                  : 'bg-[var(--surface)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {filteredTickets.length === 0 ? (
        <EmptyState
          icon={<Inbox className="w-5 h-5" />}
          title="No matching support tickets"
          description="Student queries and department requests will appear here."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Ticket List (5 cols) */}
          <div className="lg:col-span-5 space-y-2 max-h-[540px] overflow-y-auto pr-1">
            {filteredTickets.map((t) => {
              const selected = selectedTicketId === t.id;
              const badge = getTicketStatusBadge(t.status);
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
                      {t.unreadByAdmin && <Badge variant="danger">New</Badge>}
                      <Badge variant={badge.variant}>{badge.label}</Badge>
                    </div>
                  </div>
                  <h4 className="text-sm font-semibold text-[var(--text-primary)] truncate">
                    {t.subject}
                  </h4>
                  <div className="flex items-center justify-between text-[11px] font-mono text-[var(--text-muted)]">
                    <span className="truncate">
                      {t.userName} ({t.userRoll || 'Student'})
                    </span>
                    <span className="shrink-0">
                      {new Date(t.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </Card>
              );
            })}
          </div>

          {/* Ticket Conversation Thread (7 cols) */}
          <div className="lg:col-span-7">
            {!selectedTicket ? (
              <EmptyState
                icon={<MessageSquare className="w-6 h-6" />}
                title="Select a Support Ticket"
                description="Choose a student ticket on the left to inspect its thread and send an official reply."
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
                      <Badge variant="neutral">{selectedTicket.category}</Badge>
                      <Badge variant={getTicketStatusBadge(selectedTicket.status).variant}>
                        {getTicketStatusBadge(selectedTicket.status).label}
                      </Badge>
                    </div>
                    <h4 className="text-base font-display font-bold text-[var(--text-primary)]">
                      {selectedTicket.subject}
                    </h4>
                    <p className="text-xs font-mono text-[var(--text-muted)] flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5" />
                      <span>
                        {selectedTicket.userName} ({selectedTicket.userRoll || selectedTicket.userEmail})
                      </span>
                    </p>
                  </div>

                  <Select
                    value={selectedTicket.status}
                    disabled={isUpdatingTicketStatus}
                    onChange={(e) =>
                      onUpdateStatus(selectedTicket.id, e.target.value as TicketStatus)
                    }
                    containerClassName="sm:w-40 shrink-0"
                  >
                    <option value="open">Open</option>
                    <option value="in_progress">In Progress</option>
                    <option value="resolved">Resolved</option>
                    <option value="closed">Closed</option>
                  </Select>
                </div>

                {/* Original Message */}
                <div className="p-3.5 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-mono text-[var(--text-muted)]">
                    <span>Original Query</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(selectedTicket.createdAt).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-[var(--text-primary)] whitespace-pre-wrap leading-relaxed">
                    {selectedTicket.message}
                  </p>
                </div>

                {/* Conversation */}
                <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                  {(selectedTicket.replies || []).length === 0 ? (
                    <p className="text-xs text-[var(--text-muted)] text-center py-4">
                      No replies sent yet.
                    </p>
                  ) : (
                    selectedTicket.replies?.map((rep) => {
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
                          <div className="flex items-center justify-between gap-2 text-[11px] font-mono flex-wrap">
                            <span className="font-semibold text-[var(--text-primary)]">
                              {rep.senderName}{' '}
                              <span className="text-[var(--text-muted)]">
                                ({isStaff ? 'Staff' : 'Student'})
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
                    })
                  )}
                </div>

                {/* Reply Form */}
                <form onSubmit={onSendReply} className="pt-3 border-t border-[var(--border-subtle)] space-y-2.5">
                  <Textarea
                    rows={2}
                    placeholder="Write official response or resolution details…"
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
