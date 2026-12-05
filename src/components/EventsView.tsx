import React, { useState, useEffect } from 'react';
import {
  Search,
  Plus,
  Calendar,
  MapPin,
  Award,
  FileText,
  RotateCw,
  Lock,
  Unlock,
  Check,
  CalendarDays,
  LayoutGrid,
} from 'lucide-react';
import FlipCard from './FlipCard';
import EventTicketModal from './EventTicketModal';
import EventCalendarView from './events/EventCalendarView';
import EventDetailModal from './events/EventDetailModal';
import EventFormModal from './events/EventFormModal';
import CoordinatorPickerModal from './events/CoordinatorPickerModal';
import { fireConfetti } from '../utils/confetti';
import {
  UserProfile,
  DepartmentEvent,
  EventRegistration,
  IssuedCertificate,
  AppBranding,
  Tenant,
  isSuperAdmin as checkIsSuperAdmin,
} from '../types';
import {
  createEvent,
  createRegistration,
  updateRegistrationStatus,
  updateRegistrationTeamMembers,
  deleteRegistration,
  deleteCertificate,
  deleteEvent,
  updateEvent,
  subscribeToCertificates,
  generateBatchCertificatesForEvent,
  findUserForLogin,
} from '../firebase';
import { Button, Badge, Input, EmptyState, SkeletonCard } from './ui';
import { getCategoryBadgeVariant } from '../utils/uiHelpers';

interface EventsViewProps {
  user: UserProfile;
  allUsers: UserProfile[];
  events: DepartmentEvent[];
  registrations: EventRegistration[];
  refreshEvents: () => void;
  refreshRegistrations: () => void;
  selectedEvent: DepartmentEvent | null;
  setSelectedEvent: (event: DepartmentEvent | null) => void;
  isLoading?: boolean;
  onMessageCoordinator?: (roll: string) => void;
  branding?: AppBranding;
  activeTenantId?: string;
  activeTenant?: Tenant | null;
}

function toTime24(timeStr: string): string {
  if (!timeStr) return '';
  const trimmed = timeStr.trim();
  const match24 = trimmed.match(/^([0-1]?[0-9]|2[0-3]):([0-5][0-9])$/);
  if (match24) {
    return `${match24[1].padStart(2, '0')}:${match24[2]}`;
  }
  const match12 = trimmed.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (match12) {
    let hours = parseInt(match12[1], 10);
    const minutes = match12[2];
    const modifier = match12[3]?.toUpperCase();
    if (modifier === 'PM' && hours < 12) hours += 12;
    if (modifier === 'AM' && hours === 12) hours = 0;
    return `${String(hours).padStart(2, '0')}:${minutes}`;
  }
  return '';
}

function toTime12(time24: string): string {
  if (!time24) return '';
  const [hStr, mStr] = time24.split(':');
  if (!hStr || !mStr) return time24;
  let hours = parseInt(hStr, 10);
  const modifier = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12 || 12;
  return `${String(hours).padStart(2, '0')}:${mStr} ${modifier}`;
}

function calcEndTime(startStr: string, durationStr: string): string {
  const time24 = toTime24(startStr);
  if (!time24) return '';
  const [hStr, mStr] = time24.split(':');
  const hours = parseInt(hStr, 10);
  const minutes = parseInt(mStr, 10);

  let addMinutes = 0;
  const hourMatch = durationStr.match(/(\d+(?:\.\d+)?)\s*(?:h|hr|hour|hours)/i);
  const minMatch = durationStr.match(/(\d+)\s*(?:m|min|minute|minutes)/i);

  if (hourMatch) {
    addMinutes += Math.round(parseFloat(hourMatch[1]) * 60);
  } else if (minMatch) {
    addMinutes += parseInt(minMatch[1], 10);
  } else {
    const rawNum = parseFloat(durationStr);
    if (!isNaN(rawNum) && rawNum > 0) {
      addMinutes += Math.round(rawNum * 60);
    }
  }

  if (addMinutes <= 0) return '';
  const totalMin = hours * 60 + minutes + addMinutes;
  const endH = Math.floor(totalMin / 60) % 24;
  const endM = totalMin % 60;
  return toTime12(`${String(endH).padStart(2, '0')}:${String(endM).padStart(2, '0')}`);
}

function calcDurationFromTimes(startStr: string, endStr: string): string {
  const start24 = toTime24(startStr);
  const end24 = toTime24(endStr);
  if (!start24 || !end24) return '';

  const [sH, sM] = start24.split(':').map(Number);
  const [eH, eM] = end24.split(':').map(Number);

  const startTotal = sH * 60 + sM;
  let endTotal = eH * 60 + eM;
  if (endTotal <= startTotal) {
    endTotal += 24 * 60;
  }

  const diffMinutes = endTotal - startTotal;
  if (diffMinutes <= 0) return '';

  const hours = Math.floor(diffMinutes / 60);
  const mins = diffMinutes % 60;
  if (hours > 0 && mins > 0) return `${hours}h ${mins}m`;
  if (hours > 0) return `${hours} Hour${hours > 1 ? 's' : ''}`;
  return `${mins} Mins`;
}

const CATEGORIES = [
  'All',
  'Workshops',
  'Hackathons',
  'Seminars',
  'Cultural Events',
  'Club Meetings',
];

