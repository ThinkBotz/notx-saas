import React from 'react';
import {
  UserPlus,
  Search,
  Trash2,
  KeyRound,
  ChevronDown,
  ChevronRight,
  Users,
} from 'lucide-react';
import { UserProfile } from '../../types';
import { Card, Badge, Button, Input, Select, Textarea, EmptyState } from '../ui';

export interface AdminStudentsTabProps {
  filteredStudents: UserProfile[];
  groupedStudents: Record<string, UserProfile[]>;
  expandedGroupKeys: string[];
  isAllGroupsExpanded: boolean;
  onToggleGroupExpansion: (key: string) => void;
  onExpandCollapseAll: () => void;
  studentSearch: string;
  setStudentSearch: (v: string) => void;
  studentYearFilter: string;
  setStudentYearFilter: (v: string) => void;
  studentSectionFilter: string;
  setStudentSectionFilter: (v: string) => void;
  selectedStudentIds: string[];
  setSelectedStudentIds: React.Dispatch<React.SetStateAction<string[]>>;
  masterCheckboxRef: React.RefObject<HTMLInputElement | null>;
  expandedStudentId: string | null;
  setExpandedStudentId: (id: string | null) => void;
  showBulkAdd: boolean;
  setShowBulkAdd: (v: boolean) => void;
  bulkMode: 'series' | 'column';
  setBulkMode: (m: 'series' | 'column') => void;
  seriesPrefix: string;
  setSeriesPrefix: (v: string) => void;
  seriesStart: string;
  setSeriesStart: (v: string) => void;
  seriesEnd: string;
  setSeriesEnd: (v: string) => void;
  bulkText: string;
  setBulkText: (v: string) => void;
  passwordOption: 'roll' | 'preset' | 'random';
  setPasswordOption: (o: 'roll' | 'preset' | 'random') => void;
  presetPassword: string;
  setPresetPassword: (v: string) => void;
  isGeneratingStudents: boolean;
  onBulkAddStudents: (e: React.FormEvent) => void;
  onBulkDeleteStudents: () => void;
  onResetPassword: (uid: string, roll: string) => void;
  confirmDeleteId: string | null;
  setConfirmDeleteId: (id: string | null) => void;
  onDeleteUser: (uid: string) => void;
  isTopAdmin: boolean;
}

