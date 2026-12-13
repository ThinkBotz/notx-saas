/**
 * Parses a YYYY-MM-DD (or arbitrary date string) in the user's local timezone
 * instead of ES Date's UTC midnight default for YYYY-MM-DD strings.
 */
export function parseLocalDate(dateStr?: string): Date | null {
  if (!dateStr) return null;
  const clean = dateStr.trim();
  const isoMatch = clean.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (isoMatch) {
    const year = parseInt(isoMatch[1], 10);
    const month = parseInt(isoMatch[2], 10) - 1;
    const day = parseInt(isoMatch[3], 10);
    const local = new Date(year, month, day, 0, 0, 0, 0);
    return Number.isNaN(local.getTime()) ? null : local;
  }
  const parsed = new Date(clean);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Returns true if the current local timestamp is strictly past the deadline
 * (date-only YYYY-MM-DD deadlines expire at 23:59:59.999 local time).
 */
export function isDeadlineExpired(deadlineStr?: string): boolean {
  const parsed = parseLocalDate(deadlineStr);
  if (!parsed) return false;
  if (/^\d{4}-\d{2}-\d{2}$/.test((deadlineStr || '').trim())) {
    parsed.setHours(23, 59, 59, 999);
  }
  return Date.now() > parsed.getTime();
}

/**
 * Difference in whole local calendar days between dateStr and today (0 = today, 1 = tomorrow, -1 = yesterday).
 */
export function getLocalDayDiff(dateStr?: string): number | null {
  const parsed = parseLocalDate(dateStr);
  if (!parsed) return null;
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const targetDay = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
  return Math.round((targetDay.getTime() - todayStart.getTime()) / (1000 * 60 * 60 * 24));
}

export function getLocalTodayKey(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}
