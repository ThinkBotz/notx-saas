import React from 'react';
import { GraduationCap, Sparkles, X, Clock, Lock, Unlock, Users, Image as ImageIcon } from 'lucide-react';
import { DepartmentEvent, Tenant, UserProfile } from '../../types';
import ImageUploader from '../ImageUploader';
import { Dialog, Button, Input, Textarea, Select, Switch, Badge } from '../ui';

const CATEGORIES: DepartmentEvent['category'][] = [
  'Workshops',
  'Hackathons',
  'Seminars',
  'Cultural Events',
  'Club Meetings',
];

const DURATION_PRESETS = ['1 Hour', '2 Hours', '3 Hours', '6 Hours', 'Full Day'];

export interface EventFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingEventId: string | null;
  allUsers: UserProfile[];
  activeTenant?: Tenant | null;
  eventTitle: string;
  setEventTitle: (val: string) => void;
  eventCategory: DepartmentEvent['category'];
  setEventCategory: (val: DepartmentEvent['category']) => void;
  eventDescription: string;
  setEventDescription: (val: string) => void;
  eventDate: string;
  setEventDate: (val: string) => void;
  eventStartTime: string;
  setEventStartTime: (val: string) => void;
  eventEndTime: string;
  setEventEndTime: (val: string) => void;
  eventDuration: string;
  setEventDuration: (val: string) => void;
  eventVenue: string;
  setEventVenue: (val: string) => void;
  eventFaculty: string;
  setEventFaculty: (val: string) => void;
  eventStudent: string;
  setEventStudent: (val: string) => void;
  eventMaxParticipants: number;
  setEventMaxParticipants: (val: number) => void;
  eventDeadline: string;
  setEventDeadline: (val: string) => void;
  eventPoster: string;
  setEventPoster: (val: string) => void;
  eventPosterOrientation: 'auto' | 'portrait' | 'landscape';
  setEventPosterOrientation: (val: 'auto' | 'portrait' | 'landscape') => void;
  eventImages: string[];
  setEventImages: (val: string[]) => void;
  eventRules: string;
  setEventRules: (val: string) => void;
  eventReqs: string;
  setEventReqs: (val: string) => void;
  eventIsTeamBased: boolean;
  setEventIsTeamBased: (val: boolean) => void;
  eventMaxTeamSize: number;
  setEventMaxTeamSize: (val: number) => void;
  eventIsRegistrationClosed: boolean;
  setEventIsRegistrationClosed: (val: boolean) => void;
  selectedCoordNames: string[];
  onToggleCoordinatorName: (name: string) => void;
  onRemoveCoordinatorName: (name: string) => void;
  onOpenCoordPicker: () => void;
  onSubmit: (e: React.FormEvent) => void;
  toTime24: (timeStr: string) => string;
  toTime12: (time24: string) => string;
  calcEndTime: (startStr: string, durationStr: string) => string;
  calcDurationFromTimes: (startStr: string, endStr: string) => string;
}

