import { updateRegistrationStatus } from '../firebase';

export const OFFLINE_ATTENDANCE_QUEUE_KEY = 'notx_offline_attendance_queue';

export interface OfflineAttendanceItem {
  registrationId: string;
  status: 'Attended';
  verifiedBy?: string;
  studentName?: string;
  rollNumber?: string;
  timestamp?: string;
}

export function queueOfflineAttendance(item: OfflineAttendanceItem): void {
  const existing = JSON.parse(localStorage.getItem(OFFLINE_ATTENDANCE_QUEUE_KEY) || '[]') as OfflineAttendanceItem[];
  const alreadyQueued = existing.some((q) => q.registrationId === item.registrationId);
  if (!alreadyQueued) {
    existing.push({ ...item, timestamp: item.timestamp || new Date().toISOString() });
    localStorage.setItem(OFFLINE_ATTENDANCE_QUEUE_KEY, JSON.stringify(existing));
  }
}

export async function flushOfflineAttendanceQueue(): Promise<{ syncedCount: number; remainingCount: number }> {
  try {
    const rawQueue = localStorage.getItem(OFFLINE_ATTENDANCE_QUEUE_KEY);
    if (!rawQueue) return { syncedCount: 0, remainingCount: 0 };
    const queue = JSON.parse(rawQueue) as OfflineAttendanceItem[];
    if (!Array.isArray(queue) || queue.length === 0) return { syncedCount: 0, remainingCount: 0 };

    const remainingQueue: OfflineAttendanceItem[] = [];
    let syncedCount = 0;

    for (const item of queue) {
      try {
        await updateRegistrationStatus(item.registrationId, item.status, item.verifiedBy);
        syncedCount++;
      } catch {
        remainingQueue.push(item);
      }
    }

    if (remainingQueue.length > 0) {
      localStorage.setItem(OFFLINE_ATTENDANCE_QUEUE_KEY, JSON.stringify(remainingQueue));
    } else {
      localStorage.removeItem(OFFLINE_ATTENDANCE_QUEUE_KEY);
    }

    return { syncedCount, remainingCount: remainingQueue.length };
  } catch (err) {
    console.warn('Error processing offline attendance queue:', err);
    return { syncedCount: 0, remainingCount: 0 };
  }
}
