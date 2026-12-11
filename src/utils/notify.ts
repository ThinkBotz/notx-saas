import { AppNotification } from '../types';
import { sendAppNotification, sendBrowserNotification } from '../firebase';

export type ToastTone = 'lime' | 'cobalt' | 'emerald' | 'rose' | 'obsidian';

export interface ToastItem {
  id: string;
  title: string;
  message: string;
  tone?: ToastTone;
  link?: string;
  actionLabel?: string;
  durationMs?: number;
}

type ToastListener = (toasts: ToastItem[]) => void;

let activeToasts: ToastItem[] = [];
const listeners = new Set<ToastListener>();

function notifyListeners() {
  const snapshot = [...activeToasts];
  listeners.forEach((fn) => fn(snapshot));
}

export function subscribeToToasts(listener: ToastListener): () => void {
  listeners.add(listener);
  listener([...activeToasts]);
  return () => {
    listeners.delete(listener);
  };
}

export function dismissToast(id: string): void {
  activeToasts = activeToasts.filter((t) => t.id !== id);
  notifyListeners();
}

export function emitToast(params: Omit<ToastItem, 'id'>): string {
  const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const item: ToastItem = {
    id,
    tone: 'obsidian',
    durationMs: 4200,
    ...params,
  };

  activeToasts = [item, ...activeToasts].slice(0, 3);
  notifyListeners();

  if (item.durationMs && item.durationMs > 0 && typeof window !== 'undefined') {
    window.setTimeout(() => dismissToast(id), item.durationMs);
  }

  return id;
}

export interface NotifyUserParams {
  title: string;
  message: string;
  tone?: ToastTone;
  link?: string;
  actionLabel?: string;
  durationMs?: number;
  /** Show in-app top toast banner (default true; set false for mobile/OS-only alerts) */
  inAppToast?: boolean;
  /** Persist into Firestore `notifications` collection when userId + tenantId are provided */
  persist?: boolean;
  tenantId?: string;
  userId?: string;
  type?: AppNotification['type'];
  metadata?: Record<string, any>;
  /** Trigger native OS / Installed PWA notification if permission is granted (when persist is false) */
  browserPush?: boolean;
}

/**
 * Unified notification helper for NOTX Connect:
 * 1) Optionally shows immediate in-app toast banner (only for necessary active-session feedback)
 * 2) Optionally persists to Firestore `notifications` inbox (which also triggers native push)
 * 3) Optionally fires a native PWA/browser notification directly
 */
export async function notifyUser(params: NotifyUserParams): Promise<void> {
  if (params.inAppToast !== false) {
    emitToast({
      title: params.title,
      message: params.message,
      tone: params.tone,
      link: params.link,
      actionLabel: params.actionLabel,
      durationMs: params.durationMs,
    });
  }

  if (params.persist && params.userId && params.tenantId) {
    await sendAppNotification({
      tenantId: params.tenantId,
      userId: params.userId,
      title: params.title,
      message: params.message,
      type: params.type || 'system',
      link: params.link,
      metadata: params.metadata,
    });
    return;
  }

  if (params.browserPush) {
    await sendBrowserNotification(params.title, params.message, params.link);
  }
}
