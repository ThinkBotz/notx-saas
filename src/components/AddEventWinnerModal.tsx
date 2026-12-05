import React, { useState, useEffect } from 'react';
import { Trophy, Search, Sparkles, User, X } from 'lucide-react';
import { UserProfile, DepartmentEvent, EventWinner, Tenant } from '../types';
import { addEventWinner, updateEventWinner } from '../firebase';
import { Dialog, Button, Input, Select, Badge, EmptyState } from './ui';

interface AddEventWinnerModalProps {
  isOpen: boolean;
  onClose: () => void;
  events: DepartmentEvent[];
  allUsers: UserProfile[];
  currentUser: UserProfile;
  initialWinner?: EventWinner | null;
  onWinnerSaved?: (winnerId: string) => void;
  onWinnerAdded?: (winnerId: string) => void;
  activeTenant?: Tenant | null;
}

const POSITION_PRESETS = [
  { label: '1st Place', icon: '🏆', title: '🏆 1st Prize • Champion', award: '₹5,000 Cash Prize + Trophy + Certificate' },
  { label: '2nd Place', icon: '🥈', title: '🥈 2nd Prize • Runner-Up', award: '₹3,000 Cash Prize + Medal + Certificate' },
  { label: '3rd Place', icon: '🥉', title: '🥉 3rd Prize • 2nd Runner-Up', award: '₹1,500 Cash Prize + Certificate' },
  { label: 'Special Mention', icon: '🌟', title: '🌟 Special Mention • Best Innovation', award: 'Citation of Excellence + Research Sponsorship' },
];

