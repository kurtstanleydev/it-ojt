export type ToastTone = "default" | "success" | "error" | "warning" | "info";

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastOptions {
  id?: string;
  description?: string;
  duration?: number;
  action?: ToastAction;
  dismissible?: boolean;
}

export interface ToastRecord {
  id: string;
  title: string;
  description?: string;
  tone: ToastTone;
  duration: number;
  action?: ToastAction;
  dismissible: boolean;
  createdAt: number;
  updatedAt: number;
  closing: boolean;
}

export const TOAST_MAX_VISIBLE = 3;
export const TOAST_MAX_STORED = 5;
export const TOAST_EXIT_MS = 210;

const DEFAULT_DURATION_BY_TONE: Record<ToastTone, number> = {
  default: 3600,
  success: 3400,
  info: 3600,
  warning: 4500,
  error: 5200,
};

type ToastListener = () => void;

const listeners = new Set<ToastListener>();
const exitTimers = new Map<string, ReturnType<typeof setTimeout>>();

let toastsSnapshot: readonly ToastRecord[] = [];
let nextAutoId = 1;

const EMPTY_SERVER_SNAPSHOT: readonly ToastRecord[] = [];

function emit() {
  for (const listener of listeners) {
    listener();
  }
}

function clearExitTimer(id: string) {
  const existing = exitTimers.get(id);
  if (existing !== undefined) {
    clearTimeout(existing);
    exitTimers.delete(id);
  }
}

function removeImmediate(id: string) {
  clearExitTimer(id);
  if (!toastsSnapshot.some((item) => item.id === id)) return;
  toastsSnapshot = toastsSnapshot.filter((item) => item.id !== id);
  emit();
}

function pushToast(
  tone: ToastTone,
  title: string,
  options: ToastOptions = {},
): string {
  const trimmedTitle = title.trim();
  if (!trimmedTitle) return "";

  const now = Date.now();
  const id = options.id?.trim() || `toast-${nextAutoId++}`;
  const duration =
    options.duration !== undefined
      ? options.duration
      : DEFAULT_DURATION_BY_TONE[tone];
  const dismissible = options.dismissible ?? true;
  const description = options.description?.trim() || undefined;

  clearExitTimer(id);

  const existing = toastsSnapshot.find((item) => item.id === id);
  if (existing) {
    const updated: ToastRecord = {
      ...existing,
      title: trimmedTitle,
      description,
      tone,
      duration,
      action: options.action,
      dismissible,
      updatedAt: now,
      closing: false,
    };
    const without = toastsSnapshot.filter((item) => item.id !== id);
    toastsSnapshot = [updated, ...without];
    emit();
    return id;
  }

  const record: ToastRecord = {
    id,
    title: trimmedTitle,
    description,
    tone,
    duration,
    action: options.action,
    dismissible,
    createdAt: now,
    updatedAt: now,
    closing: false,
  };

  const next = [record, ...toastsSnapshot];
  if (next.length > TOAST_MAX_STORED) {
    for (const dropped of next.slice(TOAST_MAX_STORED)) {
      clearExitTimer(dropped.id);
    }
    toastsSnapshot = next.slice(0, TOAST_MAX_STORED);
  } else {
    toastsSnapshot = next;
  }

  emit();
  return id;
}

export function dismissToast(id?: string): void {
  if (id === undefined) {
    if (toastsSnapshot.length === 0) return;
    const ids = toastsSnapshot.map((item) => item.id);
    toastsSnapshot = toastsSnapshot.map((item) => ({ ...item, closing: true }));
    emit();
    for (const targetId of ids) {
      clearExitTimer(targetId);
      exitTimers.set(
        targetId,
        setTimeout(() => removeImmediate(targetId), TOAST_EXIT_MS),
      );
    }
    return;
  }

  const target = toastsSnapshot.find((item) => item.id === id);
  if (!target || target.closing) return;

  toastsSnapshot = toastsSnapshot.map((item) =>
    item.id === id ? { ...item, closing: true } : item,
  );
  emit();

  clearExitTimer(id);
  exitTimers.set(
    id,
    setTimeout(() => removeImmediate(id), TOAST_EXIT_MS),
  );
}

export function clearAllToastsImmediate(): void {
  for (const timer of exitTimers.values()) {
    clearTimeout(timer);
  }
  exitTimers.clear();
  if (toastsSnapshot.length === 0) return;
  toastsSnapshot = [];
  emit();
}

export function subscribeToasts(listener: ToastListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getToastsSnapshot(): readonly ToastRecord[] {
  return toastsSnapshot;
}

export function getServerToastsSnapshot(): readonly ToastRecord[] {
  return EMPTY_SERVER_SNAPSHOT;
}

interface ToastApi {
  (title: string, options?: ToastOptions): string;
  success: (title: string, options?: ToastOptions) => string;
  error: (title: string, options?: ToastOptions) => string;
  warning: (title: string, options?: ToastOptions) => string;
  info: (title: string, options?: ToastOptions) => string;
  dismiss: (id?: string) => void;
  clear: () => void;
}

const toastFn = ((title: string, options?: ToastOptions) =>
  pushToast("default", title, options)) as ToastApi;

toastFn.success = (title, options) => pushToast("success", title, options);
toastFn.error = (title, options) => pushToast("error", title, options);
toastFn.warning = (title, options) => pushToast("warning", title, options);
toastFn.info = (title, options) => pushToast("info", title, options);
toastFn.dismiss = dismissToast;
toastFn.clear = clearAllToastsImmediate;

export const toast: ToastApi = toastFn;
