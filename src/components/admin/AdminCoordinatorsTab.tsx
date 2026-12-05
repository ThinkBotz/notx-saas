import React from 'react';
import { Calendar, Plus, Trash2, UserMinus, Check } from 'lucide-react';
import { DepartmentEvent, UserProfile } from '../../types';
import { Card, Badge, Button, Input, EmptyState } from '../ui';

export interface AdminCoordinatorsTabProps {
  coordinators: UserProfile[];
  allUsers: UserProfile[];
  events: DepartmentEvent[];
  isTopAdmin: boolean;
  showCreateCoordinator: boolean;
  setShowCreateCoordinator: (v: boolean) => void;
  coordSearchRoll: string;
  setCoordSearchRoll: (v: string) => void;
  coordRollFocused: boolean;
  setCoordRollFocused: (v: boolean) => void;
  coordAssignedEvents: string[];
  setCoordAssignedEvents: (v: string[]) => void;
  activeEditingCoordId: string | null;
  setActiveEditingCoordId: (v: string | null) => void;
  confirmDemoteId: string | null;
  setConfirmDemoteId: (v: string | null) => void;
  confirmDeleteId: string | null;
  setConfirmDeleteId: (v: string | null) => void;
  onCreateCoordinator: (e: React.FormEvent) => void;
  onToggleEventAssignment: (coordId: string, eventId: string) => void;
  onDemoteUser: (uid: string) => void;
  onDeleteUser: (uid: string) => void;
}