export default function AddEventWinnerModal({
  isOpen,
  onClose,
  events,
  allUsers,
  currentUser,
  initialWinner = null,
  onWinnerSaved,
  onWinnerAdded,
  activeTenant,
}: AddEventWinnerModalProps) {
  const isEditing = Boolean(initialWinner);

  const [selectedEventId, setSelectedEventId] = useState<string>('');
  const [customEventTitle, setCustomEventTitle] = useState('');
  const [useCustomEvent, setUseCustomEvent] = useState(false);

  const [studentSearch, setStudentSearch] = useState('');
  const [selectedStudent, setSelectedStudent] = useState<UserProfile | null>(null);
  const [isStudentDropdownOpen, setIsStudentDropdownOpen] = useState(false);

  const [position, setPosition] = useState<string>('1st Place');
  const [prizeTitle, setPrizeTitle] = useState('🏆 1st Prize • Champion');
  const [awardDetails, setAwardDetails] = useState('₹5,000 Cash Prize + Trophy + Certificate');
  const [projectTitle, setProjectTitle] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;

    if (initialWinner) {
      const matchedEv = events.find(
        (ev) => ev.eventId === initialWinner.eventId || ev.title === initialWinner.eventTitle
      );
      if (matchedEv) {
        setSelectedEventId(matchedEv.eventId);
        setUseCustomEvent(false);
        setCustomEventTitle('');
      } else {
        setSelectedEventId(events[0]?.eventId || '');
        setUseCustomEvent(true);
        setCustomEventTitle(initialWinner.eventTitle);
      }

      const matchedStudent = allUsers.find(
        (u) =>
          u.uid === initialWinner.studentId ||
          (u.rollNumber &&
            initialWinner.rollNumber &&
            u.rollNumber.toLowerCase() === initialWinner.rollNumber.toLowerCase())
      );

      if (matchedStudent) {
        setSelectedStudent(matchedStudent);
      } else {
        setSelectedStudent({
          uid: initialWinner.studentId,
          name: initialWinner.studentName,
          email: '',
          role: 'student',
          rollNumber: initialWinner.rollNumber,
          department:
            initialWinner.department || activeTenant?.shortCode || activeTenant?.name || 'Department',
          year: initialWinner.year || 'III Year',
          section: initialWinner.section || 'A',
          profile_pic: initialWinner.studentPhoto,
          created_at: initialWinner.addedAt || '',
        });
      }

      setPosition(initialWinner.position || '1st Place');
      setPrizeTitle(initialWinner.prizeTitle || '🏆 1st Prize • Champion');
      setAwardDetails(initialWinner.awardDetails || '');
      setProjectTitle(initialWinner.projectTitle || '');
      setErrorMsg('');
    } else {
      setSelectedEventId(events[0]?.eventId || '');
      setCustomEventTitle('');
      setUseCustomEvent(false);
      setSelectedStudent(null);
      setStudentSearch('');
      setPosition('1st Place');
      setPrizeTitle('🏆 1st Prize • Champion');
      setAwardDetails('₹5,000 Cash Prize + Trophy + Certificate');
      setProjectTitle('');
      setErrorMsg('');
    }
  }, [isOpen, initialWinner, events, allUsers, activeTenant]);

  const filteredStudents = allUsers
    .filter((u) => {
      if (u.uid === 'admin_master') return false;
      const q = studentSearch.toLowerCase().trim();
      if (!q) return true;
      return (
        (u.name || '').toLowerCase().includes(q) ||
        (u.rollNumber || '').toLowerCase().includes(q) ||
        (u.department || '').toLowerCase().includes(q)
      );
    })
    .slice(0, 8);

  const handlePositionChange = (pos: string) => {
    setPosition(pos);
    const preset = POSITION_PRESETS.find((p) => p.label === pos);
    if (preset) {
      setPrizeTitle(preset.title);
      setAwardDetails(preset.award);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) {
      setErrorMsg('Please select a student from the directory.');
      return;
    }

    const matchedEvent = events.find((ev) => ev.eventId === selectedEventId);
    const finalEventTitle = useCustomEvent
      ? customEventTitle.trim() || 'Department Competition'
      : matchedEvent?.title ||
        (isEditing ? initialWinner?.eventTitle : 'Department Event') ||
        'Department Event';

    const finalEventDate =
      matchedEvent?.date ||
      (isEditing ? initialWinner?.eventDate : new Date().toISOString().split('T')[0]) ||
      new Date().toISOString().split('T')[0];

    setIsSubmitting(true);
    setErrorMsg('');

    try {
      const winnerPayload = {
        eventId: useCustomEvent
          ? 'custom_event'
          : matchedEvent?.eventId || (isEditing ? initialWinner?.eventId : 'event') || 'event',
        eventTitle: finalEventTitle,
        eventDate: finalEventDate,
        studentId: selectedStudent.uid,
        studentName: selectedStudent.name,
        rollNumber: selectedStudent.rollNumber || 'N/A',
        department:
          selectedStudent.department || activeTenant?.shortCode || activeTenant?.name || 'Department',
        year: selectedStudent.year || 'III Year',
        section: selectedStudent.section || 'A',
        studentPhoto:
          selectedStudent.profile_pic ||
          `https://api.dicebear.com/9.x/notionists/svg?seed=${selectedStudent.rollNumber || selectedStudent.uid}`,
        position,
        prizeTitle: prizeTitle.trim(),
        awardDetails: awardDetails.trim(),
        projectTitle: projectTitle.trim() || undefined,
        addedBy: isEditing
          ? initialWinner?.addedBy || currentUser.name || 'Department Administration'
          : currentUser.name || 'Department Administration',
      };

      if (isEditing && initialWinner) {
        await updateEventWinner(initialWinner.winnerId, winnerPayload);
        onWinnerSaved?.(initialWinner.winnerId);
        onWinnerAdded?.(initialWinner.winnerId);
      } else {
        const winnerId = await addEventWinner(winnerPayload);
        onWinnerSaved?.(winnerId);
        onWinnerAdded?.(winnerId);
      }

      onClose();
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || 'Failed to save event winner.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Edit Competition Winner' : 'Add Wall of Fame Honoree'}
      description="Recognize hackathon champions, contest winners, and excellence honorees."
      size="md"
      mode="adaptive"
      footer={
        <div className="flex items-center justify-end gap-2 w-full">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="winner-editor-form"
            variant="primary"
            loading={isSubmitting}
          >
            {isEditing ? 'Save Updates' : 'Publish Honoree'}
          </Button>
        </div>
      }
    >
      <form id="winner-editor-form" onSubmit={handleSubmit} className="space-y-4">
        {errorMsg && (
          <div className="p-3 rounded-xl bg-[var(--danger-soft)] border border-[var(--danger)]/30 text-xs font-medium text-[var(--danger)]">
            {errorMsg}
          </div>
        )}

        {/* 1. Event Selection */}
        <div className="p-3.5 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] space-y-2.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <label className="text-xs font-semibold text-[var(--text-primary)]">
              1. Competition / Event
            </label>
            <button
              type="button"
              onClick={() => setUseCustomEvent(!useCustomEvent)}
              className="text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
            >
              {useCustomEvent ? 'Choose from Portal Events' : 'Enter Custom Title'}
            </button>
          </div>

          {useCustomEvent ? (
            <Input
              placeholder="e.g. Annual Inter-College Ideathon"
              value={customEventTitle}
              onChange={(e) => setCustomEventTitle(e.target.value)}
            />
          ) : (
            <Select
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
            >
              {events.map((ev) => (
                <option key={ev.eventId} value={ev.eventId}>
                  {ev.title} ({ev.date})
                </option>
              ))}
            </Select>
          )}
        </div>

        {/* 2. Student Lookup */}
        <div className="p-3.5 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] space-y-2.5">
          <label className="text-xs font-semibold text-[var(--text-primary)] block">
            2. Select Student Winner *
          </label>

          {selectedStudent ? (
            <div className="p-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)] flex items-center justify-between gap-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={
                    selectedStudent.profile_pic ||
                    `https://api.dicebear.com/9.x/notionists/svg?seed=${selectedStudent.rollNumber || selectedStudent.uid}`
                  }
                  alt={selectedStudent.name}
                  className="w-9 h-9 rounded-xl object-cover shrink-0 border border-[var(--border-subtle)]"
                />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                    {selectedStudent.name}
                  </div>
                  <div className="text-[11px] font-mono text-[var(--text-muted)] truncate">
                    {selectedStudent.rollNumber || 'N/A'} ·{' '}
                    {selectedStudent.department || activeTenant?.shortCode || 'Department'}
                  </div>
                </div>
              </div>

              <Button
                type="button"
                size="sm"
                variant="ghost"
                leftIcon={<X className="w-3.5 h-3.5" />}
                onClick={() => {
                  setSelectedStudent(null);
                  setIsStudentDropdownOpen(true);
                }}
              >
                Change
              </Button>
            </div>
          ) : (
            <div className="space-y-2">
              <Input
                leftIcon={<Search className="w-4 h-4" />}
                placeholder="Search student by name or roll number…"
                value={studentSearch}
                onFocus={() => setIsStudentDropdownOpen(true)}
                onChange={(e) => {
                  setStudentSearch(e.target.value);
                  setIsStudentDropdownOpen(true);
                }}
              />

              {isStudentDropdownOpen && (
                <div className="max-h-48 overflow-y-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--surface)] divide-y divide-[var(--border-subtle)]/60">
                  {filteredStudents.length === 0 ? (
                    <EmptyState
                      icon={<User className="w-4 h-4" />}
                      title="No matching students"
                      description={`No student matched "${studentSearch}".`}
                      className="py-5"
                    />
                  ) : (
                    filteredStudents.map((st) => (
                      <button
                        key={st.uid}
                        type="button"
                        onClick={() => {
                          setSelectedStudent(st);
                          setIsStudentDropdownOpen(false);
                        }}
                        className="w-full p-2.5 hover:bg-[var(--surface-subtle)] flex items-center justify-between gap-2 text-left transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <img
                            src={
                              st.profile_pic ||
                              `https://api.dicebear.com/9.x/notionists/svg?seed=${st.rollNumber || st.uid}`
                            }
                            alt=""
                            className="w-8 h-8 rounded-lg object-cover shrink-0 border border-[var(--border-subtle)]"
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                              {st.name}
                            </div>
                            <div className="text-[11px] font-mono text-[var(--text-muted)] truncate">
                              {st.rollNumber || 'N/A'} ·{' '}
                              {st.department || activeTenant?.shortCode || 'Department'}
                            </div>
                          </div>
                        </div>
                        <Badge variant="neutral">Select</Badge>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* 3. Podium Tier */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5">
            <Trophy className="w-3.5 h-3.5 text-[var(--warning)]" />
            <span>3. Position / Prize Rank *</span>
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {POSITION_PRESETS.map((item) => {
              const selected = position === item.label;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => handlePositionChange(item.label)}
                  className={`p-2.5 rounded-xl border text-center transition-colors cursor-pointer space-y-1 ${
                    selected
                      ? 'bg-[var(--accent)] text-[var(--accent-contrast)] border-transparent font-semibold'
                      : 'bg-[var(--surface-subtle)] text-[var(--text-primary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className="text-base">{item.icon}</div>
                  <div className="text-[11px] leading-tight">{item.label}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 4. Prize & Project Details */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            label="Badge / Prize Title *"
            required
            value={prizeTitle}
            onChange={(e) => setPrizeTitle(e.target.value)}
            placeholder="e.g. 🏆 1st Prize • Champion"
          />
          <Input
            label="Project / Innovation Title"
            leftIcon={<Sparkles className="w-4 h-4" />}
            value={projectTitle}
            onChange={(e) => setProjectTitle(e.target.value)}
            placeholder="Optional project title"
          />
        </div>

        <Input
          label="Award Details"
          value={awardDetails}
          onChange={(e) => setAwardDetails(e.target.value)}
          placeholder="e.g. ₹5,000 Cash Prize + Trophy + Certificate"
        />
      </form>
    </Dialog>
  );
}