export default function EventsView({
  user,
  allUsers,
  events,
  registrations,
  refreshEvents,
  refreshRegistrations,
  selectedEvent,
  setSelectedEvent,
  isLoading,
  onMessageCoordinator,
  branding,
  activeTenantId,
  activeTenant,
}: EventsViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [eventImageIdx, setEventImageIdx] = useState(0);
  const [activeCategory, setActiveCategory] = useState<string>('All');
  const [showTicketModal, setShowTicketModal] = useState(false);

  // Add/Edit Event Form State
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [eventTitle, setEventTitle] = useState('');
  const [eventCategory, setEventCategory] =
    useState<DepartmentEvent['category']>('Workshops');
  const [eventDescription, setEventDescription] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [eventStartTime, setEventStartTime] = useState('');
  const [eventEndTime, setEventEndTime] = useState('');
  const [eventDuration, setEventDuration] = useState('');
  const [eventVenue, setEventVenue] = useState('');
  const [eventFaculty, setEventFaculty] = useState('');
  const [eventStudent, setEventStudent] = useState('');
  const [eventMaxParticipants, setEventMaxParticipants] = useState(100);
  const [eventDeadline, setEventDeadline] = useState('');
  const [eventPoster, setEventPoster] = useState('');
  const [eventPosterOrientation, setEventPosterOrientation] = useState<
    'auto' | 'portrait' | 'landscape'
  >('auto');
  const [posterOrientations, setPosterOrientations] = useState<
    Record<string, 'portrait' | 'landscape'>
  >({});
  const [posterMeta, setPosterMeta] = useState<
    Record<
      string,
      { orientation: 'portrait' | 'landscape'; ratio: number; width?: number; height?: number }
    >
  >({});
  const [eventImages, setEventImages] = useState<string[]>([]);
  const [eventRules, setEventRules] = useState('');
  const [eventReqs, setEventReqs] = useState('');
  const [eventIsTeamBased, setEventIsTeamBased] = useState(false);
  const [eventMaxTeamSize, setEventMaxTeamSize] = useState(4);
  const [eventIsRegistrationClosed, setEventIsRegistrationClosed] = useState(false);

  // Coordinator Picker State
  const [showCoordPickerModal, setShowCoordPickerModal] = useState(false);
  const [coordSearchQuery, setCoordSearchQuery] = useState('');
  const [coordFilterRole, setCoordFilterRole] = useState<
    'all' | 'coordinator' | 'associate' | 'student'
  >('all');

  // Registration & Certificate State
  const [teamName, setTeamName] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);
  const [isWithdrawing, setIsWithdrawing] = useState(false);
  const [teamMembersInput, setTeamMembersInput] = useState<
    { name: string; rollNumber: string; year: string; section: string; phone: string }[]
  >([]);
  const [draftRoll, setDraftRoll] = useState('');
  const [regFeedback, setRegFeedback] = useState('');
  const [dbCertificates, setDbCertificates] = useState<IssuedCertificate[]>([]);
  const [isGeneratingBatch, setIsGeneratingBatch] = useState(false);
  const [batchFeedback, setBatchFeedback] = useState('');

  const resolvedTenantId = activeTenantId || user.tenantId;

  useEffect(() => {
    const unsub = subscribeToCertificates((certs) => {
      setDbCertificates(certs);
    }, resolvedTenantId);
    return () => unsub();
  }, [resolvedTenantId]);

  // Display view mode state
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');

  const getInitialCalendarDate = () => {
    if (events.length > 0) {
      const sorted = [...events].sort(
        (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
      );
      const nextEvent = sorted.find((e) => new Date(e.date).getTime() >= Date.now()) || sorted[0];
      if (nextEvent) return new Date(nextEvent.date);
    }
    return new Date();
  };
  const [calendarDate, setCalendarDate] = useState<Date>(() => getInitialCalendarDate());

  useEffect(() => {
    events.forEach((ev) => {
      const url = ev.posterImage;
      if (!url || posterMeta[url]) return;
      const img = new Image();
      img.onload = () => {
        const nw = img.naturalWidth || 1;
        const nh = img.naturalHeight || 1;
        const orient = nh > nw ? 'portrait' : 'landscape';
        const ratio = nh / nw;
        setPosterMeta((prev) => ({
          ...prev,
          [url]: { orientation: orient, ratio, width: nw, height: nh },
        }));
        setPosterOrientations((prev) =>
          prev[url] === orient ? prev : { ...prev, [url]: orient }
        );
      };
      img.src = url;
    });
  }, [events]);

  const canManageEvents =
    user.role === 'admin' ||
    user.role === 'president' ||
    checkIsSuperAdmin(user) ||
    (user.role === 'associate' && Boolean(user.powers?.canManageEvents));

  const isManagementRole =
    user.role === 'admin' ||
    checkIsSuperAdmin(user) ||
    user.uid === 'admin_master' ||
    user.uid === 'user_admin_syed';

  const canToggleRegistration = (targetEvent?: DepartmentEvent | null): boolean => {
    if (!targetEvent || !user) return false;
    if (checkIsSuperAdmin(user)) return true;
    if (user.role === 'admin' || user.role === 'president') return true;
    if (user.role === 'associate' && user.powers?.canManageEvents) return true;
    if (user.role === 'coordinator' && user.assignedEvents?.includes(targetEvent.eventId)) {
      return true;
    }
    return false;
  };

  const filteredEvents = events.filter((e) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      e.title.toLowerCase().includes(q) ||
      e.description.toLowerCase().includes(q) ||
      e.venue.toLowerCase().includes(q) ||
      (e.studentCoordinators || '').toLowerCase().includes(q);
    const matchesCategory = activeCategory === 'All' || e.category === activeCategory;
    return matchesSearch && matchesCategory;
  });

  const openCreateForm = () => {
    setEditingEventId(null);
    setEventTitle('');
    setEventCategory('Workshops');
    setEventDescription('');
    setEventDate('');
    setEventStartTime('');
    setEventEndTime('');
    setEventDuration('');
    setEventVenue('');
    setEventFaculty('');
    setEventStudent('');
    setEventMaxParticipants(100);
    setEventDeadline('');
    setEventPoster('');
    setEventPosterOrientation('auto');
    setEventImages([]);
    setEventRules('');
    setEventReqs('');
    setEventIsTeamBased(false);
    setEventMaxTeamSize(4);
    setEventIsRegistrationClosed(false);
    setShowAddForm(true);
  };

  const openEditForm = (evt: DepartmentEvent) => {
    setEditingEventId(evt.eventId);
    setEventTitle(evt.title);
    setEventCategory(evt.category);
    setEventDescription(evt.description);
    setEventDate(evt.date);
    setEventStartTime(evt.startTime);
    let resolvedEnd = evt.endTime === 'N/A' ? '' : evt.endTime || '';
    if (!resolvedEnd && evt.startTime && evt.duration) {
      resolvedEnd = calcEndTime(evt.startTime, evt.duration);
    }
    setEventEndTime(resolvedEnd);
    const resolvedDur =
      evt.duration ||
      (evt.startTime && resolvedEnd ? calcDurationFromTimes(evt.startTime, resolvedEnd) : '');
    setEventDuration(resolvedDur);
    setEventVenue(evt.venue);
    setEventFaculty(
      evt.facultyCoordinator === 'Dr. XYZ Prasad' || evt.facultyCoordinator === 'TBA'
        ? ''
        : evt.facultyCoordinator
    );
    setEventStudent(evt.studentCoordinators === user.name ? '' : evt.studentCoordinators);
    setEventMaxParticipants(evt.maxParticipants);
    setEventDeadline(evt.registrationDeadline === evt.date ? '' : evt.registrationDeadline);
    setEventPoster(evt.posterImage.includes('unsplash') ? '' : evt.posterImage);
    setEventPosterOrientation(evt.posterOrientation || 'auto');
    setEventImages(evt.images || []);
    setEventRules(evt.rules || '');
    setEventReqs(evt.requirements || '');
    setEventIsTeamBased(evt.isTeamBased || false);
    setEventMaxTeamSize(evt.maxTeamSize || 4);
    setEventIsRegistrationClosed(Boolean(evt.isRegistrationClosed));
    setShowAddForm(true);
  };

  const selectedCoordNames = eventStudent
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const toggleCoordinatorName = (name: string) => {
    const current = eventStudent.split(',').map((s) => s.trim()).filter(Boolean);
    const exists = current.some((n) => n.toLowerCase() === name.toLowerCase());
    const next = exists
      ? current.filter((n) => n.toLowerCase() !== name.toLowerCase())
      : [...current, name];
    setEventStudent(next.join(', '));
  };

  const removeCoordinatorName = (nameToRemove: string) => {
    const current = eventStudent.split(',').map((s) => s.trim()).filter(Boolean);
    setEventStudent(
      current.filter((n) => n.toLowerCase() !== nameToRemove.toLowerCase()).join(', ')
    );
  };

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventTitle || !eventDate || !eventStartTime || !eventVenue) return;

    try {
      const defaultPoster =
        'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=800&h=450&q=80';
      const finalPoster =
        eventPoster || (eventImages.length > 0 ? eventImages[0] : defaultPoster);
      const resolvedOrientation =
        eventPosterOrientation !== 'auto'
          ? eventPosterOrientation
          : posterOrientations[finalPoster] || 'landscape';

      const computedDuration =
        eventStartTime && eventEndTime
          ? calcDurationFromTimes(eventStartTime, eventEndTime)
          : eventDuration || '3 Hours';

      if (editingEventId) {
        const existingEvent = events.find((ev) => ev.eventId === editingEventId);
        if (!existingEvent) return;

        const updatedEvent: DepartmentEvent = {
          ...existingEvent,
          title: eventTitle,
          category: eventCategory,
          description: eventDescription,
          date: eventDate,
          startTime: eventStartTime,
          endTime: eventEndTime || 'N/A',
          duration: computedDuration || '3 Hours',
          venue: eventVenue,
          facultyCoordinator: eventFaculty.trim() || 'TBA',
          studentCoordinators: eventStudent || user.name,
          maxParticipants: Number(eventMaxParticipants),
          registrationDeadline: eventDeadline || eventDate,
          posterImage: finalPoster,
          posterOrientation: resolvedOrientation,
          images: eventImages.length > 0 ? eventImages : undefined,
          rules: eventRules,
          requirements: eventReqs,
          isTeamBased: eventIsTeamBased,
          maxTeamSize: eventIsTeamBased ? Number(eventMaxTeamSize) : 1,
          isRegistrationClosed: eventIsRegistrationClosed,
        };

        await updateEvent(updatedEvent);
        if (selectedEvent?.eventId === editingEventId) {
          setSelectedEvent(updatedEvent);
        }
      } else {
        const newEvent: DepartmentEvent = {
          eventId: `event_${Date.now()}`,
          tenantId: resolvedTenantId,
          title: eventTitle,
          category: eventCategory,
          description: eventDescription,
          date: eventDate,
          startTime: eventStartTime,
          endTime: eventEndTime || 'N/A',
          duration: computedDuration || '3 Hours',
          venue: eventVenue,
          facultyCoordinator: eventFaculty.trim() || 'TBA',
          studentCoordinators: eventStudent || user.name,
          maxParticipants: Number(eventMaxParticipants),
          registrationDeadline: eventDeadline || eventDate,
          posterImage: finalPoster,
          posterOrientation: resolvedOrientation,
          images: eventImages.length > 0 ? eventImages : undefined,
          rules: eventRules,
          requirements: eventReqs,
          createdAt: new Date().toISOString(),
          isTeamBased: eventIsTeamBased,
          maxTeamSize: eventIsTeamBased ? Number(eventMaxTeamSize) : 1,
          isRegistrationClosed: eventIsRegistrationClosed,
        };
        await createEvent(newEvent);
      }

      refreshEvents();
      setShowAddForm(false);
      setEditingEventId(null);
      setEventTitle('');
      setEventDescription('');
      setEventDate('');
      setEventStartTime('');
      setEventEndTime('');
      setEventVenue('');
      setEventRules('');
      setEventReqs('');
      setEventPoster('');
      setEventImages([]);
      setEventIsTeamBased(false);
      setEventMaxTeamSize(4);
    } catch (err) {
      console.error(err);
    }
  };

  const eventRegistrations = selectedEvent
    ? registrations.filter((r) => r.eventId === selectedEvent.eventId)
    : [];
  const userRegistration = selectedEvent
    ? registrations.find((r) => {
        if (r.eventId !== selectedEvent.eventId) return false;
        if (r.studentId === user.uid) return true;
        if (user.rollNumber && r.rollNumber?.toLowerCase() === user.rollNumber.toLowerCase()) {
          return true;
        }
        if (user.rollNumber && r.teamMembers) {
          return r.teamMembers.some(
            (m) =>
              m.rollNumber?.toLowerCase() === user.rollNumber?.toLowerCase() &&
              m.status !== 'Declined'
          );
        }
        return false;
      })
    : null;
  const isUserRegistered = Boolean(userRegistration);

  const isCapacityFull = Boolean(
    selectedEvent?.maxParticipants &&
      selectedEvent.maxParticipants > 0 &&
      eventRegistrations.length >= selectedEvent.maxParticipants
  );

  const isDeadlinePassed = (() => {
    if (!selectedEvent?.registrationDeadline) return false;
    const deadline = new Date(selectedEvent.registrationDeadline);
    return !isNaN(deadline.getTime()) && new Date() > deadline;
  })();

  const isSelectedEventCompleted = (() => {
    if (!selectedEvent?.date) return false;
    const eventDateObj = new Date(selectedEvent.date);
    if (isNaN(eventDateObj.getTime())) return false;
    let eventEndMs = eventDateObj.getTime();
    if (selectedEvent.endTime && selectedEvent.endTime !== 'N/A') {
      const parsed = new Date(`${selectedEvent.date} ${selectedEvent.endTime}`);
      if (!isNaN(parsed.getTime())) {
        eventEndMs = parsed.getTime();
      } else {
        eventDateObj.setHours(23, 59, 59, 999);
        eventEndMs = eventDateObj.getTime();
      }
    } else {
      eventDateObj.setHours(23, 59, 59, 999);
      eventEndMs = eventDateObj.getTime();
    }
    return Date.now() > eventEndMs;
  })();

  const handleToggleRegistrationStatus = async (
    targetEvent: DepartmentEvent,
    e?: React.MouseEvent
  ) => {
    if (e) e.stopPropagation();
    if (!canToggleRegistration(targetEvent)) {
      alert('You do not have permission to change the registration status for this event.');
      return;
    }
    const nextClosed = !targetEvent.isRegistrationClosed;
    const actionText = nextClosed ? 'CLOSE' : 'RE-OPEN';
    if (
      !window.confirm(
        `Are you sure you want to ${actionText} registrations for "${targetEvent.title}"?`
      )
    ) {
      return;
    }
    try {
      await updateEvent({
        eventId: targetEvent.eventId,
        tenantId: targetEvent.tenantId || resolvedTenantId,
        title: targetEvent.title,
        isRegistrationClosed: nextClosed,
      });
      if (selectedEvent?.eventId === targetEvent.eventId) {
        setSelectedEvent({
          ...selectedEvent,
          isRegistrationClosed: nextClosed,
        });
      }
      refreshEvents();
    } catch (err) {
      console.error('Failed to toggle event registration status:', err);
      alert('Failed to update registration status. Please try again.');
    }
  };

  const handleAddTeammateByRoll = async () => {
    if (!draftRoll.trim()) {
      setRegFeedback('Teammate Roll Number is required.');
      return;
    }
    const searchRoll = draftRoll.trim().toLowerCase();
    if (searchRoll === user.rollNumber?.toLowerCase()) {
      setRegFeedback('You cannot add yourself as a teammate.');
      return;
    }
    if (teamMembersInput.some((m) => m.rollNumber.toLowerCase() === searchRoll)) {
      setRegFeedback('Teammate is already added to the list.');
      return;
    }

    let teammateUser = allUsers.find((u) => u.rollNumber?.toLowerCase() === searchRoll);
    if (!teammateUser) {
      teammateUser = (await findUserForLogin(searchRoll, user.tenantId)) || undefined;
    }
    if (!teammateUser) {
      setRegFeedback(
        'No student found with this roll number. They must be registered in NotX Connect.'
      );
      return;
    }

    setRegFeedback('');
    setTeamMembersInput([
      ...teamMembersInput,
      {
        name: teammateUser.name,
        rollNumber: teammateUser.rollNumber || draftRoll.trim().toUpperCase(),
        year: teammateUser.year || 'N/A',
        section: teammateUser.section || 'A',
        phone: teammateUser.phone || 'N/A',
      },
    ]);
    setDraftRoll('');
  };

  const handleRegister = async () => {
    if (!selectedEvent) return;
    if (isManagementRole) {
      alert(
        'Administrative and Super Admin accounts are restricted from event participation to preserve audit integrity and accurate attendance records.'
      );
      return;
    }
    if (selectedEvent.isRegistrationClosed) {
      alert('Registration Closed: Event organizers have closed registrations for this event.');
      return;
    }
    if (isCapacityFull) {
      alert(
        `Registration Closed: This event has reached its maximum capacity of ${selectedEvent.maxParticipants} participants.`
      );
      return;
    }
    if (isDeadlinePassed) {
      alert(
        `Registration Closed: The deadline (${new Date(
          selectedEvent.registrationDeadline
        ).toLocaleDateString()}) for this event has passed.`
      );
      return;
    }
    if (isUserRegistered) {
      alert('You are already registered for this event.');
      return;
    }

    setIsRegistering(true);
    try {
      const regId = `${user.uid}_${selectedEvent.eventId}`;
      const newReg: EventRegistration = {
        registrationId: regId,
        studentId: user.uid,
        eventId: selectedEvent.eventId,
        status: 'Registered',
        appliedAt: new Date().toISOString(),
        studentName: user.name,
        rollNumber: user.rollNumber || 'N/A',
        phone: user.phone || 'N/A',
        year: user.year || '3rd Year',
        tenantId: selectedEvent.tenantId || resolvedTenantId,
        isTeam: Boolean(selectedEvent.isTeamBased),
      };

      if (selectedEvent.isTeamBased) {
        newReg.teamName = teamName || 'Unnamed Team';
        newReg.teamMembers = teamMembersInput;
      }

      await createRegistration(newReg);
      setTeamName('');
      setTeamMembersInput([]);
      refreshRegistrations();
      fireConfetti(3000);
      setShowTicketModal(true);
    } catch (err) {
      console.error(err);
    } finally {
      setIsRegistering(false);
    }
  };

  const handleRespondTeamInvite = async (status: 'Accepted' | 'Declined') => {
    if (!userRegistration) return;
    const updatedMembers =
      userRegistration.teamMembers?.map((m) =>
        m.rollNumber?.toLowerCase() === user.rollNumber?.toLowerCase()
          ? { ...m, status }
          : m
      ) || [];
    await updateRegistrationTeamMembers(userRegistration.registrationId, updatedMembers);
    refreshRegistrations();
  };

  const handleWithdraw = async () => {
    if (!selectedEvent || !userRegistration) return;
    if (userRegistration.status === 'Attended') {
      alert(
        'Attendance has already been marked as Present for this event. Verified attendance records cannot be self-withdrawn.'
      );
      return;
    }
    if (isSelectedEventCompleted) {
      alert('This event has already concluded. Registrations cannot be withdrawn once an event has ended.');
      return;
    }

    const isLeaderOrSolo = userRegistration.studentId === user.uid;
    const myCert = dbCertificates.find(
      (c) =>
        c.eventId === selectedEvent.eventId &&
        (c.studentId === user.uid ||
          (user.rollNumber && c.rollNumber.toUpperCase() === user.rollNumber.toUpperCase()))
    );

    let confirmPrompt = isLeaderOrSolo
      ? `Withdraw your registration for "${selectedEvent.title}"? Your seat will be released.`
      : `Withdraw from team "${userRegistration.teamName || 'your team'}" for "${selectedEvent.title}"?`;

    if (myCert) {
      confirmPrompt +=
        '\n\nNote: An official certificate has already been issued for this event and will also be revoked.';
    }

    if (!window.confirm(confirmPrompt)) return;

    setIsWithdrawing(true);
    try {
      if (isLeaderOrSolo) {
        await deleteRegistration(userRegistration.registrationId);
      } else {
        const updatedMembers =
          userRegistration.teamMembers?.map((m) =>
            m.rollNumber?.toLowerCase() === user.rollNumber?.toLowerCase()
              ? { ...m, status: 'Declined' as const }
              : m
          ) || [];
        await updateRegistrationTeamMembers(userRegistration.registrationId, updatedMembers);
      }

      if (myCert) {
        try {
          await deleteCertificate(myCert.certificateId);
        } catch (certErr) {
          console.error('Error deleting associated certificate:', certErr);
        }
      }
      refreshRegistrations();
    } catch (err) {
      console.error('Withdrawal error:', err);
      alert('Could not withdraw registration. Please check your network and try again.');
    } finally {
      setIsWithdrawing(false);
    }
  };

  const handleAttendance = async (
    regId: string,
    _currentStatus: 'Registered' | 'Attended' | 'Absent',
    newStatus: 'Registered' | 'Attended' | 'Absent'
  ) => {
    if (newStatus === 'Attended' && selectedEvent?.date) {
      const now = new Date();
      const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
        now.getDate()
      ).padStart(2, '0')}`;
      if (todayStr < selectedEvent.date) {
        alert(`Attendance check-in opens on the scheduled date (${selectedEvent.date}).`);
        return;
      }
    }
    try {
      await updateRegistrationStatus(regId, newStatus, user.email);
      refreshRegistrations();
    } catch (err) {
      console.error(err);
    }
  };

  const handleGenerateBatchInModal = async (eventId: string) => {
    setIsGeneratingBatch(true);
    try {
      const res = await generateBatchCertificatesForEvent(
        eventId,
        {
          events,
          registrations,
          allUsers,
          issuedBy: user.name || 'Department Administration',
        },
        resolvedTenantId
      );
      setBatchFeedback(
        `Batch complete: ${res.newlyIssued} new certificates generated (${res.alreadyIssued} already existed).`
      );
      refreshRegistrations();
    } catch (err) {
      console.error(err);
      setBatchFeedback('Failed to generate batch certificates.');
    } finally {
      setIsGeneratingBatch(false);
    }
  };

  const exportParticipantsToCSV = () => {
    if (!selectedEvent || eventRegistrations.length === 0) return;

    const headers = [
      'Student Name',
      'Roll Number',
      'Year',
      'Phone',
      'Team Name',
      'Teammates',
      'Registration Date',
      'Status',
    ];
    const rows = eventRegistrations.map((r) => [
      `"${(r.studentName || '').replace(/"/g, '""')}"`,
      `"${(r.rollNumber || '').replace(/"/g, '""')}"`,
      `"${(r.year || '').replace(/"/g, '""')}"`,
      `"'${(r.phone || '').replace(/"/g, '""')}"`,
      `"${(r.teamName || 'Individual').replace(/"/g, '""')}"`,
      `"${(
        r.teamMembers
          ? r.teamMembers
              .map((m) => `${m.name} (${m.rollNumber} - ${m.year} Sec ${m.section})`)
              .join('; ')
          : 'None'
      ).replace(/"/g, '""')}"`,
      `"${new Date(r.appliedAt).toLocaleDateString()}"`,
      `"${r.status}"`,
    ]);

    const csvString = [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute(
      'download',
      `NOTX_Participants_${selectedEvent.title.replace(/\s+/g, '_')}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDeleteEvent = async (evt: DepartmentEvent) => {
    try {
      await deleteEvent(evt.eventId, {
        uid: user.uid,
        email: user.email,
        name: user.name,
        role: user.role,
        isSuperAdmin: checkIsSuperAdmin(user),
      });
      setSelectedEvent(null);
      refreshEvents();
    } catch (err) {
      console.error('Failed to delete event', err);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto min-h-0 bg-[var(--bg)] text-[var(--text-primary)] scroll-smooth">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-32 lg:pb-12 space-y-6">
        {/* Editorial Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <span className="text-[11px] font-mono font-semibold uppercase tracking-widest text-[var(--accent)]">
              Campus Schedule & Passes
            </span>
            <h1 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-[var(--text-primary)]">
              Events Arena
            </h1>
            <p className="text-sm text-[var(--text-secondary)]">
              Discover hackathons, technical workshops, seminars, and department meetups.
            </p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            {/* Segmented Flip Cards / Calendar Toggle */}
            <div className="inline-flex p-1 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  viewMode === 'list'
                    ? 'bg-[var(--surface)] text-[var(--text-primary)] shadow-xs border border-[var(--border-subtle)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span>Cards</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('calendar')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  viewMode === 'calendar'
                    ? 'bg-[var(--surface)] text-[var(--text-primary)] shadow-xs border border-[var(--border-subtle)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <CalendarDays className="w-3.5 h-3.5" />
                <span>Calendar</span>
              </button>
            </div>

            {canManageEvents && (
              <Button
                type="button"
                variant="primary"
                leftIcon={<Plus className="w-4 h-4" />}
                onClick={openCreateForm}
              >
                Add Event
              </Button>
            )}
          </div>
        </div>

        {/* Search + Category Pills */}
        <div className="space-y-3">
          <Input
            leftIcon={<Search className="w-4 h-4" />}
            placeholder="Search events, venues, topics, or student coordinators…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />

          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            {CATEGORIES.map((cat) => {
              const selected = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer border ${
                    selected
                      ? 'bg-[var(--accent)] text-[var(--accent-contrast)] border-transparent font-semibold'
                      : 'bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Main Content: Calendar or Responsive Card Grid */}
        {viewMode === 'calendar' ? (
          <EventCalendarView
            calendarDate={calendarDate}
            events={filteredEvents}
            onPrevMonth={() =>
              setCalendarDate(
                new Date(calendarDate.getFullYear(), calendarDate.getMonth() - 1, 1)
              )
            }
            onNextMonth={() =>
              setCalendarDate(
                new Date(calendarDate.getFullYear(), calendarDate.getMonth() + 1, 1)
              )
            }
            onSelectDate={(d) => setCalendarDate(d)}
            onSelectEvent={(evt) => {
              setSelectedEvent(evt);
              setEventImageIdx(0);
            }}
          />
        ) : isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <SkeletonCard key={i} />
            ))}
          </div>
        ) : filteredEvents.length === 0 ? (
          <EmptyState
            icon={<Calendar className="w-6 h-6" />}
            title="No matching events found"
            description="Adjust your search query or category filter, or check back soon for upcoming sessions."
            action={
              <div className="flex items-center gap-2 flex-wrap justify-center">
                {(searchQuery || activeCategory !== 'All') && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSearchQuery('');
                      setActiveCategory('All');
                    }}
                  >
                    Clear Filters
                  </Button>
                )}
                {canManageEvents && (
                  <Button
                    variant="primary"
                    size="sm"
                    leftIcon={<Plus className="w-4 h-4" />}
                    onClick={openCreateForm}
                  >
                    Host New Event
                  </Button>
                )}
              </div>
            }
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 w-full items-start">
            {filteredEvents.map((event) => {
              const myReg = registrations.find((r) => {
                if (r.eventId !== event.eventId) return false;
                if (r.studentId === user.uid) return true;
                if (
                  user.rollNumber &&
                  r.rollNumber?.toLowerCase() === user.rollNumber.toLowerCase()
                ) {
                  return true;
                }
                if (user.rollNumber && r.teamMembers) {
                  return r.teamMembers.some(
                    (m) =>
                      m.rollNumber?.toLowerCase() === user.rollNumber?.toLowerCase() &&
                      m.status !== 'Declined'
                  );
                }
                return false;
              });
              const regCount = registrations.filter((r) => r.eventId === event.eventId).length;
              const isTeammate = myReg && user.rollNumber && myReg.studentId !== user.uid;
              const teammateObj =
                isTeammate && myReg
                  ? myReg.teamMembers?.find(
                      (m) => m.rollNumber?.toLowerCase() === user.rollNumber?.toLowerCase()
                    )
                  : null;
              const isPendingInvite =
                teammateObj && (teammateObj.status === 'Pending' || !teammateObj.status);

              const meta = posterMeta[event.posterImage];
              const isPortrait =
                event.posterOrientation === 'portrait' ||
                meta?.orientation === 'portrait' ||
                posterOrientations[event.posterImage] === 'portrait';

              const rawAspect =
                meta?.width && meta?.height
                  ? meta.width / meta.height
                  : meta?.ratio
                  ? 1 / meta.ratio
                  : isPortrait
                  ? 0.75
                  : 1.5;

              const clampedAspect = isPortrait
                ? Math.max(0.68, Math.min(0.85, rawAspect))
                : Math.max(1.25, Math.min(1.78, rawAspect));

              const cardAspect = clampedAspect.toFixed(3);
              const cardMaxHeight = isPortrait ? 415 : 275;
              const cardMinHeight = isPortrait ? 310 : 215;

              return (
                <div key={event.eventId} className="w-full">
                  <FlipCard
                    axis="y"
                    flipOnClick
                    draggable
                    tilt={false}
                    hoverScale={1.01}
                    aspectRatio={cardAspect}
                    maxHeight={cardMaxHeight}
                    minHeight={cardMinHeight}
                    radius={16}
                    background="var(--surface)"
                    color="var(--text-primary)"
                    shadow
                    shadowColor="#0f172a"
                    shadowOpacity={0.14}
                    front={
                      <div className="relative w-full h-full overflow-hidden flex flex-col justify-end group bg-neutral-950">
                        <img
                          src={event.posterImage}
                          alt={event.title}
                          onLoad={(e) => {
                            const img = e.currentTarget;
                            const nw = img.naturalWidth || 1;
                            const nh = img.naturalHeight || 1;
                            const orient = nh > nw ? 'portrait' : 'landscape';
                            const ratio = nh / nw;
                            setPosterMeta((prev) => {
                              if (
                                prev[event.posterImage]?.ratio === ratio &&
                                prev[event.posterImage]?.width === nw
                              ) {
                                return prev;
                              }
                              return {
                                ...prev,
                                [event.posterImage]: {
                                  orientation: orient,
                                  ratio,
                                  width: nw,
                                  height: nh,
                                },
                              };
                            });
                            if (posterOrientations[event.posterImage] !== orient) {
                              setPosterOrientations((prev) => ({
                                ...prev,
                                [event.posterImage]: orient,
                              }));
                            }
                          }}
                          className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 pointer-events-none"
                        />

                        {/* Smooth editorial gradient scrim */}
                        <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/90 via-black/60 to-transparent pointer-events-none z-10" />

                        {/* Top Badges */}
                        <div className="absolute top-3 inset-x-3 z-20 flex items-center justify-between gap-2 pointer-events-none">
                          {event.category ? (
                            <Badge variant={getCategoryBadgeVariant(event.category)}>
                              {event.category}
                            </Badge>
                          ) : (
                            <span />
                          )}

                          {event.isRegistrationClosed && (
                            <Badge variant="danger" icon={<Lock className="w-2.5 h-2.5" />}>
                              Reg Closed
                            </Badge>
                          )}
                        </div>

                        {/* Front Bottom Summary */}
                        <div className="relative z-20 p-3.5 space-y-1.5 pointer-events-none">
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-white/15 backdrop-blur-md text-white text-[11px] font-mono">
                              <Calendar className="w-3 h-3" />
                              {event.date}
                            </span>
                            <span className="inline-flex items-center gap-1 text-[10px] font-mono text-white/80">
                              <RotateCw className="w-3 h-3" />
                              Details
                            </span>
                          </div>

                          <h3 className="text-sm sm:text-base font-display font-bold text-white leading-snug line-clamp-2">
                            {event.title}
                          </h3>
                        </div>
                      </div>
                    }
                    back={
                      <div className="h-full p-3.5 flex flex-col justify-between overflow-y-auto bg-[var(--surface)] text-[var(--text-primary)] select-text">
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border-subtle)]">
                            <Badge variant={getCategoryBadgeVariant(event.category)}>
                              {event.category}
                            </Badge>
                            <span className="inline-flex items-center gap-1 text-[10px] font-mono text-[var(--text-muted)]">
                              <RotateCw className="w-3 h-3 text-[var(--accent)]" />
                              Poster
                            </span>
                          </div>

                          <div>
                            <h3 className="text-sm font-display font-bold text-[var(--text-primary)] leading-snug line-clamp-2">
                              {event.title}
                            </h3>
                            <p className="text-xs text-[var(--text-secondary)] mt-1 line-clamp-2 leading-relaxed">
                              {event.description}
                            </p>
                          </div>

                          <div className="grid grid-cols-2 gap-2 text-[11px]">
                            <div className="p-2 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)]">
                              <span className="text-[10px] font-mono text-[var(--text-muted)] flex items-center gap-1">
                                <Calendar className="w-3 h-3 text-[var(--accent)]" /> Schedule
                              </span>
                              <div className="font-semibold text-[var(--text-primary)] mt-0.5 truncate">
                                {event.date}
                              </div>
                              <div className="text-[10px] font-mono text-[var(--text-muted)] truncate">
                                {event.startTime}
                              </div>
                            </div>

                            <div className="p-2 rounded-xl bg-[var(--surface-subtle)] border border-[var(--border-subtle)]">
                              <span className="text-[10px] font-mono text-[var(--text-muted)] flex items-center gap-1">
                                <MapPin className="w-3 h-3 text-[var(--accent)]" /> Venue
                              </span>
                              <div className="font-semibold text-[var(--text-primary)] mt-0.5 truncate">
                                {event.venue.split(',')[0]}
                              </div>
                              <div className="text-[10px] font-mono text-[var(--text-muted)] truncate">
                                {regCount} / {event.maxParticipants} seats
                              </div>
                            </div>
                          </div>
                        </div>

                        <div className="pt-2.5 mt-2 border-t border-[var(--border-subtle)] space-y-2 shrink-0">
                          {myReg && (
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <Badge
                                variant={
                                  isPendingInvite
                                    ? 'warning'
                                    : myReg.status === 'Attended'
                                    ? 'success'
                                    : 'info'
                                }
                                icon={<Check className="w-3 h-3" />}
                              >
                                {isPendingInvite ? 'Team Invite' : myReg.status}
                              </Badge>

                              {myReg.status === 'Attended' &&
                                (() => {
                                  const myCert = dbCertificates.find(
                                    (c) =>
                                      c.eventId === event.eventId &&
                                      (c.studentId === user.uid ||
                                        (user.rollNumber &&
                                          c.rollNumber.toUpperCase() ===
                                            user.rollNumber.toUpperCase()))
                                  );
                                  const isCertUnlocked = Boolean(
                                    myCert && myCert.status !== 'Revoked'
                                  );
                                  return (
                                    <Badge
                                      variant={isCertUnlocked ? 'success' : 'warning'}
                                      icon={
                                        isCertUnlocked ? (
                                          <Award className="w-3 h-3" />
                                        ) : (
                                          <Lock className="w-3 h-3" />
                                        )
                                      }
                                    >
                                      {isCertUnlocked ? 'Cert Ready' : 'Cert Pending'}
                                    </Badge>
                                  );
                                })()}
                            </div>
                          )}

                          <div className="flex items-center gap-2">
                            <Button
                              data-no-flip="true"
                              type="button"
                              size="sm"
                              variant={event.isRegistrationClosed ? 'secondary' : 'primary'}
                              leftIcon={
                                event.isRegistrationClosed ? (
                                  <Lock className="w-3.5 h-3.5" />
                                ) : (
                                  <FileText className="w-3.5 h-3.5" />
                                )
                              }
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedEvent(event);
                                setEventImageIdx(0);
                              }}
                              className="flex-1"
                            >
                              {event.isRegistrationClosed ? 'View Details' : 'View & Register'}
                            </Button>

                            {canToggleRegistration(event) && (
                              <Button
                                data-no-flip="true"
                                type="button"
                                size="sm"
                                variant={event.isRegistrationClosed ? 'outline' : 'destructive'}
                                onClick={(e) => handleToggleRegistrationStatus(event, e)}
                                title={
                                  event.isRegistrationClosed
                                    ? 'Reopen Registration'
                                    : 'Close Registration'
                                }
                              >
                                {event.isRegistrationClosed ? (
                                  <Unlock className="w-3.5 h-3.5" />
                                ) : (
                                  <Lock className="w-3.5 h-3.5" />
                                )}
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    }
                  />
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Event Detail Modal */}
      <EventDetailModal
        selectedEvent={selectedEvent}
        onClose={() => setSelectedEvent(null)}
        user={user}
        allUsers={allUsers}
        registrations={registrations}
        dbCertificates={dbCertificates}
        posterOrientations={posterOrientations}
        eventImageIdx={eventImageIdx}
        setEventImageIdx={setEventImageIdx}
        isManagementRole={isManagementRole}
        canToggleRegistration={canToggleRegistration(selectedEvent)}
        onToggleRegistrationStatus={handleToggleRegistrationStatus}
        userRegistration={userRegistration}
        isCapacityFull={isCapacityFull}
        isDeadlinePassed={isDeadlinePassed}
        isSelectedEventCompleted={isSelectedEventCompleted}
        teamName={teamName}
        setTeamName={setTeamName}
        teamMembersInput={teamMembersInput}
        setTeamMembersInput={setTeamMembersInput}
        draftRoll={draftRoll}
        setDraftRoll={setDraftRoll}
        regFeedback={regFeedback}
        setRegFeedback={setRegFeedback}
        isRegistering={isRegistering}
        isWithdrawing={isWithdrawing}
        onRegister={handleRegister}
        onWithdraw={handleWithdraw}
        onOpenTicket={() => setShowTicketModal(true)}
        onRespondTeamInvite={handleRespondTeamInvite}
        onAddTeammateByRoll={handleAddTeammateByRoll}
        onAttendance={handleAttendance}
        isGeneratingBatch={isGeneratingBatch}
        batchFeedback={batchFeedback}
        setBatchFeedback={setBatchFeedback}
        onGenerateBatch={handleGenerateBatchInModal}
        onExportCSV={exportParticipantsToCSV}
        onOpenEdit={openEditForm}
        onDeleteEvent={handleDeleteEvent}
        onMessageCoordinator={onMessageCoordinator}
      />

      {/* Event Create / Edit Modal */}
      <EventFormModal
        isOpen={showAddForm}
        onClose={() => setShowAddForm(false)}
        editingEventId={editingEventId}
        allUsers={allUsers}
        activeTenant={activeTenant}
        eventTitle={eventTitle}
        setEventTitle={setEventTitle}
        eventCategory={eventCategory}
        setEventCategory={setEventCategory}
        eventDescription={eventDescription}
        setEventDescription={setEventDescription}
        eventDate={eventDate}
        setEventDate={setEventDate}
        eventStartTime={eventStartTime}
        setEventStartTime={setEventStartTime}
        eventEndTime={eventEndTime}
        setEventEndTime={setEventEndTime}
        eventDuration={eventDuration}
        setEventDuration={setEventDuration}
        eventVenue={eventVenue}
        setEventVenue={setEventVenue}
        eventFaculty={eventFaculty}
        setEventFaculty={setEventFaculty}
        eventStudent={eventStudent}
        setEventStudent={setEventStudent}
        eventMaxParticipants={eventMaxParticipants}
        setEventMaxParticipants={setEventMaxParticipants}
        eventDeadline={eventDeadline}
        setEventDeadline={setEventDeadline}
        eventPoster={eventPoster}
        setEventPoster={setEventPoster}
        eventPosterOrientation={eventPosterOrientation}
        setEventPosterOrientation={setEventPosterOrientation}
        eventImages={eventImages}
        setEventImages={setEventImages}
        eventRules={eventRules}
        setEventRules={setEventRules}
        eventReqs={eventReqs}
        setEventReqs={setEventReqs}
        eventIsTeamBased={eventIsTeamBased}
        setEventIsTeamBased={setEventIsTeamBased}
        eventMaxTeamSize={eventMaxTeamSize}
        setEventMaxTeamSize={setEventMaxTeamSize}
        eventIsRegistrationClosed={eventIsRegistrationClosed}
        setEventIsRegistrationClosed={setEventIsRegistrationClosed}
        selectedCoordNames={selectedCoordNames}
        onToggleCoordinatorName={toggleCoordinatorName}
        onRemoveCoordinatorName={removeCoordinatorName}
        onOpenCoordPicker={() => setShowCoordPickerModal(true)}
        onSubmit={handleCreateEvent}
        toTime24={toTime24}
        toTime12={toTime12}
        calcEndTime={calcEndTime}
        calcDurationFromTimes={calcDurationFromTimes}
      />

      {/* Coordinator Picker Modal */}
      <CoordinatorPickerModal
        isOpen={showCoordPickerModal}
        onClose={() => setShowCoordPickerModal(false)}
        allUsers={allUsers}
        activeTenant={activeTenant}
        searchQuery={coordSearchQuery}
        onSearchChange={setCoordSearchQuery}
        filterRole={coordFilterRole}
        onFilterRoleChange={setCoordFilterRole}
        selectedNames={selectedCoordNames}
        onToggleName={toggleCoordinatorName}
      />

      {/* Event Ticket Modal */}
      {showTicketModal && userRegistration && selectedEvent && (
        <EventTicketModal
          event={selectedEvent}
          registration={userRegistration}
          user={user}
          onClose={() => setShowTicketModal(false)}
          branding={branding}
        />
      )}
    </div>
  );
}
