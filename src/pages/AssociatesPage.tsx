import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Search, ArrowLeft, ExternalLink, Users, Plus } from 'lucide-react';
import {
  subscribeToAssociates,
  createAssociate,
  deleteAssociate,
  fetchUsers,
  getTenant,
} from '../firebase';
import { AssociateMember, Tenant, isSuperAdmin as checkIsSuperAdmin } from '../types';
import { useOptionalTenantContext } from '../context/TenantContext';
import AssociateIdCard from '../components/AssociateIdCard';
import EditAssociateModal from '../components/EditAssociateModal';
import { Button, Badge, Card, Input, EmptyState, SkeletonCard, ThemeToggle } from '../components/ui';

const getExecutiveRank = (position?: string): number => {
  const pos = (position || '').toLowerCase().trim();
  if (pos === 'president' || (pos.includes('president') && !pos.includes('vice'))) return 1;
  if (pos.includes('vice president') || pos.includes('vp')) return 2;
  if (pos.includes('general secretary') || pos.includes('gen sec')) return 3;
  if (pos.includes('joint secretary')) return 4;
  if (pos.includes('treasurer') || pos.includes('finance')) return 5;
  if (
    pos.includes('technical head') ||
    pos.includes('technical lead') ||
    pos.includes('tech lead') ||
    pos.includes('developer')
  ) {
    return 6;
  }
  if (pos.includes('event operations') || pos.includes('event lead') || pos.includes('operations')) {
    return 7;
  }
  if (pos.includes('pr') || pos.includes('social media') || pos.includes('public relations')) {
    return 8;
  }
  if (pos.includes('design') || pos.includes('creative')) return 9;
  return 10;
};

type AssociateFilter = 'ALL' | 'EXECUTIVES' | 'TECH' | 'OPERATIONS' | 'CREATIVE';

const FILTER_OPTIONS: Array<{ id: AssociateFilter; label: string }> = [
  { id: 'ALL', label: 'All Passes' },
  { id: 'EXECUTIVES', label: 'Executives' },
  { id: 'TECH', label: 'Tech & Dev' },
  { id: 'OPERATIONS', label: 'Ops & PR' },
  { id: 'CREATIVE', label: 'Design & Leads' },
];

