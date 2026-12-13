export type ConfirmTone = "default" | "destructive";

export interface ConfirmActionOptions {
  title: string;
  description?: string;
  meta?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: ConfirmTone;
  requireText?: string;
}

export interface PendingConfirmRequest {
  id: number;
  options: ConfirmActionOptions;
  resolve: (confirmed: boolean) => void;
}

type ConfirmListener = (request: PendingConfirmRequest | null) => void;

const listeners = new Set<ConfirmListener>();
let activeRequest: PendingConfirmRequest | null = null;
let nextId = 1;

function emit() {
  for (const listener of listeners) {
    listener(activeRequest);
  }
}

export function subscribeConfirmRequests(listener: ConfirmListener): () => void {
  listeners.add(listener);
  listener(activeRequest);
  return () => {
    listeners.delete(listener);
  };
}

export function resolveActiveConfirm(confirmed: boolean): void {
  const current = activeRequest;
  if (!current) return;
  activeRequest = null;
  emit();
  current.resolve(confirmed);
}

/**
 * Imperatively opens the app-wide custom confirmation dialog and resolves to
 * `true` when confirmed or `false` when cancelled/dismissed.
 */
export function confirmAction(options: ConfirmActionOptions): Promise<boolean> {
  if (typeof window === "undefined" || listeners.size === 0) {
    return Promise.resolve(false);
  }

  if (activeRequest) {
    const stale = activeRequest;
    activeRequest = null;
    stale.resolve(false);
  }

  return new Promise<boolean>((resolve) => {
    activeRequest = {
      id: nextId++,
      options,
      resolve,
    };
    emit();
  });
}
