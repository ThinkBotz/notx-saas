import React from 'react';
import { ShieldAlert, Plus, Trash2, UserMinus, Check } from 'lucide-react';
import { AssociatePowers, UserProfile } from '../../types';
import { Card, Badge, Button, Input, Select, Switch, EmptyState } from '../ui';

const POSITION_OPTIONS = [
  'President',
  'Vice President',
  'General Secretary',
  'Joint Secretary',
  'Treasurer',
  'Technical Head / Lead',
  'Event Operations Lead',
  'PR & Social Media Lead',
  'Design & Creative Lead',
  'other',
];

const POWER_META: Array<{ key: keyof AssociatePowers; label: string }> = [
  { key: 'canManageEvents', label: 'Manage Events' },
  { key: 'canManageAnnouncements', label: 'Announcements' },
  { key: 'canViewRegistrations', label: 'Registrations' },
  { key: 'canManageGallery', label: 'Gallery' },
];

export interface AdminAssociatesTabProps {
  associates: UserProfile[];
  allUsers: UserProfile[];
  isTopAdmin: boolean;
  showCreateAssociate: boolean;
  setShowCreateAssociate: (v: boolean) => void;
  assocSearchRoll: string;
  setAssocSearchRoll: (v: string) => void;
  assocRollFocused: boolean;
  setAssocRollFocused: (v: boolean) => void;
  assocTitleSelect: string;
  setAssocTitleSelect: (v: string) => void;
  assocCustomTitle: string;
  setAssocCustomTitle: (v: string) => void;
  assocPowers: AssociatePowers;
  setAssocPowers: (v: AssociatePowers) => void;
  confirmDemoteId: string | null;
  setConfirmDemoteId: (v: string | null) => void;
  confirmDeleteId: string | null;
  setConfirmDeleteId: (v: string | null) => void;
  onCreateAssociate: (e: React.FormEvent) => void;
  onTogglePower: (uid: string, powerKey: keyof AssociatePowers) => void;
  onDemoteUser: (uid: string) => void;
  onDeleteUser: (uid: string) => void;
}