export default function AssociatesPage() {
  const { tenantId: routeTenantId } = useParams<{ tenantId?: string }>();
  const navigate = useNavigate();
  const tenantContext = useOptionalTenantContext();
  const currentUser = tenantContext?.currentUser ?? null;
  const activeTenant = tenantContext?.activeTenant ?? null;
  const activeTenantId = tenantContext?.activeTenantId ?? '';

  const targetTenantId = (
    routeTenantId ||
    activeTenantId ||
    localStorage.getItem('notx_active_tenant') ||
    ''
  )
    .toLowerCase()
    .trim();

  const [associates, setAssociates] = useState<AssociateMember[]>([]);
  const [tenant, setTenant] = useState<Tenant | null>(activeTenant || null);
  const [loading, setLoading] = useState<boolean>(Boolean(targetTenantId));
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeCategory, setActiveCategory] = useState<AssociateFilter>('ALL');

  const [editingMember, setEditingMember] = useState<AssociateMember | null>(null);
  const [isCreatingNew, setIsCreatingNew] = useState<boolean>(false);

  const isSuperAdminUser = Boolean(currentUser && checkIsSuperAdmin(currentUser));
  const isTenantAdmin = Boolean(
    currentUser &&
      (currentUser.role === 'admin' || currentUser.role === 'president') &&
      (!currentUser.tenantId || currentUser.tenantId.toLowerCase() === targetTenantId)
  );
  const canManageCards = isSuperAdminUser || isTenantAdmin;

  useEffect(() => {
    if (!targetTenantId) {
      setLoading(false);
      return;
    }

    let isMounted = true;
    setLoading(true);

    getTenant(targetTenantId)
      .then((t) => {
        if (isMounted && t) setTenant(t);
      })
      .catch(console.warn);

    const unsub = subscribeToAssociates(async (list) => {
      if (!isMounted) return;

      if (list.length === 0) {
        try {
          const legacyUsers = await fetchUsers(targetTenantId);
          const legacyAssociates = (legacyUsers || []).filter((u) => {
            if (u.role === 'president' || u.role === 'associate' || u.role === 'coordinator') {
              return true;
            }
            const p = (u.position || '').toLowerCase();
            return (
              p.includes('president') ||
              p.includes('secretary') ||
              p.includes('treasurer') ||
              p.includes('lead') ||
              p.includes('head')
            );
          });

          if (legacyAssociates.length > 0 && isMounted) {
            const migrated: AssociateMember[] = [];
            for (const leg of legacyAssociates) {
              const assocObj: AssociateMember = {
                id: `assoc_${(leg.rollNumber || leg.uid).toLowerCase()}`,
                tenantId: targetTenantId,
                name: leg.name || 'Associate',
                rollNumber: leg.rollNumber || '',
                position:
                  leg.position ||
                  (leg.role === 'president' ? 'President' : 'Associate Lead'),
                year: leg.year || '3rd Year',
                section: leg.section || 'A',
                responsibilities: leg.responsibilities || '',
                skills: leg.skills || '',
                profile_pic: leg.profile_pic || '',
                linkedin: leg.linkedin || '',
                created_at: new Date().toISOString(),
              };
              migrated.push(assocObj);
              createAssociate(assocObj).catch(console.warn);
            }
            setAssociates(migrated);
            setLoading(false);
            return;
          }
        } catch (migErr) {
          console.warn('Associates auto-seed notice:', migErr);
        }
      }

      setAssociates(list);
      setLoading(false);
    }, targetTenantId);

    return () => {
      isMounted = false;
      unsub();
    };
  }, [targetTenantId]);

  const associationName = tenant?.name || activeTenant?.name || 'Association';
  const departmentName =
    tenant?.branding?.tagline ||
    activeTenant?.branding?.tagline ||
    tenant?.institution ||
    'Student Organization Registry';
  const collegeCode = `${(tenant?.shortCode || activeTenant?.shortCode || 'ORG').toUpperCase()} ${new Date().getFullYear()}`;

  const filteredList = useMemo(() => {
    let baseList = [...associates];

    if (activeCategory === 'EXECUTIVES') {
      baseList = baseList.filter((u) => {
        const pos = (u.position || '').toLowerCase();
        return (
          pos.includes('president') ||
          pos.includes('secretary') ||
          pos.includes('treasurer') ||
          pos.includes('vice')
        );
      });
    } else if (activeCategory === 'TECH') {
      baseList = baseList.filter((u) => {
        const pos = (u.position || '').toLowerCase();
        return (
          pos.includes('tech') ||
          pos.includes('developer') ||
          pos.includes('engineer') ||
          pos.includes('web')
        );
      });
    } else if (activeCategory === 'OPERATIONS') {
      baseList = baseList.filter((u) => {
        const pos = (u.position || '').toLowerCase();
        return (
          pos.includes('operation') ||
          pos.includes('event') ||
          pos.includes('pr') ||
          pos.includes('social') ||
          pos.includes('media') ||
          pos.includes('coordinator')
        );
      });
    } else if (activeCategory === 'CREATIVE') {
      baseList = baseList.filter((u) => {
        const pos = (u.position || '').toLowerCase();
        return (
          pos.includes('design') ||
          pos.includes('creative') ||
          pos.includes('lead') ||
          pos.includes('head')
        );
      });
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      baseList = baseList.filter(
        (u) =>
          (u.name || '').toLowerCase().includes(q) ||
          (u.rollNumber || '').toLowerCase().includes(q) ||
          (u.position || '').toLowerCase().includes(q) ||
          (u.skills || '').toLowerCase().includes(q)
      );
    }

    return baseList.sort((a, b) => {
      const rankA = getExecutiveRank(a.position);
      const rankB = getExecutiveRank(b.position);
      if (rankA !== rankB) return rankA - rankB;
      return (a.rollNumber || a.name || '').localeCompare(
        b.rollNumber || b.name || '',
        undefined,
        { numeric: true, sensitivity: 'base' }
      );
    });
  }, [associates, activeCategory, searchQuery]);

  const handleDeleteCard = async (id: string, name: string) => {
    if (!window.confirm(`Remove ${name}'s associate badge?`)) return;
    try {
      await deleteAssociate(id);
      setAssociates((prev) => prev.filter((a) => a.id !== id));
    } catch (err: any) {
      alert('Failed to delete badge: ' + err.message);
    }
  };

  return (
    <div className="min-h-[100dvh] w-full bg-[var(--bg)] text-[var(--text-primary)] flex flex-col">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-40 saas-glass border-b border-[var(--border-subtle)] px-4 sm:px-6 lg:px-8 py-3.5">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => navigate(routeTenantId ? `/${routeTenantId}` : '/')}
              aria-label="Return to Main Portal"
            >
              <ArrowLeft className="w-4 h-4" />
            </Button>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-display font-bold text-base sm:text-lg text-[var(--text-primary)] truncate">
                  {associationName}
                </span>
                <Badge variant="accent">Associates</Badge>
              </div>
              <p className="text-xs text-[var(--text-muted)] truncate hidden sm:block">
                {departmentName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <ThemeToggle variant="icon" />
            {canManageCards && (
              <Button
                type="button"
                size="sm"
                variant="primary"
                leftIcon={<Plus className="w-4 h-4" />}
                onClick={() => {
                  setEditingMember(null);
                  setIsCreatingNew(true);
                }}
              >
                <span className="hidden sm:inline">Add Pass</span>
              </Button>
            )}
            <Badge variant="neutral">{filteredList.length} Passes</Badge>
            <Link
              to={routeTenantId ? `/${routeTenantId}` : '/'}
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--surface)] border border-[var(--border-subtle)] hover:border-[var(--border-strong)] text-xs font-medium text-[var(--text-primary)] transition-colors"
            >
              <span>Portal</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Editorial Banner */}
      <section className="px-4 sm:px-6 lg:px-8 pt-6 pb-4">
        <div className="max-w-6xl mx-auto">
          <Card padding="lg" variant="hero" className="space-y-4">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="space-y-1.5">
                <span className="text-[11px] font-mono font-semibold uppercase tracking-widest opacity-80">
                  {collegeCode} · Verified Credentials
                </span>
                <h1 className="text-2xl sm:text-4xl font-display font-bold tracking-tight">
                  {associationName} Associates
                </h1>
                <p className="text-sm opacity-90 max-w-2xl leading-relaxed">
                  Official digital credential registry of student executives, technical leads, and association coordinators.
                </p>
              </div>

              {canManageCards && (
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  leftIcon={<Plus className="w-4 h-4" />}
                  onClick={() => {
                    setEditingMember(null);
                    setIsCreatingNew(true);
                  }}
                >
                  Create Associate Badge
                </Button>
              )}
            </div>

            {/* Search & Filters */}
            <div className="pt-2 flex flex-col md:flex-row gap-3 items-stretch md:items-center">
              <Input
                leftIcon={<Search className="w-4 h-4" />}
                placeholder="Search by name, roll number, or designation…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                containerClassName="flex-1"
              />
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
                {FILTER_OPTIONS.map((opt) => {
                  const active = activeCategory === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setActiveCategory(opt.id)}
                      className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[var(--accent)] text-[var(--accent-contrast)] border-transparent font-semibold'
                          : 'bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </Card>
        </div>
      </section>

      {/* Cards Grid */}
      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-4 pb-16">
        {!targetTenantId ? (
          <EmptyState
            icon={<Users className="w-6 h-6" />}
            title="Select a Campus Organization"
            description="Open an organization link to view its verified associate badges."
            action={
              <Button variant="primary" size="sm" onClick={() => navigate('/')}>
                Go to Portal Home
              </Button>
            }
          />
        ) : loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, idx) => (
              <SkeletonCard key={idx} />
            ))}
          </div>
        ) : filteredList.length === 0 ? (
          <EmptyState
            icon={<Users className="w-6 h-6" />}
            title="No associate passes found"
            description={
              searchQuery
                ? `No badges matched "${searchQuery}". Try another keyword or filter.`
                : 'No associate passes are registered under this organization yet.'
            }
            action={
              canManageCards && (
                <Button
                  type="button"
                  size="sm"
                  variant="primary"
                  leftIcon={<Plus className="w-4 h-4" />}
                  onClick={() => {
                    setEditingMember(null);
                    setIsCreatingNew(true);
                  }}
                >
                  Create First Associate Badge
                </Button>
              )
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredList.map((member) => (
              <AssociateIdCard
                key={member.id || member.rollNumber}
                member={member}
                tenantId={targetTenantId}
                tenantName={associationName}
                departmentName={departmentName}
                collegeCode={collegeCode}
                canEdit={canManageCards}
                onEdit={() => {
                  setEditingMember(member);
                  setIsCreatingNew(false);
                }}
                onDelete={() => handleDeleteCard(member.id, member.name)}
              />
            ))}
          </div>
        )}
      </main>

      {(editingMember || isCreatingNew) && (
        <EditAssociateModal
          member={editingMember}
          tenantName={associationName}
          tenantId={targetTenantId}
          onClose={() => {
            setEditingMember(null);
            setIsCreatingNew(false);
          }}
          onSaved={(saved) => {
            setAssociates((prev) => {
              const exists = prev.some((a) => a.id === saved.id);
              return exists ? prev.map((a) => (a.id === saved.id ? saved : a)) : [saved, ...prev];
            });
            setEditingMember(null);
            setIsCreatingNew(false);
          }}
          onDeleted={(id) => {
            setAssociates((prev) => prev.filter((a) => a.id !== id));
            setEditingMember(null);
            setIsCreatingNew(false);
          }}
        />
      )}

      <footer className="border-t border-[var(--border-subtle)] bg-[var(--surface)] px-4 sm:px-8 py-5 text-xs text-[var(--text-muted)]">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left">
          <span className="font-medium text-[var(--text-secondary)]">
            {associationName} · NotX Connect
          </span>
          <span>{tenant?.institution || departmentName}</span>
        </div>
      </footer>
    </div>
  );
}
