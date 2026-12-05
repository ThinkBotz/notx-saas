import React from 'react';
import {
  Home,
  Calendar,
  Image as ImageIcon,
  Megaphone,
  User,
  Users,
  IdCard,
  LifeBuoy,
  ShieldCheck,
  QrCode,
  MoreHorizontal,
} from 'lucide-react';
import { UserProfile, SUPER_ADMIN_EMAILS } from '../../types';

export interface NavItem {
  id: string;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  group: 'workspace' | 'community' | 'management';
}

export function isElevatedRole(user?: UserProfile | null): boolean {
  if (!user) return false;
  if (user.isSuperAdmin || SUPER_ADMIN_EMAILS.includes(user.email.toLowerCase())) return true;
  return ['admin', 'president', 'associate', 'coordinator'].includes(user.role);
}

export const ALL_NAV_ITEMS: Record<string, NavItem> = {
  home: { id: 'home', label: 'Dashboard', shortLabel: 'Home', icon: Home, group: 'workspace' },
  events: { id: 'events', label: 'Events', shortLabel: 'Events', icon: Calendar, group: 'workspace' },
  gallery: { id: 'gallery', label: 'Gallery', shortLabel: 'Gallery', icon: ImageIcon, group: 'workspace' },
  announcements: { id: 'announcements', label: 'Bulletins', shortLabel: 'Notices', icon: Megaphone, group: 'workspace' },
  members: { id: 'members', label: 'Member Directory', shortLabel: 'Members', icon: Users, group: 'community' },
  associates: { id: 'associates', label: 'Associate Badges', shortLabel: 'Badges', icon: IdCard, group: 'community' },
  contact: { id: 'contact', label: 'Help & Support', shortLabel: 'Support', icon: LifeBuoy, group: 'community' },
  profile: { id: 'profile', label: 'Profile & Passes', shortLabel: 'Profile', icon: User, group: 'community' },
  admin: { id: 'admin', label: 'Control Desk', shortLabel: 'Control', icon: ShieldCheck, group: 'management' },
  'admin-scan': { id: 'admin', label: 'QR Check-In', shortLabel: 'Scan QR', icon: QrCode, group: 'management' },
  more: { id: 'more', label: 'More', shortLabel: 'More', icon: MoreHorizontal, group: 'workspace' },
};

/**
 * Returns at most 5 prioritized Floating Dock destinations tailored to the user's role.
 */
export function getMobileDockItems(user?: UserProfile | null): NavItem[] {
  if (!user) {
    return [
      ALL_NAV_ITEMS.home,
      ALL_NAV_ITEMS.events,
      ALL_NAV_ITEMS.gallery,
      ALL_NAV_ITEMS.announcements,
      ALL_NAV_ITEMS.profile,
    ];
  }

  const isSuper = Boolean(user.isSuperAdmin || SUPER_ADMIN_EMAILS.includes(user.email.toLowerCase()));
  if (user.role === 'coordinator' && !isSuper) {
    return [
      ALL_NAV_ITEMS.home,
      ALL_NAV_ITEMS.events,
      ALL_NAV_ITEMS['admin-scan'],
      ALL_NAV_ITEMS.announcements,
      ALL_NAV_ITEMS.more,
    ];
  }

  if (isSuper || ['admin', 'president', 'associate'].includes(user.role)) {
    return [
      ALL_NAV_ITEMS.home,
      ALL_NAV_ITEMS.events,
      ALL_NAV_ITEMS.admin,
      ALL_NAV_ITEMS.announcements,
      ALL_NAV_ITEMS.more,
    ];
  }

  return [
    ALL_NAV_ITEMS.home,
    ALL_NAV_ITEMS.events,
    ALL_NAV_ITEMS.gallery,
    ALL_NAV_ITEMS.announcements,
    ALL_NAV_ITEMS.profile,
  ];
}

export interface SidebarGroup {
  title: string;
  items: NavItem[];
}

export function getDesktopSidebarGroups(user?: UserProfile | null): SidebarGroup[] {
  const groups: SidebarGroup[] = [
    {
      title: 'Workspace',
      items: [
        ALL_NAV_ITEMS.home,
        ALL_NAV_ITEMS.events,
        ALL_NAV_ITEMS.gallery,
        ALL_NAV_ITEMS.announcements,
      ],
    },
    {
      title: 'Community',
      items: [
        ALL_NAV_ITEMS.members,
        ALL_NAV_ITEMS.associates,
        ALL_NAV_ITEMS.contact,
      ],
    },
  ];

  if (isElevatedRole(user)) {
    const isCoordOnly =
      user?.role === 'coordinator' &&
      !user?.isSuperAdmin &&
      !SUPER_ADMIN_EMAILS.includes((user?.email || '').toLowerCase());

    groups.push({
      title: 'Management',
      items: [isCoordOnly ? ALL_NAV_ITEMS['admin-scan'] : ALL_NAV_ITEMS.admin],
    });
  }

  return groups;
}