export default function AdminCoordinatorsTab({
  coordinators,
  allUsers,
  events,
  isTopAdmin,
  showCreateCoordinator,
  setShowCreateCoordinator,
  coordSearchRoll,
  setCoordSearchRoll,
  coordRollFocused,
  setCoordRollFocused,
  coordAssignedEvents,
  setCoordAssignedEvents,
  activeEditingCoordId,
  setActiveEditingCoordId,
  confirmDemoteId,
  setConfirmDemoteId,
  confirmDeleteId,
  setConfirmDeleteId,
  onCreateCoordinator,
  onToggleEventAssignment,
  onDemoteUser,
  onDeleteUser,
}: AdminCoordinatorsTabProps) {
  const autocompleteUsers = allUsers.filter(
    (u) =>
      u.uid !== 'admin_master' &&
      (u.rollNumber?.toLowerCase().includes(coordSearchRoll.toLowerCase()) ||
        u.name.toLowerCase().includes(coordSearchRoll.toLowerCase()))
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-display font-bold text-[var(--text-primary)]">
            Event Coordinators ({coordinators.length})
          </h3>
          <p className="text-xs text-[var(--text-muted)]">
            Assign students to manage check-ins and registrations for specific events.
          </p>
        </div>

        <Button
          type="button"
          size="sm"
          variant={showCreateCoordinator ? 'ghost' : 'primary'}
          leftIcon={showCreateCoordinator ? undefined : <Plus className="w-4 h-4" />}
          onClick={() => setShowCreateCoordinator(!showCreateCoordinator)}
        >
          {showCreateCoordinator ? 'Close Form' : 'Assign Coordinator'}
        </Button>
      </div>

      {showCreateCoordinator && (
        <Card padding="md" variant="subtle" className="space-y-4">
          <form onSubmit={onCreateCoordinator} className="space-y-4">
            <div className="relative">
              <Input
                label="Student Roll Number *"
                required
                placeholder="Search by roll number or name…"
                value={coordSearchRoll}
                onChange={(e) => setCoordSearchRoll(e.target.value)}
                onFocus={() => setCoordRollFocused(true)}
                onBlur={() => setTimeout(() => setCoordRollFocused(false), 180)}
              />

              {coordRollFocused && coordSearchRoll.length > 0 && (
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
                          setCoordSearchRoll(u.rollNumber || '');
                          setCoordRollFocused(false);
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

            <div className="space-y-2">
              <span className="text-xs font-medium text-[var(--text-secondary)] block">
                Assign Events
              </span>
              <div className="flex flex-wrap gap-1.5 max-h-40 overflow-y-auto p-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)]">
                {events.length === 0 ? (
                  <span className="text-xs text-[var(--text-muted)]">
                    No active events available.
                  </span>
                ) : (
                  events.map((ev) => {
                    const selected = coordAssignedEvents.includes(ev.eventId);
                    return (
                      <button
                        key={ev.eventId}
                        type="button"
                        onClick={() =>
                          setCoordAssignedEvents(
                            selected
                              ? coordAssignedEvents.filter((id) => id !== ev.eventId)
                              : [...coordAssignedEvents, ev.eventId]
                          )
                        }
                        className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                          selected
                            ? 'bg-[var(--accent)] text-[var(--accent-contrast)] border-transparent'
                            : 'bg-[var(--surface-subtle)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                        }`}
                      >
                        {selected ? `✓ ${ev.title}` : `+ ${ev.title}`}
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowCreateCoordinator(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="primary" size="sm">
                Assign Coordinator
              </Button>
            </div>
          </form>
        </Card>
      )}

      {coordinators.length === 0 ? (
        <EmptyState
          icon={<Calendar className="w-5 h-5" />}
          title="No event coordinators assigned"
          description="Appoint coordinators to delegate live event check-ins."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {coordinators.map((coord) => {
            const assignedIds = coord.assignedEvents || [];
            const isEditingEvents = activeEditingCoordId === coord.uid;

            return (
              <Card key={coord.uid} padding="md" className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-sm font-semibold text-[var(--text-primary)] truncate">
                        {coord.name}
                      </h4>
                      <Badge variant="info">{assignedIds.length} Events</Badge>
                    </div>
                    <p className="text-[11px] font-mono text-[var(--text-muted)] mt-0.5">
                      {coord.rollNumber || coord.email}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setActiveEditingCoordId(isEditingEvents ? null : coord.uid)
                      }
                    >
                      {isEditingEvents ? 'Done' : 'Events'}
                    </Button>

                    {confirmDemoteId === coord.uid ? (
                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          onClick={() => onDemoteUser(coord.uid)}
                        >
                          Demote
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
                        title="Revoke Coordinator Role"
                        onClick={() => setConfirmDemoteId(coord.uid)}
                      >
                        <UserMinus className="w-3.5 h-3.5 text-[var(--warning)]" />
                      </Button>
                    )}

                    {isTopAdmin &&
                      (confirmDeleteId === coord.uid ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="destructive"
                          onClick={() => onDeleteUser(coord.uid)}
                        >
                          Delete
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          title="Delete Account"
                          onClick={() => setConfirmDeleteId(coord.uid)}
                        >
                          <Trash2 className="w-3.5 h-3.5 text-[var(--danger)]" />
                        </Button>
                      ))}
                  </div>
                </div>

                {isEditingEvents ? (
                  <div className="pt-2.5 border-t border-[var(--border-subtle)] space-y-1.5 max-h-44 overflow-y-auto">
                    {events.map((ev) => {
                      const assigned = assignedIds.includes(ev.eventId);
                      return (
                        <button
                          key={ev.eventId}
                          type="button"
                          onClick={() => onToggleEventAssignment(coord.uid, ev.eventId)}
                          className={`w-full px-2.5 py-1.5 rounded-xl border text-xs font-medium flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                            assigned
                              ? 'bg-[var(--accent-soft)] border-[var(--accent)]/40 text-[var(--accent)]'
                              : 'bg-[var(--surface-subtle)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                          }`}
                        >
                          <span className="truncate">{ev.title}</span>
                          {assigned && <Check className="w-3.5 h-3.5 shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {assignedIds.length === 0 ? (
                      <span className="text-xs text-[var(--text-muted)]">
                        No events assigned yet.
                      </span>
                    ) : (
                      assignedIds.map((id) => {
                        const ev = events.find((e) => e.eventId === id);
                        return (
                          <Badge key={id} variant="neutral">
                            {ev?.title || id}
                          </Badge>
                        );
                      })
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
