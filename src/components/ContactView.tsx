import React, { useState, useEffect } from 'react';
import {
  Mail,
  Phone,
  MessageSquare,
  Send,
  CheckCircle2,
  HelpCircle,
  ShieldCheck,
  MapPin,
  Edit3,
  Clock,
  Inbox,
  AlertCircle,
  ChevronRight,
  ChevronDown,
  User,
  Ticket,
} from 'lucide-react';
import {
  UserProfile,
  SupportInfo,
  DEFAULT_SUPPORT_INFO,
  SupportTicket,
  TicketCategory,
  TicketStatus,
} from '../types';
import EditSupportBoxModal from './EditSupportBoxModal';
import {
  createSupportTicket,
  subscribeToUserTickets,
  addTicketReply,
  markTicketRead,
} from '../firebase';
import { Card, Badge, Button, Input, Textarea, EmptyState } from './ui';

interface ContactViewProps {
  user: UserProfile;
  supportInfo?: SupportInfo;
  onSupportInfoUpdated?: (info: SupportInfo) => void;
}

const getStatusVariant = (status: TicketStatus) => {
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

export default function ContactView({
  user,
  supportInfo,
  onSupportInfoUpdated,
}: ContactViewProps) {
  const [activeTab, setActiveTab] = useState<'submit' | 'my-tickets'>('submit');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [category, setCategory] = useState<TicketCategory>('General');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdTicket, setCreatedTicket] = useState<SupportTicket | null>(null);
  const [errorMessage, setErrorMessage] = useState('');

  const [myTickets, setMyTickets] = useState<SupportTicket[]>([]);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [isSendingReply, setIsSendingReply] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'resolved'>('all');

  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [localSupportInfo, setLocalSupportInfo] = useState<SupportInfo>(
    supportInfo || DEFAULT_SUPPORT_INFO
  );

  useEffect(() => {
    if (supportInfo) {
      setLocalSupportInfo(supportInfo);
    }
  }, [supportInfo]);

  useEffect(() => {
    if (!user.uid) return;
    const unsub = subscribeToUserTickets(user.uid, (tickets) => {
      setMyTickets(tickets);
    });
    return () => unsub();
  }, [user.uid]);

  const activeTicket = myTickets.find((t) => t.id === selectedTicketId) || null;

  useEffect(() => {
    if (activeTicket && activeTicket.unreadByUser) {
      markTicketRead(activeTicket.id, 'user').catch((err) => {
        console.warn('Failed to mark ticket read for user:', err);
      });
    }
  }, [activeTicket?.id, activeTicket?.unreadByUser]);

  const activeInfo = localSupportInfo || DEFAULT_SUPPORT_INFO;
  const unreadCount = myTickets.filter((t) => t.unreadByUser).length;
  const isAdmin = user.role === 'admin';

  const filteredTickets = myTickets.filter((t) => {
    if (statusFilter === 'all') return true;
    if (statusFilter === 'open') return t.status === 'open' || t.status === 'in_progress';
    return t.status === 'resolved' || t.status === 'closed';
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;

    setIsSubmitting(true);
    setErrorMessage('');
    try {
      const ticket = await createSupportTicket({
        tenantId: user.tenantId || 'default',
        tenantName: activeInfo.title,
        userId: user.uid,
        userName: user.name || user.rollNumber || 'Student',
        userEmail: user.email,
        userRoll: user.rollNumber,
        category,
        subject: subject.trim(),
        message: message.trim(),
      });
      setCreatedTicket(ticket);
      setSubject('');
      setMessage('');
    } catch (err: any) {
      console.error('Failed to create support ticket:', err);
      setErrorMessage(
        err.message || 'Failed to submit ticket. Please check connection and try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicket || !replyText.trim() || isSendingReply) return;

    setIsSendingReply(true);
    try {
      await addTicketReply(
        activeTicket.id,
        {
          senderId: user.uid,
          senderName: user.name || user.rollNumber || 'Student',
          senderEmail: user.email,
          senderRole: user.role || 'student',
          message: replyText.trim(),
        },
        false
      );
      setReplyText('');
    } catch (err) {
      console.error('Failed to send reply:', err);
    } finally {
      setIsSendingReply(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto min-h-0 bg-[var(--bg)] text-[var(--text-primary)] scroll-smooth">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-5 pb-32 lg:pb-12 space-y-5">
        {/* Header Card */}
        <Card padding="md" className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <Badge variant="accent" icon={<ShieldCheck className="w-3 h-3" />}>
              {activeInfo.badge || 'Official Channels'}
            </Badge>
            <h1 className="text-xl sm:text-2xl font-display font-bold text-[var(--text-primary)]">
              {activeInfo.title}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
              {activeInfo.subtitle}
            </p>
          </div>

          {isAdmin && (
            <Button
              type="button"
              size="sm"
              variant="secondary"
              leftIcon={<Edit3 className="w-3.5 h-3.5" />}
              onClick={() => setIsEditModalOpen(true)}
              className="self-start sm:self-auto shrink-0"
            >
              Edit Desk Info
            </Button>
          )}
        </Card>

        {/* Contact Channels Bento Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Card padding="sm" className="flex items-start gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
              <Mail className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-mono text-[var(--text-muted)]">Email</div>
              <div className="text-xs font-medium text-[var(--text-primary)] break-all">
                {activeInfo.email}
              </div>
            </div>
          </Card>

          <Card padding="sm" className="flex items-start gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[var(--info-soft)] text-[var(--info)] flex items-center justify-center shrink-0">
              <Phone className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-mono text-[var(--text-muted)]">Phone</div>
              <div className="text-xs font-medium text-[var(--text-primary)]">
                {activeInfo.phone}
              </div>
            </div>
          </Card>

          <Card padding="sm" className="flex items-start gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[var(--success-soft)] text-[var(--success)] flex items-center justify-center shrink-0">
              <MapPin className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-mono text-[var(--text-muted)]">Hours</div>
              <div className="text-xs font-medium text-[var(--text-primary)]">
                {activeInfo.timing}
              </div>
            </div>
          </Card>
        </div>

        {/* Support Desk Ticket Hub */}
        <Card padding="none" className="overflow-hidden">
          <div className="px-4 py-3 bg-[var(--surface-subtle)] border-b border-[var(--border-subtle)] flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2 flex-wrap">
              <Button
                type="button"
                size="sm"
                variant={activeTab === 'submit' ? 'primary' : 'outline'}
                leftIcon={<Send className="w-3.5 h-3.5" />}
                onClick={() => setActiveTab('submit')}
              >
                Submit Query
              </Button>

              <Button
                type="button"
                size="sm"
                variant={activeTab === 'my-tickets' ? 'primary' : 'outline'}
                leftIcon={<Inbox className="w-3.5 h-3.5" />}
                onClick={() => setActiveTab('my-tickets')}
              >
                <span>My Tickets ({myTickets.length})</span>
                {unreadCount > 0 && (
                  <span className="ml-1 w-2 h-2 rounded-full bg-[var(--danger)]" />
                )}
              </Button>
            </div>

            <Badge variant="neutral">
              {user.name} ({user.rollNumber || user.email})
            </Badge>
          </div>

          {activeTab === 'submit' ? (
            <div className="p-4 sm:p-6">
              {createdTicket ? (
                <div className="py-6 text-center space-y-4">
                  <div className="w-12 h-12 mx-auto rounded-2xl bg-[var(--success-soft)] text-[var(--success)] flex items-center justify-center">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <div className="space-y-1.5">
                    <Badge variant="success">
                      Ticket #{createdTicket.readableId || createdTicket.id}
                    </Badge>
                    <h3 className="text-lg font-display font-bold text-[var(--text-primary)]">
                      Query Logged in Support Registry
                    </h3>
                    <p className="text-xs sm:text-sm text-[var(--text-secondary)] max-w-md mx-auto">
                      Department administrators have been notified. Track replies in real-time under “My Tickets”.
                    </p>
                  </div>
                  <div className="flex items-center justify-center gap-2.5 flex-wrap pt-2">
                    <Button
                      type="button"
                      variant="primary"
                      size="sm"
                      leftIcon={<MessageSquare className="w-4 h-4" />}
                      onClick={() => {
                        setSelectedTicketId(createdTicket.id);
                        setActiveTab('my-tickets');
                        setCreatedTicket(null);
                      }}
                    >
                      Open Conversation
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setCreatedTicket(null)}
                    >
                      Submit Another Query
                    </Button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  {errorMessage && (
                    <div className="p-3 rounded-xl bg-[var(--danger-soft)] border border-[var(--danger)]/30 text-xs text-[var(--danger)] font-medium flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{errorMessage}</span>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-[var(--text-secondary)] block">
                      Category
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {(['General', 'Academics', 'Events', 'Grievance'] as const).map((cat) => {
                        const selected = category === cat;
                        return (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => setCategory(cat)}
                            className={`py-2 px-3 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                              selected
                                ? 'bg-[var(--accent)] text-[var(--accent-contrast)] border-transparent font-semibold'
                                : 'bg-[var(--surface-subtle)] border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                            }`}
                          >
                            {cat}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <Input
                    label="Subject *"
                    required
                    placeholder="Brief summary of your question or request"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                  />

                  <Textarea
                    label="Message *"
                    required
                    rows={4}
                    placeholder="Provide details such as event name, date, or roll number reference…"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                  />

                  <Button
                    type="submit"
                    variant="primary"
                    fullWidth
                    loading={isSubmitting}
                    leftIcon={<Send className="w-4 h-4" />}
                  >
                    Submit Support Query
                  </Button>
                </form>
              )}
            </div>
          ) : (
            <div className="p-4 sm:p-5 space-y-4">
              <div className="flex items-center gap-1.5 flex-wrap">
                {(['all', 'open', 'resolved'] as const).map((st) => {
                  const active = statusFilter === st;
                  return (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer capitalize ${
                        active
                          ? 'bg-[var(--accent)] text-[var(--accent-contrast)] border-transparent font-semibold'
                          : 'bg-[var(--surface-subtle)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                      }`}
                    >
                      {st}
                    </button>
                  );
                })}
              </div>

              {filteredTickets.length === 0 ? (
                <EmptyState
                  icon={<Ticket className="w-5 h-5" />}
                  title="No support queries found"
                  description="Raise a support ticket to message administrators directly."
                  action={
                    <Button
                      type="button"
                      size="sm"
                      variant="primary"
                      leftIcon={<Send className="w-3.5 h-3.5" />}
                      onClick={() => setActiveTab('submit')}
                    >
                      Submit New Query
                    </Button>
                  }
                />
              ) : (
                <div className="space-y-3">
                  {filteredTickets.map((t) => {
                    const isExpanded = selectedTicketId === t.id;
                    const replyCount = t.replies?.length || 0;
                    const statusBadge = getStatusVariant(t.status);

                    return (
                      <div
                        key={t.id}
                        className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface)] overflow-hidden"
                      >
                        <div
                          onClick={() => setSelectedTicketId(isExpanded ? null : t.id)}
                          className="p-4 flex items-start sm:items-center justify-between gap-3 cursor-pointer hover:bg-[var(--surface-subtle)]/70 transition-colors"
                        >
                          <div className="min-w-0 space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-mono text-xs font-semibold text-[var(--accent)]">
                                #{t.readableId || t.id.slice(0, 8)}
                              </span>
                              <Badge variant="neutral">{t.category}</Badge>
                              <Badge variant={statusBadge.variant}>{statusBadge.label}</Badge>
                              {t.unreadByUser && <Badge variant="danger">New Reply</Badge>}
                            </div>
                            <h4 className="text-sm font-semibold text-[var(--text-primary)] truncate">
                              {t.subject}
                            </h4>
                            <div className="flex items-center gap-2 text-[11px] font-mono text-[var(--text-muted)] flex-wrap">
                              <Clock className="w-3 h-3" />
                              <span>{new Date(t.createdAt).toLocaleDateString()}</span>
                              <span>·</span>
                              <span>
                                {replyCount} {replyCount === 1 ? 'reply' : 'replies'}
                              </span>
                            </div>
                          </div>

                          {isExpanded ? (
                            <ChevronDown className="w-4 h-4 text-[var(--accent)] shrink-0" />
                          ) : (
                            <ChevronRight className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                          )}
                        </div>

                        {isExpanded && (
                          <div className="border-t border-[var(--border-subtle)] p-4 space-y-4 bg-[var(--surface-subtle)]">
                            <div className="p-3 rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)] space-y-1.5">
                              <div className="flex items-center justify-between text-[11px] font-mono text-[var(--text-muted)] flex-wrap gap-1">
                                <span className="font-semibold text-[var(--text-primary)] inline-flex items-center gap-1.5">
                                  <User className="w-3 h-3 text-[var(--accent)]" />
                                  {t.userName} ({t.userRoll || t.userEmail})
                                </span>
                                <span>{new Date(t.createdAt).toLocaleString()}</span>
                              </div>
                              <p className="text-xs sm:text-sm text-[var(--text-primary)] whitespace-pre-wrap leading-relaxed">
                                {t.message}
                              </p>
                            </div>

                            <div className="space-y-2.5">
                              <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                                <MessageSquare className="w-3.5 h-3.5" />
                                <span>Conversation ({replyCount})</span>
                              </div>

                              {replyCount === 0 ? (
                                <p className="text-xs text-[var(--text-muted)] text-center py-3">
                                  Awaiting response from department administrators…
                                </p>
                              ) : (
                                t.replies?.map((rep) => {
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
                                          ? 'bg-[var(--accent-soft)]/50 border-[var(--accent)]/30'
                                          : 'bg-[var(--surface)] border-[var(--border-subtle)] ml-3 sm:ml-6'
                                      }`}
                                    >
                                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono flex-wrap">
                                        <div className="flex items-center gap-1.5">
                                          <Badge variant={isStaff ? 'accent' : 'neutral'}>
                                            {isStaff
                                              ? rep.senderRole === 'super_admin'
                                                ? 'Super Admin'
                                                : 'Official'
                                              : 'Student'}
                                          </Badge>
                                          <span className="font-semibold text-[var(--text-primary)]">
                                            {rep.senderName}
                                          </span>
                                        </div>
                                        <span className="text-[var(--text-muted)]">
                                          {new Date(rep.createdAt).toLocaleTimeString([], {
                                            hour: '2-digit',
                                            minute: '2-digit',
                                          })}
                                        </span>
                                      </div>
                                      <p className="text-xs sm:text-sm text-[var(--text-primary)] whitespace-pre-wrap leading-relaxed">
                                        {rep.message}
                                      </p>
                                    </div>
                                  );
                                })
                              )}
                            </div>

                            <form
                              onSubmit={handleSendReply}
                              className="pt-3 border-t border-[var(--border-subtle)] space-y-2"
                            >
                              <div className="flex flex-col sm:flex-row gap-2">
                                <Textarea
                                  rows={2}
                                  value={replyText}
                                  onChange={(e) => setReplyText(e.target.value)}
                                  placeholder="Write your follow-up reply…"
                                  containerClassName="flex-1"
                                />
                                <Button
                                  type="submit"
                                  variant="primary"
                                  size="sm"
                                  disabled={!replyText.trim() || isSendingReply}
                                  loading={isSendingReply}
                                  leftIcon={<Send className="w-3.5 h-3.5" />}
                                  className="sm:self-end shrink-0"
                                >
                                  Send
                                </Button>
                              </div>
                            </form>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </Card>

        {activeInfo.urgentHelpText && (
          <Card padding="md" className="flex gap-3 items-start">
            <div className="w-9 h-9 rounded-xl bg-[var(--warning-soft)] text-[var(--warning)] flex items-center justify-center shrink-0">
              <HelpCircle className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                {activeInfo.urgentHelpTitle || 'Need Immediate Assistance?'}
              </h4>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                {activeInfo.urgentHelpText}
              </p>
            </div>
          </Card>
        )}

        {isAdmin && (
          <EditSupportBoxModal
            isOpen={isEditModalOpen}
            onClose={() => setIsEditModalOpen(false)}
            currentInfo={activeInfo}
            onSaved={(updated) => {
              setLocalSupportInfo(updated);
              onSupportInfoUpdated?.(updated);
            }}
          />
        )}
      </div>
    </div>
  );
}