export default function EventFormModal({
  isOpen,
  onClose,
  editingEventId,
  allUsers,
  activeTenant,
  eventTitle,
  setEventTitle,
  eventCategory,
  setEventCategory,
  eventDescription,
  setEventDescription,
  eventDate,
  setEventDate,
  eventStartTime,
  setEventStartTime,
  eventEndTime,
  setEventEndTime,
  eventDuration,
  setEventDuration,
  eventVenue,
  setEventVenue,
  eventFaculty,
  setEventFaculty,
  eventStudent,
  setEventStudent,
  eventMaxParticipants,
  setEventMaxParticipants,
  eventDeadline,
  setEventDeadline,
  eventPoster,
  setEventPoster,
  eventPosterOrientation,
  setEventPosterOrientation,
  eventImages,
  setEventImages,
  eventRules,
  setEventRules,
  eventReqs,
  setEventReqs,
  eventIsTeamBased,
  setEventIsTeamBased,
  eventMaxTeamSize,
  setEventMaxTeamSize,
  eventIsRegistrationClosed,
  setEventIsRegistrationClosed,
  selectedCoordNames,
  onToggleCoordinatorName,
  onRemoveCoordinatorName,
  onOpenCoordPicker,
  onSubmit,
  toTime24,
  toTime12,
  calcEndTime,
  calcDurationFromTimes,
}: EventFormModalProps) {
  const facultyUsers = allUsers.filter((u) => u.role === 'faculty');
  const coordCandidates = allUsers.filter(
    (u) => u.role === 'coordinator' || u.role === 'associate'
  );

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={editingEventId ? 'Edit Event' : 'Create New Event'}
      description={
        editingEventId
          ? 'Update schedule, registration limits, coordinators, or event guidelines.'
          : 'Publish a new departmental event, hackathon, workshop, or club meetup.'
      }
      size="lg"
      mode="adaptive"
      footer={
        <div className="flex items-center justify-end gap-2.5 w-full">
          <Button type="button" variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="event-editor-form" variant="primary">
            {editingEventId ? 'Save Changes' : 'Publish Event'}
          </Button>
        </div>
      }
    >
      <form id="event-editor-form" onSubmit={onSubmit} className="space-y-5">
        {/* 1. Basic Information */}
        <section className="p-4 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] space-y-3.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--accent)]">
              1. Basic Information
            </h3>
            <span className="text-[11px] font-mono text-[var(--text-muted)]">Required *</span>
          </div>

          <Input
            label="Event Title *"
            required
            placeholder="e.g. Prompt Engineering Bootcamp"
            value={eventTitle}
            onChange={(e) => setEventTitle(e.target.value)}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Category *"
              value={eventCategory}
              onChange={(e) => setEventCategory(e.target.value as DepartmentEvent['category'])}
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </Select>

            <Input
              label="Venue *"
              required
              placeholder="e.g. Auditorium / Lab 204"
              value={eventVenue}
              onChange={(e) => setEventVenue(e.target.value)}
            />
          </div>

          <Textarea
            label="Description *"
            required
            rows={3}
            placeholder="Summarize topics, outcomes, speakers, or prizes…"
            value={eventDescription}
            onChange={(e) => setEventDescription(e.target.value)}
          />
        </section>

        {/* 2. Schedule, Timing & Capacity */}
        <section className="p-4 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] space-y-3.5">
          <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--accent)]">
            2. Schedule, Timing & Capacity
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="Event Date *"
              type="date"
              required
              value={eventDate}
              onChange={(e) => setEventDate(e.target.value)}
            />

            <Input
              label="Max Participants *"
              type="number"
              min={1}
              required
              value={eventMaxParticipants}
              onChange={(e) => setEventMaxParticipants(Number(e.target.value))}
            />

            <Input
              label="Registration Deadline"
              type="date"
              value={eventDeadline}
              onChange={(e) => setEventDeadline(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Start Time *"
              type="time"
              required
              value={toTime24(eventStartTime)}
              onChange={(e) => {
                const new12 = toTime12(e.target.value);
                setEventStartTime(new12);
                if (eventEndTime) {
                  const dur = calcDurationFromTimes(new12, eventEndTime);
                  if (dur) setEventDuration(dur);
                }
              }}
            />

            <Input
              label="End Time"
              type="time"
              value={toTime24(eventEndTime)}
              onChange={(e) => {
                const newEnd12 = toTime12(e.target.value);
                setEventEndTime(newEnd12);
                if (eventStartTime) {
                  const dur = calcDurationFromTimes(eventStartTime, newEnd12);
                  if (dur) setEventDuration(dur);
                }
              }}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-mono text-[var(--text-muted)] mr-1">
                Quick duration:
              </span>
              {DURATION_PRESETS.map((preset) => {
                const active = eventDuration === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      const calculatedEnd = calcEndTime(eventStartTime, preset);
                      if (calculatedEnd) setEventEndTime(calculatedEnd);
                      setEventDuration(preset);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[var(--accent)] text-[var(--accent-contrast)] border-transparent'
                        : 'bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {preset}
                  </button>
                );
              })}
            </div>

            {eventDuration && (
              <Badge variant="info" icon={<Clock className="w-3 h-3" />}>
                {eventDuration}
              </Badge>
            )}
          </div>
        </section>

        {/* 3. Participation Format & 4. Registration Availability */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <section className="p-4 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--accent)]">
                3. Participation Format
              </h3>
              <Users className="w-4 h-4 text-[var(--text-muted)]" />
            </div>

            <Switch
              checked={eventIsTeamBased}
              onChange={setEventIsTeamBased}
              label="Team-based event"
              description="Allow students to register in teams."
            />

            {eventIsTeamBased && (
              <Input
                label="Maximum Team Size"
                type="number"
                min={2}
                max={20}
                value={eventMaxTeamSize}
                onChange={(e) => setEventMaxTeamSize(Number(e.target.value))}
              />
            )}
          </section>

          <section className="p-4 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--accent)]">
                4. Registration Gate
              </h3>
              {eventIsRegistrationClosed ? (
                <Lock className="w-4 h-4 text-[var(--danger)]" />
              ) : (
                <Unlock className="w-4 h-4 text-[var(--success)]" />
              )}
            </div>

            <Switch
              checked={eventIsRegistrationClosed}
              onChange={setEventIsRegistrationClosed}
              label={eventIsRegistrationClosed ? 'Registrations closed' : 'Registrations open'}
              description="Toggle at any time to pause or resume signups."
            />
          </section>
        </div>

        {/* 5. Event Coordinators */}
        <section className="p-4 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] space-y-3.5">
          <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--accent)]">
            5. Event Coordinators
          </h3>

          <div className="space-y-2">
            <Input
              label="Faculty Coordinator"
              placeholder="e.g. Faculty Advisor Name"
              value={eventFaculty}
              onChange={(e) => setEventFaculty(e.target.value)}
            />
            {facultyUsers.length > 0 && (
              <div className="flex flex-wrap gap-1.5 items-center">
                <span className="text-[11px] font-mono text-[var(--text-muted)] mr-1">
                  Faculty directory:
                </span>
                {facultyUsers.map((f) => (
                  <button
                    key={f.uid}
                    type="button"
                    onClick={() => setEventFaculty(f.name)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer ${
                      eventFaculty.toLowerCase() === f.name.toLowerCase()
                        ? 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent)]/40 font-semibold'
                        : 'bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <GraduationCap className="w-3 h-3" />
                    <span>{f.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-[var(--border-subtle)] space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <label className="text-xs font-medium text-[var(--text-secondary)]">
                Student Coordinators
              </label>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                leftIcon={<Sparkles className="w-3.5 h-3.5" />}
                onClick={onOpenCoordPicker}
              >
                Pick from Directory
              </Button>
            </div>

            {selectedCoordNames.length > 0 && (
              <div className="flex flex-wrap gap-1.5 p-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)]">
                {selectedCoordNames.map((name) => {
                  const matched = allUsers.find(
                    (u) => u.name.toLowerCase() === name.toLowerCase()
                  );
                  return (
                    <span
                      key={name}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-primary)]"
                    >
                      <span>{name}</span>
                      {matched?.rollNumber && (
                        <span className="text-[10px] font-mono text-[var(--text-muted)]">
                          ({matched.rollNumber})
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => onRemoveCoordinatorName(name)}
                        className="text-[var(--text-muted)] hover:text-[var(--danger)] cursor-pointer"
                        title="Remove coordinator"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </span>
                  );
                })}
              </div>
            )}

            <Input
              placeholder="Comma-separated names, or pick from directory"
              value={eventStudent}
              onChange={(e) => setEventStudent(e.target.value)}
            />

            {coordCandidates.length > 0 && (
              <div className="flex flex-wrap gap-1.5 items-center">
                <span className="text-[11px] font-mono text-[var(--text-muted)] mr-1">
                  Quick add:
                </span>
                {coordCandidates.slice(0, 6).map((c) => {
                  const assigned = selectedCoordNames.some(
                    (n) => n.toLowerCase() === c.name.toLowerCase()
                  );
                  return (
                    <button
                      key={c.uid}
                      type="button"
                      onClick={() => onToggleCoordinatorName(c.name)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors cursor-pointer ${
                        assigned
                          ? 'bg-[var(--success-soft)] text-[var(--success)] border-[var(--success)]/30 font-semibold'
                          : 'bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {assigned ? `✓ ${c.name}` : `+ ${c.name}`}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* 6. Poster & Visuals */}
        <section className="p-4 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] space-y-3.5">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--accent)]">
              6. Poster & Event Gallery
            </h3>
            <ImageIcon className="w-4 h-4 text-[var(--text-muted)]" />
          </div>

          <ImageUploader
            maxFiles={5}
            buttonLabel="Upload Event Poster / Photos"
            initialImages={eventImages}
            onUploadSuccess={(urls) => {
              setEventImages(urls);
              if (urls.length > 0 && !eventPoster) {
                setEventPoster(urls[0]);
              }
            }}
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <Input
                label="Custom Poster URL (optional)"
                placeholder="https://…"
                value={eventPoster}
                onChange={(e) => setEventPoster(e.target.value)}
              />
            </div>
            <Select
              label="Poster Orientation"
              value={eventPosterOrientation}
              onChange={(e) =>
                setEventPosterOrientation(
                  e.target.value as 'auto' | 'portrait' | 'landscape'
                )
              }
            >
              <option value="auto">Auto-detect</option>
              <option value="landscape">Landscape</option>
              <option value="portrait">Portrait</option>
            </Select>
          </div>
        </section>

        {/* 7. Guidelines & Prerequisites */}
        <section className="p-4 rounded-2xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)] space-y-3.5">
          <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--accent)]">
            7. Guidelines & Requirements
          </h3>

          <Textarea
            label="Rules & Code of Conduct"
            rows={3}
            placeholder={`e.g. Open to registered ${activeTenant?.shortCode || 'department'} students. Bring student ID.`}
            value={eventRules}
            onChange={(e) => setEventRules(e.target.value)}
          />

          <Textarea
            label="Prerequisites / What to Bring"
            rows={2}
            placeholder="e.g. Laptop with Node.js installed, charger"
            value={eventReqs}
            onChange={(e) => setEventReqs(e.target.value)}
          />
        </section>
      </form>
    </Dialog>
  );
}
