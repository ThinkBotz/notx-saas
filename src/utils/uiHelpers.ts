import { EventRegistration, UserProfile, UserRole } from '../types';
import { BadgeVariant } from '../components/ui/Badge';

/**
 * Returns all registrations where the user is the primary registrant or an accepted/pending teammate.
 */
export function getUserRegistrations(
  registrations: EventRegistration[],
  user?: UserProfile | null
): EventRegistration[] {
  if (!user) return [];
  const cleanRoll = (user.rollNumber || '').trim().toUpperCase();
  return registrations.filter((r) => {
    if (r.studentId === user.uid) return true;
    if (cleanRoll && r.rollNumber?.trim().toUpperCase() === cleanRoll) return true;
    if (cleanRoll && r.teamMembers?.some((tm) => tm.rollNumber?.trim().toUpperCase() === cleanRoll)) {
      return true;
    }
    return false;
  });
}

/**
 * Unified semantic badge mapping for event, gallery, and announcement categories.
 */
export function getCategoryBadgeVariant(category?: string): BadgeVariant {
  switch (category) {
    case 'Hackathons':
    case 'Exam':
      return 'danger';
    case 'Workshops':
    case 'Workshop':
      return 'info';
    case 'Seminars':
    case 'Notice':
      return 'warning';
    case 'Cultural Events':
    case 'Result':
      return 'success';
    case 'Club Meetings':
    case 'News':
    default:
      return 'accent';
  }
}

/**
 * Unified semantic badge mapping for all user roles.
 */
export function getRoleBadgeVariant(role?: UserRole | string, isSuperAdmin?: boolean): BadgeVariant {
  if (isSuperAdmin) return 'danger';
  switch (role) {
    case 'admin':
      return 'danger';
    case 'president':
    case 'associate':
      return 'accent';
    case 'coordinator':
      return 'info';
    case 'faculty':
      return 'warning';
    case 'student':
    default:
      return 'success';
  }
}
