import React from 'react';
import { Search, Users, Check, Plus } from 'lucide-react';
import { UserProfile, Tenant } from '../../types';
import { Dialog, Button, Input, Badge, EmptyState } from '../ui';
import { getRoleBadgeVariant } from '../../utils/uiHelpers';

interface CoordinatorPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  allUsers: UserProfile[];
  activeTenant?: Tenant | null;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  filterRole: 'all' | 'coordinator' | 'associate' | 'student';
  onFilterRoleChange: (role: 'all' | 'coordinator' | 'associate' | 'student') => void;
  selectedNames: string[];
  onToggleName: (name: string) => void;
}

const ROLE_FILTERS: Array<{ id: 'all' | 'coordinator' | 'associate' | 'student'; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'coordinator', label: 'Coordinator' },
  { id: 'associate', label: 'Associate' },
  { id: 'student', label: 'Student' },
];

export default function CoordinatorPickerModal({
  isOpen,
  onClose,
  allUsers,
  activeTenant,
  searchQuery,
  onSearchChange,
  filterRole,
  onFilterRoleChange,
  selectedNames,
  onToggleName,
}: CoordinatorPickerModalProps) {
  const filteredUsers = allUsers.filter((u) => {
    if (u.uid === 'admin_master') return false;
    if (filterRole !== 'all' && u.role !== filterRole) return false;
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      (u.name || '').toLowerCase().includes(q) ||
      (u.rollNumber || '').toLowerCase().includes(q) ||
      (u.department || '').toLowerCase().includes(q)
    );
  });

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title="Select Student Coordinators"
      description="Assign registered coordinators, associates, or students to manage this event."
      size="md"
      mode="adaptive"
      footer={
        <div className="flex items-center justify-between w-full gap-3">
          <span className="text-xs font-mono text-[var(--text-secondary)]">
            <strong className="text-[var(--text-primary)]">{selectedNames.length}</strong>{' '}
            coordinator{selectedNames.length === 1 ? '' : 's'} selected
          </span>
          <Button variant="primary" size="sm" onClick={onClose}>
            Done
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <Input
          leftIcon={<Search className="w-4 h-4" />}
          placeholder="Search by name, roll number, or department…"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
        />

        <div className="flex flex-wrap gap-1.5">
          {ROLE_FILTERS.map((rf) => {
            const active = filterRole === rf.id;
            return (
              <button
                key={rf.id}
                type="button"
                onClick={() => onFilterRoleChange(rf.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer border ${
                  active
                    ? 'bg-[var(--accent)] text-[var(--accent-contrast)] border-transparent font-semibold'
                    : 'bg-[var(--surface-subtle)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                }`}
              >
                {rf.label}
              </button>
            );
          })}
        </div>

        <div className="max-h-72 overflow-y-auto divide-y divide-[var(--border-subtle)]/70 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)]">
          {filteredUsers.length === 0 ? (
            <EmptyState
              icon={<Users className="w-4 h-4" />}
              title="No matching members"
              description="Try another name, roll number, or role filter."
              className="py-8"
            />
          ) : (
            filteredUsers.map((u) => {
              const isSelected = selectedNames.some(
                (n) => n.toLowerCase() === (u.name || '').toLowerCase()
              );
              return (
                <div
                  key={u.uid}
                  className="p-2.5 flex items-center justify-between gap-3 hover:bg-[var(--surface-subtle)]/60 transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-[var(--surface-subtle)] overflow-hidden shrink-0 border border-[var(--border-subtle)]">
                      <img
                        src={
                          u.profile_pic ||
                          `https://api.dicebear.com/9.x/notionists/svg?seed=${u.rollNumber || u.uid}`
                        }
                        alt={u.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-semibold text-[var(--text-primary)] text-xs truncate">
                          {u.name}
                        </span>
                        <Badge variant={getRoleBadgeVariant(u.role, u.isSuperAdmin)}>
                          {u.role}
                        </Badge>
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)] font-mono truncate">
                        {u.rollNumber || 'N/A'} ·{' '}
                        {u.department || activeTenant?.shortCode || activeTenant?.name || 'Department'} ·{' '}
                        {u.year || 'N/A'}
                      </div>
                    </div>
                  </div>

                  <Button
                    type="button"
                    size="sm"
                    variant={isSelected ? 'secondary' : 'outline'}
                    leftIcon={isSelected ? <Check className="w-3.5 h-3.5 text-[var(--success)]" /> : <Plus className="w-3.5 h-3.5" />}
                    onClick={() => onToggleName(u.name)}
                    className="shrink-0"
                  >
                    {isSelected ? 'Assigned' : 'Assign'}
                  </Button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </Dialog>
  );
}