export default function AdminAssociatesTab({
  associates,
  allUsers,
  isTopAdmin,
  showCreateAssociate,
  setShowCreateAssociate,
  assocSearchRoll,
  setAssocSearchRoll,
  assocRollFocused,
  setAssocRollFocused,
  assocTitleSelect,
  setAssocTitleSelect,
  assocCustomTitle,
  setAssocCustomTitle,
  assocPowers,
  setAssocPowers,
  confirmDemoteId,
  setConfirmDemoteId,
  confirmDeleteId,
  setConfirmDeleteId,
  onCreateAssociate,
  onTogglePower,
  onDemoteUser,
  onDeleteUser,
}: AdminAssociatesTabProps) {
  const autocompleteUsers = allUsers.filter(
    (u) =>
      u.uid !== 'admin_master' &&
      (u.rollNumber?.toLowerCase().includes(assocSearchRoll.toLowerCase()) ||
        u.name.toLowerCase().includes(assocSearchRoll.toLowerCase()))
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-display font-bold text-[var(--text-primary)]">
            Associates & Executive Board ({associates.length})
          </h3>
          <p className="text-xs text-[var(--text-muted)]">
            Appoint student leaders and configure granular capability flags.
          </p>
        </div>

        <Button
          type="button"
          size="sm"
          variant={showCreateAssociate ? 'ghost' : 'primary'}
          leftIcon={showCreateAssociate ? undefined : <Plus className="w-4 h-4" />}
          onClick={() => setShowCreateAssociate(!showCreateAssociate)}
        >
          {showCreateAssociate ? 'Close Form' : 'Appoint Associate'}
        </Button>
      </div>

      {showCreateAssociate && (
        <Card padding="md" variant="subtle" className="space-y-4">
          <form onSubmit={onCreateAssociate} className="space-y-4">
            <div className="relative">
              <Input
                label="Student Roll Number *"
                required
                placeholder="Search by roll number or name…"
                value={assocSearchRoll}
                onChange={(e) => setAssocSearchRoll(e.target.value)}
                onFocus={() => setAssocRollFocused(true)}
                onBlur={() => setTimeout(() => setAssocRollFocused(false), 180)}
              />

              {assocRollFocused && assocSearchRoll.length > 0 && (
                <div className="absolute top-full mt-1 inset-x-0 z-30 rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)] shadow-lg max-h-44 overflow-y-auto divide-y divide-[var(--border-subtle)]/60">
                  {autocompleteUsers.length === 0 ? (
                    <div className="p-3 text-xs text-[var(--text-muted)] italic">
                      No matching students found
                    </div>
                  ) : (
                    autocompleteUsers.map((u) => (
                      <button
                        key={u.uid}
                        type="button"
                        onClick={() => {
                          setAssocSearchRoll(u.rollNumber || '');
                          setAssocRollFocused(false);
                        }}
                        className="w-full px-3 py-2 text-left hover:bg-[var(--surface-subtle)] transition-colors cursor-pointer"
                      >
                        <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                          {u.name}
                        </div>
                        <div className="text-[11px] font-mono text-[var(--text-muted)]">
                          {u.rollNumber}
                        </div>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Select
                label="Executive Position / Title"
                value={assocTitleSelect}
                onChange={(e) => setAssocTitleSelect(e.target.value)}
              >
                {POSITION_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt === 'other' ? 'Custom Position Title…' : opt}
                  </option>
                ))}
              </Select>

              {assocTitleSelect === 'other' && (
                <Input
                  label="Custom Position Title *"
                  required
                  placeholder="e.g. Webmaster, Media Curator"
                  value={assocCustomTitle}
                  onChange={(e) => setAssocCustomTitle(e.target.value)}
                />
              )}
            </div>

            <div className="space-y-2">
              <span className="text-xs font-medium text-[var(--text-secondary)] block">
                Initial Capabilities
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {POWER_META.map((p) => (
                  <div
                    key={p.key}
                    className="p-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)]"
                  >
                    <Switch
                      checked={Boolean(assocPowers[p.key])}
                      onChange={(checked) =>
                        setAssocPowers({ ...assocPowers, [p.key]: checked })
                      }
                      label={p.label}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowCreateAssociate(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm">
                Assign Role
              </Button>
            </div>
          </form>
        </Card>
      )}

      {associates.length === 0 ? (
        <EmptyState
          icon={<ShieldAlert className="w-5 h-5" />}
          title="No associates appointed yet"
          description="Use the button above to promote students into the executive board."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {associates.map((assoc) => (
            <Card key={assoc.uid} padding="md" className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-sm font-semibold text-[var(--text-primary)] truncate">
                      {assoc.name}
                    </h4>
                    <Badge variant={assoc.role === 'president' ? 'warning' : 'accent'}>
                      {assoc.position || assoc.role}
                    </Badge>
                  </div>
                  <p className="text-[11px] font-mono text-[var(--text-muted)] mt-0.5">
                    {assoc.rollNumber || assoc.email}
                  </p>
                </div>

                {assoc.role !== 'admin' && (
                  <div className="flex items-center gap-1.5 shrink-0">
                    {confirmDemoteId === assoc.uid ? (
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          onClick={() => onDemoteUser(assoc.uid)}
                        >
                          Confirm
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() => setConfirmDemoteId(null)}
                        >
                          No
                        </Button>
                      </div>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        title="Demote to Student"
                        onClick={() => setConfirmDemoteId(assoc.uid)}
                      >
                        <UserMinus className="w-3.5 h-3.5 text-[var(--warning)]" />
                      </Button>
                    )}

                    {isTopAdmin &&
                      (confirmDeleteId === assoc.uid ? (
                        <div className="flex items-center gap-1">
                          <Button
                            type="button"
                            size="sm"
                            variant="destructive"
                            onClick={() => onDeleteUser(assoc.uid)}
                          >
                            Delete
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={() => setConfirmDeleteId(null)}
                          >
                            No
                          </Button>
                        </div>
                      ) : (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          title="Delete Account"
                          onClick={() => setConfirmDeleteId(assoc.uid)}
                        >
                          <Trash2 className="w-3.5 h-3.5 text-[var(--danger)]" />
                        </Button>
                      ))}
                  </div>
                )}
              </div>

              <div className="pt-2.5 border-t border-[var(--border-subtle)] grid grid-cols-2 gap-2">
                {POWER_META.map((p) => {
                  const enabled = Boolean(assoc.powers?.[p.key]);
                  return (
                    <button
                      key={p.key}
                      type="button"
                      onClick={() => onTogglePower(assoc.uid, p.key)}
                      className={`px-2.5 py-1.5 rounded-xl border text-xs font-medium flex items-center justify-between gap-1.5 cursor-pointer transition-colors ${
                        enabled
                          ? 'bg-[var(--success-soft)] border-[var(--success)]/30 text-[var(--success)]'
                          : 'bg-[var(--surface-subtle)] border-[var(--border-subtle)] text-[var(--text-muted)]'
                      }`}
                    >
                      <span className="truncate">{p.label}</span>
                      {enabled && <Check className="w-3 h-3 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