export default function AdminStudentsTab({
  filteredStudents,
  groupedStudents,
  expandedGroupKeys,
  isAllGroupsExpanded,
  onToggleGroupExpansion,
  onExpandCollapseAll,
  studentSearch,
  setStudentSearch,
  studentYearFilter,
  setStudentYearFilter,
  studentSectionFilter,
  setStudentSectionFilter,
  selectedStudentIds,
  setSelectedStudentIds,
  masterCheckboxRef,
  expandedStudentId,
  setExpandedStudentId,
  showBulkAdd,
  setShowBulkAdd,
  bulkMode,
  setBulkMode,
  seriesPrefix,
  setSeriesPrefix,
  seriesStart,
  setSeriesStart,
  seriesEnd,
  setSeriesEnd,
  bulkText,
  setBulkText,
  passwordOption,
  setPasswordOption,
  presetPassword,
  setPresetPassword,
  isGeneratingStudents,
  onBulkAddStudents,
  onBulkDeleteStudents,
  onResetPassword,
  confirmDeleteId,
  setConfirmDeleteId,
  onDeleteUser,
  isTopAdmin,
}: AdminStudentsTabProps) {
  const allFilteredIds = filteredStudents.map((s) => s.uid);

  const toggleSelectAll = () => {
    if (
      allFilteredIds.length > 0 &&
      allFilteredIds.every((id) => selectedStudentIds.includes(id))
    ) {
      setSelectedStudentIds((prev) => prev.filter((id) => !allFilteredIds.includes(id)));
    } else {
      setSelectedStudentIds((prev) => Array.from(new Set([...prev, ...allFilteredIds])));
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-display font-bold text-[var(--text-primary)]">
            Student Accounts Registry ({filteredStudents.length})
          </h3>
          <p className="text-xs text-[var(--text-muted)]">
            Bulk-provision roll accounts, reset passwords, and manage cohorts.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {selectedStudentIds.length > 0 && (
            <Button
              type="button"
              size="sm"
              variant="destructive"
              leftIcon={<Trash2 className="w-3.5 h-3.5" />}
              onClick={onBulkDeleteStudents}
            >
              Delete ({selectedStudentIds.length})
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            variant={showBulkAdd ? 'ghost' : 'primary'}
            leftIcon={<UserPlus className="w-4 h-4" />}
            onClick={() => setShowBulkAdd(!showBulkAdd)}
          >
            {showBulkAdd ? 'Close Importer' : 'Bulk Import Students'}
          </Button>
        </div>
      </div>

      {/* Bulk Import Panel */}
      {showBulkAdd && (
        <Card padding="md" variant="subtle" className="space-y-4">
          <form onSubmit={onBulkAddStudents} className="space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                Provision Student Accounts
              </h4>
              <div className="inline-flex p-0.5 rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={() => setBulkMode('series')}
                  className={`px-3 py-1 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                    bulkMode === 'series'
                      ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  Roll Series
                </button>
                <button
                  type="button"
                  onClick={() => setBulkMode('column')}
                  className={`px-3 py-1 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                    bulkMode === 'column'
                      ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                      : 'text-[var(--text-secondary)]'
                  }`}
                >
                  Paste List
                </button>
              </div>
            </div>

            {bulkMode === 'series' ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Input
                  label="Roll Prefix *"
                  required
                  placeholder="e.g. 23HM1A33"
                  value={seriesPrefix}
                  onChange={(e) => setSeriesPrefix(e.target.value)}
                />
                <Input
                  label="Start Index *"
                  required
                  placeholder="e.g. 01"
                  value={seriesStart}
                  onChange={(e) => setSeriesStart(e.target.value)}
                />
                <Input
                  label="End Index *"
                  required
                  placeholder="e.g. 60"
                  value={seriesEnd}
                  onChange={(e) => setSeriesEnd(e.target.value)}
                />
              </div>
            ) : (
              <Textarea
                label="Roll Numbers (Newline or Comma separated)"
                rows={4}
                placeholder={'23HM1A3301\n23HM1A3305\n23HM1A3312'}
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
              />
            )}

            <div className="space-y-2 pt-2 border-t border-[var(--border-subtle)]">
              <span className="text-xs font-medium text-[var(--text-secondary)] block">
                Initial Password Strategy
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {[
                  { id: 'roll', title: 'Same as Roll No.', hint: 'Default quick login' },
                  { id: 'preset', title: 'Preset Password', hint: 'Shared initial secret' },
                  { id: 'random', title: 'Random Code', hint: '6-char random code' },
                ].map((opt) => {
                  const selected = passwordOption === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPasswordOption(opt.id as any)}
                      className={`p-2.5 rounded-xl border text-left cursor-pointer transition-colors ${
                        selected
                          ? 'bg-[var(--surface)] border-[var(--accent)] text-[var(--text-primary)]'
                          : 'bg-[var(--surface)]/50 border-[var(--border-subtle)] text-[var(--text-secondary)]'
                      }`}
                    >
                      <div className="text-xs font-semibold">{opt.title}</div>
                      <div className="text-[11px] font-mono text-[var(--text-muted)]">
                        {opt.hint}
                      </div>
                    </button>
                  );
                })}
              </div>

              {passwordOption === 'preset' && (
                <Input
                  label="Preset Initial Password"
                  value={presetPassword}
                  onChange={(e) => setPresetPassword(e.target.value)}
                />
              )}
            </div>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowBulkAdd(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                loading={isGeneratingStudents}
              >
                Generate Accounts
              </Button>
            </div>
          </form>
        </Card>
      )}

      {/* Search & Filters */}
      <Card padding="md" className="space-y-3">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <Input
            leftIcon={<Search className="w-4 h-4" />}
            placeholder="Search by roll number or student name…"
            value={studentSearch}
            onChange={(e) => setStudentSearch(e.target.value)}
            containerClassName="flex-1"
          />
          <Select
            value={studentYearFilter}
            onChange={(e) => setStudentYearFilter(e.target.value)}
            containerClassName="sm:w-36"
          >
            {['All', '1st Year', '2nd Year', '3rd Year', '4th Year', 'Faculty'].map((yr) => (
              <option key={yr} value={yr}>
                {yr === 'All' ? 'All Years' : yr}
              </option>
            ))}
          </Select>
          <Select
            value={studentSectionFilter}
            onChange={(e) => setStudentSectionFilter(e.target.value)}
            containerClassName="sm:w-32"
          >
            {['All', 'A', 'B', 'C', 'D'].map((sec) => (
              <option key={sec} value={sec}>
                {sec === 'All' ? 'All Secs' : `Sec ${sec}`}
              </option>
            ))}
          </Select>
        </div>

        <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)] flex-wrap text-xs">
          <label className="inline-flex items-center gap-2 cursor-pointer font-medium text-[var(--text-primary)]">
            <input
              ref={masterCheckboxRef}
              type="checkbox"
              checked={
                filteredStudents.length > 0 &&
                filteredStudents.every((s) => selectedStudentIds.includes(s.uid))
              }
              onChange={toggleSelectAll}
              className="rounded accent-[var(--accent)]"
            />
            <span>Select all visible ({filteredStudents.length})</span>
          </label>

          <Button type="button" size="sm" variant="ghost" onClick={onExpandCollapseAll}>
            {isAllGroupsExpanded ? 'Collapse All Groups' : 'Expand All Groups'}
          </Button>
        </div>
      </Card>

      {/* Grouped Directory */}
      {Object.keys(groupedStudents).length === 0 ? (
        <EmptyState
          icon={<Users className="w-5 h-5" />}
          title="No students found"
          description="Try clearing search filters or bulk-import students above."
        />
      ) : (
        <div className="space-y-3">
          {Object.entries(groupedStudents).map(([groupKey, list]) => {
            const isExpanded = expandedGroupKeys.includes(groupKey);
            return (
              <Card key={groupKey} padding="none" className="overflow-hidden">
                <button
                  type="button"
                  onClick={() => onToggleGroupExpansion(groupKey)}
                  className="w-full px-4 py-3 bg-[var(--surface-subtle)] flex items-center justify-between gap-2 text-left hover:bg-[var(--surface-muted)] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    {isExpanded ? (
                      <ChevronDown className="w-4 h-4 text-[var(--accent)] shrink-0" />
                    ) : (
                      <ChevronRight className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                    )}
                    <span className="text-xs sm:text-sm font-semibold text-[var(--text-primary)] truncate">
                      {groupKey}
                    </span>
                  </div>
                  <Badge variant="neutral">{list.length}</Badge>
                </button>

                {isExpanded && (
                  <div className="divide-y divide-[var(--border-subtle)]/70">
                    {list.map((st) => {
                      const isRowOpen = expandedStudentId === st.uid;
                      const isChecked = selectedStudentIds.includes(st.uid);

                      return (
                        <div key={st.uid} className="p-3 sm:px-4 space-y-2.5">
                          <div className="flex items-center justify-between gap-2.5 flex-wrap">
                            <div className="flex items-center gap-2.5 min-w-0 flex-1">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() =>
                                  setSelectedStudentIds((prev) =>
                                    prev.includes(st.uid)
                                      ? prev.filter((id) => id !== st.uid)
                                      : [...prev, st.uid]
                                  )
                                }
                                className="rounded accent-[var(--accent)] shrink-0"
                              />
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-sm font-semibold text-[var(--text-primary)] truncate">
                                    {st.name}
                                  </span>
                                  <Badge variant="neutral">{st.rollNumber || 'N/A'}</Badge>
                                  {st.role !== 'student' && (
                                    <Badge variant="accent">{st.role}</Badge>
                                  )}
                                </div>
                                <p className="text-[11px] font-mono text-[var(--text-muted)] truncate">
                                  {st.email}
                                </p>
                              </div>
                            </div>

                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                setExpandedStudentId(isRowOpen ? null : st.uid)
                              }
                            >
                              {isRowOpen ? 'Hide' : 'Manage'}
                            </Button>
                          </div>

                          {isRowOpen && (
                            <div className="p-3 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] flex items-center justify-between gap-3 flex-wrap">
                              <div className="text-xs font-mono text-[var(--text-secondary)]">
                                Temp Pass Reset: <strong>{st.rollNumber?.toUpperCase()}_RESET</strong>
                              </div>

                              <div className="flex items-center gap-2 flex-wrap">
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="secondary"
                                  leftIcon={<KeyRound className="w-3.5 h-3.5" />}
                                  onClick={() =>
                                    onResetPassword(st.uid, st.rollNumber || 'STUDENT')
                                  }
                                >
                                  Reset Password
                                </Button>

                                {isTopAdmin &&
                                  st.role !== 'admin' &&
                                  (confirmDeleteId === st.uid ? (
                                    <div className="flex items-center gap-1">
                                      <Button
                                        type="button"
                                        size="sm"
                                        variant="destructive"
                                        onClick={() => onDeleteUser(st.uid)}
                                      >
                                        Confirm Delete
                                      </Button>
                                      <Button
                                        type="button"
                                        size="sm"
                                        variant="ghost"
                                        onClick={() => setConfirmDeleteId(null)}
                                      >
                                        Cancel
                                      </Button>
                                    </div>
                                  ) : (
                                    <Button
                                      type="button"
                                      size="sm"
                                      variant="destructive"
                                      leftIcon={<Trash2 className="w-3.5 h-3.5" />}
                                      onClick={() => setConfirmDeleteId(st.uid)}
                                    >
                                      Delete
                                    </Button>
                                  ))}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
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
