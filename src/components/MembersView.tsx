import React, { useState, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Mail,
  Linkedin,
  Shield,
  Award,
  Terminal,
  Heart,
  Calendar,
  Code2,
  Search,
  Coins,
  ArrowRight,
  Users,
} from 'lucide-react';
import {
  UserProfile,
  DepartmentEvent,
  AppBranding,
  DEFAULT_BRANDING,
  Tenant,
  PlatformDevConfig,
  DEFAULT_PLATFORM_BUILDERS,
  DEFAULT_PLATFORM_DEV_CONFIG,
  DEV_COLOR_PRESETS,
} from '../types';
import { subscribeToPlatformDevConfig } from '../firebase';
import { Card, Badge, Button, Input, Select, EmptyState } from './ui';
import { getRoleBadgeVariant } from '../utils/uiHelpers';

export { DEV_COLOR_PRESETS };

interface MembersViewProps {
  allUsers: UserProfile[];
  events: DepartmentEvent[];
  branding?: AppBranding;
  activeTenant?: Tenant | null;
  platformDevConfig?: PlatformDevConfig;
  embedded?: boolean;
}

const getExecutiveRank = (position?: string, role?: string): number => {
  if (role === 'president') return 1;
  const pos = (position || '').toLowerCase().trim();
  if (pos === 'president' || (pos.includes('president') && !pos.includes('vice'))) return 1;
  if (pos.includes('vice president') || pos.includes('vp')) return 2;
  if (pos.includes('general secretary') || pos.includes('gen sec')) return 3;
  if (pos.includes('joint secretary')) return 4;
  if (pos.includes('treasurer')) return 5;
  if (pos.includes('technical head') || pos.includes('technical lead') || pos.includes('tech lead')) return 10;
  if (pos.includes('event operations') || pos.includes('event lead') || pos.includes('event head')) return 11;
  if (pos.includes('pr &') || pos.includes('social media') || pos.includes('pr lead') || pos.includes('public relations')) return 12;
  if (pos.includes('design') || pos.includes('creative')) return 13;
  return 20;
};

