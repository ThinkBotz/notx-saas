import React, { useState, useMemo } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Clock, MapPin, Lock, Users } from 'lucide-react';
import { DepartmentEvent } from '../../types';
import { Card, Badge, Button, EmptyState } from '../ui';
import { getCategoryBadgeVariant } from '../../utils/uiHelpers';

interface EventCalendarViewProps {
  calendarDate: Date;
  events: DepartmentEvent[];
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onSelectDate?: (date: Date) => void;
  onSelectEvent: (event: DepartmentEvent) => void;
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const WEEKDAYS_SHORT = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const WEEKDAYS_MD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function EventCalendarView({
  calendarDate,
  events,
  onPrevMonth,
  onNextMonth,
  onSelectDate,
  onSelectEvent,
}: EventCalendarViewProps) {
  const year = calendarDate.getFullYear();
  const month = calendarDate.getMonth();

  const { firstDayIndex, totalDays, daysArray } = useMemo(() => {
    const first = new Date(year, month, 1).getDay();
    const total = new Date(year, month + 1, 0).getDate();
    const arr: (number | null)[] = [];
    for (let i = 0; i < first; i++) arr.push(null);
    for (let d = 1; d <= total; d++) arr.push(d);
    return { firstDayIndex: first, totalDays: total, daysArray: arr };
  }, [year, month]);

  const now = new Date();
  const isCurrentMonth = now.getFullYear() === year && now.getMonth() === month;

  const [selectedDay, setSelectedDay] = useState<number | null>(() => {
    if (isCurrentMonth) return now.getDate();
    return 1;
  });

  const getEventsForDay = (day: number): DepartmentEvent[] => {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return events.filter((e) => e.date === dateStr);
  };

  const monthEvents = useMemo(() => {
    const prefix = `${year}-${String(month + 1).padStart(2, '0')}-`;
    return events
      .filter((e) => e.date?.startsWith(prefix))
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [events, year, month]);

  const selectedDayEvents = selectedDay ? getEventsForDay(selectedDay) : [];

  return (
    <Card padding="none" className="overflow-hidden">
      {/* Header Bar */}
      <div className="px-4 sm:px-5 py-3.5 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)] flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
            <CalendarIcon className="w-4.5 h-4.5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base sm:text-lg font-display font-bold text-[var(--text-primary)] truncate">
              {MONTH_NAMES[month]} {year}
            </h2>
            <p className="text-[11px] font-mono text-[var(--text-muted)]">
              {monthEvents.length} {monthEvents.length === 1 ? 'event' : 'events'} scheduled
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {onSelectDate && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                const today = new Date();
                onSelectDate(today);
                setSelectedDay(today.getDate());
              }}
            >
              Today
            </Button>
          )}
          <button
            type="button"
            onClick={onPrevMonth}
            className="w-8 h-8 rounded-lg bg-[var(--surface)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--text-primary)] flex items-center justify-center cursor-pointer transition-colors"
            aria-label="Previous month"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onNextMonth}
            className="w-8 h-8 rounded-lg bg-[var(--surface)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-[var(--text-primary)] flex items-center justify-center cursor-pointer transition-colors"
            aria-label="Next month"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Day of Week Strip */}
      <div className="grid grid-cols-7 border-b border-[var(--border-subtle)] bg-[var(--surface)]">
        {WEEKDAYS_MD.map((dayName, idx) => (
          <div
            key={dayName}
            className="py-2 text-center text-[11px] font-mono font-semibold uppercase tracking-wider text-[var(--text-muted)]"
          >
            <span className="hidden sm:inline">{dayName}</span>
            <span className="sm:hidden">{WEEKDAYS_SHORT[idx]}</span>
          </div>
        ))}
      </div>

      {/* Calendar Cells */}
      <div className="grid grid-cols-7 divide-x divide-y divide-[var(--border-subtle)]/70">
        {daysArray.map((day, index) => {
          const dayEvents = day ? getEventsForDay(day) : [];
          const isToday = isCurrentMonth && day === now.getDate();
          const isSelected = day !== null && day === selectedDay;

          return (
            <div
              key={`${firstDayIndex}-${totalDays}-${index}`}
              onClick={() => day && setSelectedDay(day)}
              className={`min-h-[54px] sm:min-h-[104px] p-1 sm:p-2 transition-colors relative ${
                day ? 'cursor-pointer hover:bg-[var(--surface-subtle)]/70' : 'bg-[var(--surface-subtle)]/40'
              } ${isSelected ? 'bg-[var(--accent-soft)]/50' : ''} ${
                isToday && !isSelected ? 'bg-[var(--surface-subtle)]' : ''
              }`}
            >
              {day && (
                <>
                  <div className="flex items-center justify-between mb-1">
                    <span
                      className={`text-[11px] sm:text-xs font-mono font-bold w-6 h-6 rounded-full flex items-center justify-center transition-colors ${
                        isToday
                          ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                          : isSelected
                          ? 'bg-[var(--text-primary)] text-[var(--surface)]'
                          : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      {day}
                    </span>
                    {dayEvents.length > 0 && (
                      <span className="hidden sm:inline-block text-[10px] font-mono font-semibold text-[var(--accent)]">
                        {dayEvents.length}
                      </span>
                    )}
                  </div>

                  {/* Mobile Compact Dots */}
                  {dayEvents.length > 0 && (
                    <div className="flex sm:hidden items-center justify-center gap-0.5 mt-0.5 flex-wrap">
                      {dayEvents.slice(0, 3).map((ev) => (
                        <span
                          key={ev.eventId}
                          className="w-1.5 h-1.5 rounded-full bg-[var(--accent)]"
                        />
                      ))}
                      {dayEvents.length > 3 && (
                        <span className="text-[8px] font-mono text-[var(--accent)] font-bold">
                          +
                        </span>
                      )}
                    </div>
                  )}

                  {/* Tablet & Desktop Event Pills */}
                  <div className="hidden sm:block space-y-1 max-h-[76px] overflow-y-auto">
                    {dayEvents.map((ev) => (
                      <button
                        key={ev.eventId}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectEvent(ev);
                        }}
                        className="w-full text-left px-1.5 py-1 rounded-md bg-[var(--surface)] border border-[var(--border-subtle)] hover:border-[var(--accent)] transition-colors cursor-pointer group"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[11px] font-semibold text-[var(--text-primary)] truncate group-hover:text-[var(--accent)]">
                            {ev.title}
                          </span>
                          {ev.isRegistrationClosed && (
                            <Lock className="w-2.5 h-2.5 text-[var(--danger)] shrink-0" />
                          )}
                        </div>
                        <div className="text-[9.5px] font-mono text-[var(--text-muted)] truncate">
                          {ev.startTime}
                        </div>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>

      {/* Selected Day Agenda (Always visible on mobile, compact summary on desktop) */}
      <div className="p-4 border-t border-[var(--border-subtle)] bg-[var(--surface-subtle)] space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-muted)]">
            {selectedDay
              ? `Schedule · ${MONTH_NAMES[month]} ${selectedDay}, ${year}`
              : 'Select a date'}
          </h3>
          <span className="text-[11px] font-mono text-[var(--text-muted)]">
            {selectedDayEvents.length} {selectedDayEvents.length === 1 ? 'event' : 'events'}
          </span>
        </div>

        {selectedDayEvents.length === 0 ? (
          <EmptyState
            icon={<CalendarIcon className="w-4 h-4" />}
            title="No events on this day"
            description="Tap any highlighted date with a dot indicator to inspect scheduled events."
            className="py-5"
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {selectedDayEvents.map((ev) => (
              <div
                key={ev.eventId}
                onClick={() => onSelectEvent(ev)}
                className="p-3 rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)] hover:border-[var(--accent)] transition-colors cursor-pointer flex items-start justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <Badge variant={getCategoryBadgeVariant(ev.category)}>{ev.category}</Badge>
                    {ev.isRegistrationClosed && (
                      <Badge variant="danger">Reg Closed</Badge>
                    )}
                  </div>
                  <h4 className="text-sm font-semibold text-[var(--text-primary)] truncate">
                    {ev.title}
                  </h4>
                  <div className="flex items-center gap-3 text-[11px] text-[var(--text-secondary)] flex-wrap">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3 text-[var(--accent)]" />
                      {ev.startTime}
                    </span>
                    <span className="inline-flex items-center gap-1 truncate">
                      <MapPin className="w-3 h-3 text-[var(--accent)]" />
                      {ev.venue}
                    </span>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[var(--text-muted)] shrink-0">
                  <Users className="w-3 h-3" />
                  {ev.maxParticipants}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}
