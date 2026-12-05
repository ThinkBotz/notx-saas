import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Users } from 'lucide-react';
import { useTenantContext } from '../context/TenantContext';
import MembersView from '../components/MembersView';
import { Badge, Button } from '../components/ui';

export default function MembersPage() {
  const { allUsers, events, currentBranding, activeTenant, activeTenantId } =
    useTenantContext();
  const navigate = useNavigate();

  const handleClose = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      const prefix = activeTenantId ? `/${activeTenantId}` : '';
      navigate(`${prefix}/profile`);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeTenantId]);

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-[var(--bg)] text-[var(--text-primary)] overflow-hidden">
      <div className="flex-1 flex flex-col min-h-0 max-w-5xl mx-auto w-full sm:my-4 bg-[var(--surface)] sm:rounded-2xl sm:border sm:border-[var(--border-subtle)] sm:shadow-sm overflow-hidden">
        {/* Top Bar */}
        <header className="bg-[var(--surface)] border-b border-[var(--border-subtle)] px-4 sm:px-6 py-3.5 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center shrink-0">
              <Users className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="font-display font-bold text-base sm:text-lg text-[var(--text-primary)] truncate">
                  Members Directory
                </h1>
                <Badge variant="info" className="hidden sm:inline-flex">
                  {allUsers.length} Members
                </Badge>
              </div>
              <p className="text-xs text-[var(--text-muted)] truncate">
                {activeTenant?.name || currentBranding?.appName || 'Campus'} Association Registry
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            leftIcon={<X className="w-4 h-4" />}
            onClick={handleClose}
            aria-label="Close Members Directory"
          >
            <span className="hidden sm:inline">Close</span>
          </Button>
        </header>

        {/* Single Scrollable Body */}
        <div className="flex-1 overflow-y-auto min-h-0 p-4 sm:p-6">
          <div className="max-w-4xl mx-auto w-full pb-28 sm:pb-12">
            <MembersView
              allUsers={allUsers}
              events={events}
              branding={currentBranding}
              activeTenant={activeTenant}
              embedded
            />
          </div>
        </div>
      </div>
    </div>
  );
}