const LeaderMemberCard = ({
  member,
  deptFallback,
}: {
  member: UserProfile;
  deptFallback: string;
}) => {
  const cleanName = member.name
    ? member.name.replace(/\s*\([A-Za-z0-9]+\)\s*$/, '').trim()
    : member.rollNumber || 'Member';

  return (
    <Card padding="sm" className="h-full flex items-start gap-3">
      <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0 bg-[var(--surface-subtle)] border border-[var(--border-subtle)]">
        <img
          src={
            member.profile_pic ||
            `https://api.dicebear.com/9.x/notionists/svg?seed=${member.rollNumber || member.uid}`
          }
          alt={cleanName}
          className="w-full h-full object-cover"
        />
      </div>

      <div className="flex-1 min-w-0 space-y-1">
        <div className="flex items-center justify-between gap-2">
          <h4 className="text-sm font-semibold text-[var(--text-primary)] truncate">
            {cleanName}
          </h4>
          {(member.email || member.linkedin) && (
            <div className="flex items-center gap-1 shrink-0">
              {member.email && (
                <a
                  href={`mailto:${member.email}`}
                  className="w-7 h-7 rounded-lg flex items-center justify-center bg-[var(--surface-subtle)] border border-[var(--border-subtle)] hover:border-[var(--accent)] text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors"
                  title="Send Email"
                >
                  <Mail className="w-3.5 h-3.5" />
                </a>
              )}
              {member.linkedin && (
                <a
                  href={member.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-7 h-7 rounded-lg flex items-center justify-center bg-[var(--surface-subtle)] border border-[var(--border-subtle)] hover:border-[#0A66C2] text-[var(--text-secondary)] hover:text-[#0A66C2] transition-colors"
                  title="LinkedIn"
                >
                  <Linkedin className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {member.position && (
            <Badge variant={getRoleBadgeVariant(member.role, member.isSuperAdmin)}>
              {member.position}
            </Badge>
          )}
          {member.rollNumber && (
            <span className="text-[11px] font-mono text-[var(--text-muted)]">
              {member.rollNumber}
            </span>
          )}
          <span className="text-[11px] font-mono text-[var(--text-muted)]">
            · {member.department || member.branch || deptFallback}
            {member.year ? ` · ${member.year}` : ''}
          </span>
        </div>

        {member.responsibilities && (
          <p className="text-xs text-[var(--text-secondary)] leading-relaxed line-clamp-2">
            {member.responsibilities.replace(/\s+\./g, '.').trim()}
          </p>
        )}
      </div>
    </Card>
  );
};

export default function MembersView({
  allUsers,
  events,
  branding = DEFAULT_BRANDING,
  activeTenant,
  platformDevConfig: propDevConfig,
  embedded = false,
}: MembersViewProps) {
  const navigate = useNavigate();
  const deptFallback = activeTenant?.shortCode || activeTenant?.name || 'Department';

  const [internalDevConfig, setInternalDevConfig] = useState<PlatformDevConfig>(() => {
    try {
      const cached = localStorage.getItem('notx_platform_devs');
      if (cached) return JSON.parse(cached);
    } catch {
      // ignore storage errors
    }
    return DEFAULT_PLATFORM_DEV_CONFIG;
  });

  useEffect(() => {
    const unsub = subscribeToPlatformDevConfig((config) => {
      setInternalDevConfig(config);
    });
    return () => unsub();
  }, []);

  const rawPatrons = allUsers.filter(
    (u) => u.role === 'admin' && !u.isSuperAdmin && u.uid !== 'admin_master'
  );
  const patrons = rawPatrons.filter(
    (p, idx, arr) =>
      idx ===
      arr.findIndex(
        (t) =>
          (t.email && t.email.toLowerCase() === p.email?.toLowerCase()) ||
          t.uid === p.uid
      )
  );

  const presidents = allUsers
    .filter((u) => {
      if (u.isSuperAdmin || u.uid === 'admin_master' || u.role === 'admin') return false;
      if (u.role === 'president') return true;
      return (u.position || '').toLowerCase().includes('president');
    })
    .sort((a, b) => {
      const isVP_a =
        (a.position || '').toLowerCase().includes('vice') ||
        (a.position || '').toLowerCase().includes('vp');
      const isVP_b =
        (b.position || '').toLowerCase().includes('vice') ||
        (b.position || '').toLowerCase().includes('vp');
      if (!isVP_a && isVP_b) return -1;
      if (isVP_a && !isVP_b) return 1;
      return (a.name || '').localeCompare(b.name || '');
    });

  const secretaries = allUsers
    .filter((u) => {
      if (
        u.isSuperAdmin ||
        u.uid === 'admin_master' ||
        u.role === 'admin' ||
        presidents.some((p) => p.uid === u.uid)
      ) {
        return false;
      }
      const pos = (u.position || '').toLowerCase();
      return pos.includes('secretary') || pos.includes('sec');
    })
    .sort((a, b) => {
      const isJoint_a = (a.position || '').toLowerCase().includes('joint');
      const isJoint_b = (b.position || '').toLowerCase().includes('joint');
      if (!isJoint_a && isJoint_b) return -1;
      if (isJoint_a && !isJoint_b) return 1;
      return (a.name || '').localeCompare(b.name || '');
    });

  const treasurers = allUsers
    .filter((u) => {
      if (
        u.isSuperAdmin ||
        u.uid === 'admin_master' ||
        u.role === 'admin' ||
        presidents.some((p) => p.uid === u.uid) ||
        secretaries.some((s) => s.uid === u.uid)
      ) {
        return false;
      }
      const pos = (u.position || '').toLowerCase();
      return pos.includes('treasurer') || pos.includes('finance');
    })
    .sort((a, b) => (a.name || '').localeCompare(b.name || ''));

  const technicalAndMedia = allUsers
    .filter((u) => {
      if (u.isSuperAdmin || u.uid === 'admin_master' || u.role !== 'associate') return false;
      if (presidents.some((p) => p.uid === u.uid)) return false;
      if (secretaries.some((s) => s.uid === u.uid)) return false;
      if (treasurers.some((t) => t.uid === u.uid)) return false;
      return true;
    })
    .sort((a, b) => getExecutiveRank(a.position, a.role) - getExecutiveRank(b.position, b.role));

  const coordinators = allUsers.filter(
    (u) => !u.isSuperAdmin && u.uid !== 'admin_master' && u.role === 'coordinator'
  );
  const generalBody = allUsers.filter(
    (u) =>
      !u.isSuperAdmin &&
      u.uid !== 'admin_master' &&
      (!u.role || u.role === 'student')
  );

  const [studentSearch, setStudentSearch] = useState('');
  const [selectedYear, setSelectedYear] = useState('ALL');
  const [selectedSection, setSelectedSection] = useState('ALL');

  const availableYears = useMemo(() => {
    const set = new Set<string>();
    generalBody.forEach((u) => {
      if (u.year) set.add(u.year.trim());
    });
    return Array.from(set).sort();
  }, [generalBody]);

  const availableSections = useMemo(() => {
    const set = new Set<string>();
    generalBody.forEach((u) => {
      if (u.section) set.add(u.section.trim());
    });
    return Array.from(set).sort();
  }, [generalBody]);

  const filteredStudents = useMemo(() => {
    return generalBody
      .filter((u) => {
        if (selectedYear !== 'ALL' && u.year?.trim() !== selectedYear) return false;
        if (selectedSection !== 'ALL' && u.section?.trim() !== selectedSection) return false;
        if (studentSearch.trim()) {
          const q = studentSearch.toLowerCase().trim();
          const matchesName = (u.name || '').toLowerCase().includes(q);
          const matchesRoll = (u.rollNumber || '').toLowerCase().includes(q);
          const matchesSkill = (u.skills || '').toLowerCase().includes(q);
          return matchesName || matchesRoll || matchesSkill;
        }
        return true;
      })
      .sort((a, b) =>
        (a.rollNumber || a.name || '').localeCompare(b.rollNumber || b.name || '', undefined, {
          numeric: true,
          sensitivity: 'base',
        })
      );
  }, [generalBody, selectedYear, selectedSection, studentSearch]);

  const coordinatorsByEvent: Record<string, UserProfile[]> = {};
  coordinators.forEach((coord) => {
    if (coord.assignedEvents && coord.assignedEvents.length > 0) {
      coord.assignedEvents.forEach((eventId) => {
        if (!coordinatorsByEvent[eventId]) coordinatorsByEvent[eventId] = [];
        coordinatorsByEvent[eventId].push(coord);
      });
    } else {
      if (!coordinatorsByEvent['unassigned']) coordinatorsByEvent['unassigned'] = [];
      coordinatorsByEvent['unassigned'].push(coord);
    }
  });

  const devConfig = propDevConfig || internalDevConfig || DEFAULT_PLATFORM_DEV_CONFIG;
  const devMembers =
    devConfig.members && devConfig.members.length > 0
      ? devConfig.members
      : DEFAULT_PLATFORM_BUILDERS;
  const appTitle = branding?.appName || activeTenant?.name || 'NotX';
  const formattedSubtitle = (
    devConfig.subtitle ||
    'The student team responsible for designing and developing the {appName} Connect portal'
  ).replace(/\{appName\}/g, appTitle);

  const associatesHref = activeTenant?.tenantId
    ? `/${activeTenant.tenantId}/associates`
    : '/associates';

  const sectionWrapperClass = embedded
    ? 'space-y-6'
    : 'flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 pt-5 pb-32 lg:pb-12 max-w-6xl mx-auto w-full space-y-6';

  return (
    <div className={sectionWrapperClass}>
      {/* Directory Header */}
      <Card padding="md" className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-mono font-semibold uppercase tracking-widest text-[var(--accent)]">
            Campus Directory
          </span>
          <h2 className="text-xl sm:text-2xl font-display font-bold text-[var(--text-primary)] mt-0.5">
            Association Directory
          </h2>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5">
            Meet the leaders, coordinators, and members powering{' '}
            {branding.appName || activeTenant?.name || 'NotX'} Connect.
          </p>
        </div>

        <Button
          type="button"
          variant="primary"
          size="sm"
          rightIcon={<ArrowRight className="w-4 h-4" />}
          onClick={() => navigate(associatesHref)}
          className="self-start sm:self-auto shrink-0"
        >
          Associate ID Badges
        </Button>
      </Card>

      {/* 0. Platform Builders */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border-subtle)] flex-wrap">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
              <Code2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-display font-bold text-[var(--text-primary)]">
                {devConfig.sectionTitle || 'Platform Builders & Developers'}
              </h3>
              <p className="text-xs text-[var(--text-muted)]">{formattedSubtitle}</p>
            </div>
          </div>
          <Badge variant="accent">{devMembers.length} Builders</Badge>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {devMembers.map((builder, idx) => {
            const matchingUser = allUsers.find(
              (u) =>
                (u.rollNumber &&
                  builder.rollNumber &&
                  u.rollNumber.toUpperCase() === builder.rollNumber.toUpperCase()) ||
                (u.name &&
                  builder.name &&
                  u.name.toLowerCase().includes(builder.name.toLowerCase()))
            );
            const avatar =
              builder.profilePic ||
              matchingUser?.profile_pic ||
              `https://api.dicebear.com/9.x/notionists/svg?seed=${
                builder.rollNumber || builder.name || idx
              }`;
            const email = builder.email || matchingUser?.email;
            const linkedin = builder.linkedin || matchingUser?.linkedin;

            return (
              <Card
                key={builder.id || builder.rollNumber || idx}
                padding="sm"
                className="flex items-start gap-3"
              >
                <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0 bg-[var(--surface-subtle)] border border-[var(--border-subtle)]">
                  <img src={avatar} alt={builder.name} className="w-full h-full object-cover" />
                </div>
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-semibold text-[var(--text-primary)] truncate">
                      {builder.name}
                    </h4>
                    <div className="flex items-center gap-1 shrink-0">
                      {email && (
                        <a
                          href={`mailto:${email}`}
                          className="w-7 h-7 rounded-lg flex items-center justify-center bg-[var(--surface-subtle)] border border-[var(--border-subtle)] hover:border-[var(--accent)] text-[var(--text-secondary)] hover:text-[var(--accent)] transition-colors"
                          title="Send Email"
                        >
                          <Mail className="w-3.5 h-3.5" />
                        </a>
                      )}
                      {linkedin && (
                        <a
                          href={linkedin}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-7 h-7 rounded-lg flex items-center justify-center bg-[var(--surface-subtle)] border border-[var(--border-subtle)] hover:border-[#0A66C2] text-[var(--text-secondary)] hover:text-[#0A66C2] transition-colors"
                          title="LinkedIn"
                        >
                          <Linkedin className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 flex-wrap">
                    <Badge variant="accent">{builder.badge}</Badge>
                    {builder.rollNumber && (
                      <span className="text-[11px] font-mono text-[var(--text-muted)]">
                        {builder.rollNumber}
                      </span>
                    )}
                    <span className="text-[11px] font-mono text-[var(--text-muted)]">
                      · {builder.department || builder.role || deptFallback}
                    </span>
                  </div>

                  {(builder.specialty || builder.bio) && (
                    <p className="text-xs text-[var(--text-secondary)] line-clamp-2 leading-relaxed">
                      {builder.specialty || builder.bio}
                    </p>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      </section>

      {/* 1. Patrons & Faculty Advisory */}
      {patrons.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border-subtle)]">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[var(--danger-soft)] text-[var(--danger)] flex items-center justify-center">
                <Shield className="w-3.5 h-3.5" />
              </div>
              <h3 className="text-base font-display font-bold text-[var(--text-primary)]">
                Patrons & Faculty Advisory
              </h3>
            </div>
            <Badge variant="danger">{patrons.length}</Badge>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {patrons.map((m) => (
              <LeaderMemberCard key={m.uid} member={m} deptFallback={deptFallback} />
            ))}
          </div>
        </section>
      )}

      {/* 2. Executive Board (Presidents) */}
      {presidents.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border-subtle)]">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[var(--warning-soft)] text-[var(--warning)] flex items-center justify-center">
                <Award className="w-3.5 h-3.5" />
              </div>
              <h3 className="text-base font-display font-bold text-[var(--text-primary)]">
                Executive Leadership
              </h3>
            </div>
            <Badge variant="warning">{presidents.length}</Badge>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {presidents.map((m) => (
              <LeaderMemberCard key={m.uid} member={m} deptFallback={deptFallback} />
            ))}
          </div>
        </section>
      )}

      {/* 3. Secretarial & Treasury */}
      {(secretaries.length > 0 || treasurers.length > 0) && (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border-subtle)]">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[var(--success-soft)] text-[var(--success)] flex items-center justify-center">
                <Coins className="w-3.5 h-3.5" />
              </div>
              <h3 className="text-base font-display font-bold text-[var(--text-primary)]">
                Secretariat & Treasury
              </h3>
            </div>
            <Badge variant="success">{secretaries.length + treasurers.length}</Badge>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {[...secretaries, ...treasurers].map((m) => (
              <LeaderMemberCard key={m.uid} member={m} deptFallback={deptFallback} />
            ))}
          </div>
        </section>
      )}

      {/* 4. Technical, Operations & Media Leads */}
      {technicalAndMedia.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border-subtle)]">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[var(--info-soft)] text-[var(--info)] flex items-center justify-center">
                <Terminal className="w-3.5 h-3.5" />
              </div>
              <h3 className="text-base font-display font-bold text-[var(--text-primary)]">
                Technical, Operations & Creative Leads
              </h3>
            </div>
            <Badge variant="info">{technicalAndMedia.length}</Badge>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {technicalAndMedia.map((m) => (
              <LeaderMemberCard key={m.uid} member={m} deptFallback={deptFallback} />
            ))}
          </div>
        </section>
      )}

      {/* 5. Event Coordinators */}
      {coordinators.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border-subtle)]">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center">
                <Calendar className="w-3.5 h-3.5" />
              </div>
              <h3 className="text-base font-display font-bold text-[var(--text-primary)]">
                Event Coordinators
              </h3>
            </div>
            <Badge variant="accent">{coordinators.length}</Badge>
          </div>

          <div className="space-y-4">
            {Object.entries(coordinatorsByEvent).map(([eventId, coords]) => {
              const event = events.find((e) => e.eventId === eventId);
              const title = event
                ? event.title
                : eventId === 'unassigned'
                ? 'General Coordinators'
                : 'Event Team';

              return (
                <div key={eventId} className="space-y-2">
                  <h4 className="text-xs font-mono font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    {title} ({coords.length})
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                    {coords.map((m) => (
                      <LeaderMemberCard
                        key={`${eventId}-${m.uid}`}
                        member={m}
                        deptFallback={deptFallback}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 6. General Student Body */}
      {generalBody.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border-subtle)]">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[var(--surface-subtle)] border border-[var(--border-subtle)] text-[var(--accent)] flex items-center justify-center">
                <Heart className="w-3.5 h-3.5" />
              </div>
              <h3 className="text-base font-display font-bold text-[var(--text-primary)]">
                Student Members
              </h3>
            </div>
            <Badge variant="neutral">
              {filteredStudents.length}
              {filteredStudents.length !== generalBody.length ? ` / ${generalBody.length}` : ''}
            </Badge>
          </div>

          {/* Search + Filters */}
          <div className="flex flex-col sm:flex-row gap-2.5">
            <Input
              leftIcon={<Search className="w-4 h-4" />}
              placeholder="Search by name, roll number, or skills…"
              value={studentSearch}
              onChange={(e) => setStudentSearch(e.target.value)}
              containerClassName="flex-1"
            />
            {(availableYears.length > 0 || availableSections.length > 0) && (
              <div className="flex items-center gap-2">
                {availableYears.length > 0 && (
                  <Select
                    value={selectedYear}
                    onChange={(e) => setSelectedYear(e.target.value)}
                    containerClassName="min-w-[120px]"
                  >
                    <option value="ALL">All Years</option>
                    {availableYears.map((yr) => (
                      <option key={yr} value={yr}>
                        {yr}
                      </option>
                    ))}
                  </Select>
                )}
                {availableSections.length > 0 && (
                  <Select
                    value={selectedSection}
                    onChange={(e) => setSelectedSection(e.target.value)}
                    containerClassName="min-w-[120px]"
                  >
                    <option value="ALL">All Sections</option>
                    {availableSections.map((sec) => (
                      <option key={sec} value={sec}>
                        Sec {sec}
                      </option>
                    ))}
                  </Select>
                )}
              </div>
            )}
          </div>

          {filteredStudents.length === 0 ? (
            <EmptyState
              icon={<Users className="w-5 h-5" />}
              title="No students found"
              description="Try adjusting your search query, year, or section filter."
              action={
                (studentSearch || selectedYear !== 'ALL' || selectedSection !== 'ALL') && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setStudentSearch('');
                      setSelectedYear('ALL');
                      setSelectedSection('ALL');
                    }}
                  >
                    Reset Filters
                  </Button>
                )
              }
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {filteredStudents.map((member) => {
                const rawName = member.name || '';
                const isDefaultName = !rawName || rawName.toLowerCase().startsWith('student');
                const displayName = isDefaultName
                  ? rawName.replace(/\s*\([^)]*\)/, '').trim() || 'Student'
                  : rawName;

                return (
                  <Card key={member.uid} padding="sm" className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl overflow-hidden shrink-0 bg-[var(--surface-subtle)] border border-[var(--border-subtle)]">
                      <img
                        src={
                          member.profile_pic ||
                          `https://api.dicebear.com/9.x/notionists/svg?seed=${
                            member.rollNumber || member.uid
                          }`
                        }
                        alt={displayName}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-1.5">
                        <h4 className="text-xs font-semibold text-[var(--text-primary)] truncate">
                          {displayName}
                        </h4>
                        {member.section && (
                          <Badge variant="neutral">Sec {member.section}</Badge>
                        )}
                      </div>
                      <div className="flex items-center justify-between gap-1.5 text-[11px] font-mono text-[var(--text-muted)]">
                        <span className="text-[var(--accent)] font-semibold truncate">
                          {member.rollNumber || 'N/A'}
                        </span>
                        {member.year && <span className="shrink-0">{member.year}</span>}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
