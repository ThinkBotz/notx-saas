import React from 'react';
import { QrCode, Download, Search, Check, X, UserPlus } from 'lucide-react';
import { DepartmentEvent, EventRegistration, UserProfile } from '../../types';
import QRCameraScanner from '../QRCameraScanner';
import { Card, StatCard, Badge, Button, Input, Select, EmptyState } from '../ui';

export interface AdminAttendanceTabProps {
  manageableEvents: DepartmentEvent[];
  selectedEventId: string;
  setSelectedEventId: (id: string) => void;
  activeEvent?: DepartmentEvent;
  activeRegistrations: EventRegistration[];
  filteredRegistrations: EventRegistration[];
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  showQRScanner: boolean;
  setShowQRScanner: (v: boolean) => void;
  scannedRollInput: string;
  setScannedRollInput: (v: string) => void;
  scanResultMsg: string;
  scanResultType: 'success' | 'info' | 'error';
  spotRegisterStudent: UserProfile | null;
  onQRCheckIn: (roll: string) => void;
  onSpotRegister: () => void;
  onToggleAttendance: (regId: string, present: boolean) => void;
  onExportFullCSV: () => void;
  onExportAttendanceCSV: (ev: DepartmentEvent) => void;
}

export default function AdminAttendanceTab({
  manageableEvents,
  selectedEventId,
  setSelectedEventId,
  activeEvent,
  activeRegistrations,
  filteredRegistrations,
  searchQuery,
  setSearchQuery,
  showQRScanner,
  setShowQRScanner,
  scannedRollInput,
  setScannedRollInput,
  scanResultMsg,
  scanResultType,
  spotRegisterStudent,
  onQRCheckIn,
  onSpotRegister,
  onToggleAttendance,
  onExportFullCSV,
  onExportAttendanceCSV,
}: AdminAttendanceTabProps) {
  const attendedCount = activeRegistrations.filter((r) => r.status === 'Attended').length;
  const maxCap = activeEvent?.maxParticipants || 0;
  const remainingSpots = maxCap > 0 ? Math.max(0, maxCap - activeRegistrations.length) : 0;

  return (
    <div className="space-y-5">
      {/* Event Selector & Actions */}
      <Card padding="md" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="flex-1 min-w-0">
            <Select
              label="Active Event"
              value={selectedEventId}
              onChange={(e) => setSelectedEventId(e.target.value)}
            >
              {manageableEvents.length === 0 ? (
                <option value="">No manageable events available</option>
              ) : (
                manageableEvents.map((ev) => (
                  <option key={ev.eventId} value={ev.eventId}>
                    {ev.title} ({ev.date})
                  </option>
                ))
              )}
            </Select>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              type="button"
              size="sm"
              variant={showQRScanner ? 'secondary' : 'primary'}
              leftIcon={<QrCode className="w-4 h-4" />}
              onClick={() => setShowQRScanner(!showQRScanner)}
            >
              {showQRScanner ? 'Hide Scanner' : 'QR Check-In'}
            </Button>
            {activeEvent && activeRegistrations.length > 0 && (
              <>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  leftIcon={<Download className="w-3.5 h-3.5" />}
                  onClick={() => onExportAttendanceCSV(activeEvent)}
                >
                  Attendance CSV
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  leftIcon={<Download className="w-3.5 h-3.5" />}
                  onClick={onExportFullCSV}
                >
                  Full Registry CSV
                </Button>
              </>
            )}
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-3 gap-2.5">
          <StatCard label="Registered" value={activeRegistrations.length} tone="accent" />
          <StatCard label="Checked In" value={attendedCount} tone="success" />
          <StatCard label="Seats Left" value={remainingSpots} tone="neutral" />
        </div>
      </Card>

      {/* QR Scanner Drawer */}
      {showQRScanner && (
        <Card padding="md" variant="subtle" className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h4 className="text-sm font-semibold text-[var(--text-primary)]">
                Live Gate Check-In Scanner
              </h4>
              <p className="text-xs text-[var(--text-muted)]">
                Scan signed event passes or enter a student roll number manually.
              </p>
            </div>
          </div>

          <QRCameraScanner onScan={(decoded) => onQRCheckIn(decoded)} />

          <div className="flex flex-col sm:flex-row gap-2 max-w-md mx-auto">
            <Input
              placeholder="Enter Roll Number or Ticket Code…"
              value={scannedRollInput}
              onChange={(e) => setScannedRollInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  onQRCheckIn(scannedRollInput);
                }
              }}
              containerClassName="flex-1"
            />
            <Button
              type="button"
              variant="primary"
              onClick={() => onQRCheckIn(scannedRollInput)}
            >
              Verify & Admit
            </Button>
          </div>

          {scanResultMsg && (
            <div
              className={`p-3 rounded-xl text-xs font-medium border text-center max-w-md mx-auto ${
                scanResultType === 'success'
                  ? 'bg-[var(--success-soft)] border-[var(--success)]/30 text-[var(--success)]'
                  : scanResultType === 'info'
                  ? 'bg-[var(--info-soft)] border-[var(--info)]/30 text-[var(--info)]'
                  : 'bg-[var(--danger-soft)] border-[var(--danger)]/30 text-[var(--danger)]'
              }`}
            >
              {scanResultMsg}
            </div>
          )}

          {spotRegisterStudent && (
            <Card padding="sm" className="max-w-md mx-auto flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                  {spotRegisterStudent.name}
                </div>
                <div className="text-[11px] font-mono text-[var(--text-muted)]">
                  Not registered · {spotRegisterStudent.rollNumber}
                </div>
              </div>
              <Button
                type="button"
                size="sm"
                variant="primary"
                leftIcon={<UserPlus className="w-3.5 h-3.5" />}
                onClick={onSpotRegister}
              >
                Spot Admit
              </Button>
            </Card>
          )}
        </Card>
      )}

      {/* Search + Registrations List */}
      <Card padding="md" className="space-y-4">
        <Input
          leftIcon={<Search className="w-4 h-4" />}
          placeholder="Search registered students by name or roll number…"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />

        {filteredRegistrations.length === 0 ? (
          <EmptyState
            icon={<QrCode className="w-5 h-5" />}
            title="No registrations match"
            description="Select another event or clear your search filter."
          />
        ) : (
          <div className="divide-y divide-[var(--border-subtle)]/70">
            {filteredRegistrations.map((reg) => {
              const isPresent = reg.status === 'Attended';
              return (
                <div
                  key={reg.registrationId}
                  className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3 flex-wrap"
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-[var(--text-primary)] truncate">
                        {reg.studentName}
                      </span>
                      <Badge variant="neutral">{reg.rollNumber || 'N/A'}</Badge>
                      {reg.teamName && <Badge variant="info">Team: {reg.teamName}</Badge>}
                    </div>
                    <p className="text-[11px] font-mono text-[var(--text-muted)]">
                      {reg.year || 'N/A'} · Applied {new Date(reg.appliedAt).toLocaleDateString()}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button
                      type="button"
                      size="sm"
                      variant={isPresent ? 'primary' : 'outline'}
                      leftIcon={<Check className="w-3.5 h-3.5" />}
                      onClick={() => onToggleAttendance(reg.registrationId, true)}
                    >
                      Present
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant={!isPresent ? 'secondary' : 'ghost'}
                      leftIcon={<X className="w-3.5 h-3.5" />}
                      onClick={() => onToggleAttendance(reg.registrationId, false)}
                    >
                      Undo
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}
