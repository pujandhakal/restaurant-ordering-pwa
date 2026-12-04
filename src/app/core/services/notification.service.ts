import { Injectable, OnDestroy } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';

export type NotificationSeverity = 'success' | 'info' | 'warn' | 'error';

/** A single button in a toast, such as "Undo". */
export interface NotificationAction {
  readonly label: string;
  readonly run: () => void;
  /** Keep the toast until the user acts or closes it (for messages that must not be missed). */
  readonly sticky?: boolean;
}

/** A toast as the shell renders it. */
export interface Toast {
  readonly id: number;
  readonly severity: NotificationSeverity;
  readonly summary: string;
  readonly detail?: string;
  readonly actionLabel?: string;
  /** PrimeIcons class, e.g. `pi-check`. */
  readonly icon: string;
  readonly sticky: boolean;
}

const DEFAULT_LIFE_MS: Readonly<Record<NotificationSeverity, number>> = {
  success: 2500,
  info: 3500,
  warn: 5000,
  error: 6000,
};
/** Toasts with an action stay longer, so there is time to reach the button. */
const ACTION_LIFE_MS = 8000;
/** Older toasts give way to newer ones beyond this. */
const MAX_VISIBLE = 3;

const ICONS: Readonly<Record<NotificationSeverity, string>> = {
  success: 'pi-check',
  info: 'pi-info-circle',
  warn: 'pi-exclamation-triangle',
  error: 'pi-times-circle',
};

interface Timer {
  handle: ReturnType<typeof setTimeout> | null;
  remainingMs: number;
  startedAt: number;
}

/**
 * The single entry point for transient user notifications (rendered by the shell's toast host).
 * Toasts pause while hovered or focused, so there is time to read them and reach their button.
 */
@Injectable({ providedIn: 'root' })
export class NotificationService implements OnDestroy {
  private readonly state = new BehaviorSubject<readonly Toast[]>([]);
  private readonly actions = new Map<number, () => void>();
  private readonly timers = new Map<number, Timer>();
  private nextId = 0;

  readonly toasts$: Observable<readonly Toast[]> = this.state.asObservable();

  success(summary: string, detail?: string, action?: NotificationAction): void {
    this.show('success', summary, detail, action);
  }

  info(summary: string, detail?: string, action?: NotificationAction): void {
    this.show('info', summary, detail, action);
  }

  warn(summary: string, detail?: string, action?: NotificationAction): void {
    this.show('warn', summary, detail, action);
  }

  error(summary: string, detail?: string, action?: NotificationAction): void {
    this.show('error', summary, detail, action);
  }

  /** Runs a toast's action (at most once) and closes the toast. */
  runAction(id: number): void {
    const run = this.actions.get(id);
    this.dismiss(id);
    run?.();
  }

  dismiss(id: number): void {
    this.stopTimer(id);
    this.actions.delete(id);
    this.state.next(this.state.value.filter((toast) => toast.id !== id));
  }

  /** Stops a toast's countdown (pointer over it, or focus inside it). */
  pause(id: number): void {
    const timer = this.timers.get(id);
    if (timer?.handle) {
      clearTimeout(timer.handle);
      timer.handle = null;
      timer.remainingMs = Math.max(0, timer.remainingMs - (Date.now() - timer.startedAt));
    }
  }

  /** Continues a paused countdown with the time that was left. */
  resume(id: number): void {
    const timer = this.timers.get(id);
    if (timer && !timer.handle) {
      this.startTimer(id, timer);
    }
  }

  clear(): void {
    [...this.timers.keys()].forEach((id) => this.stopTimer(id));
    this.actions.clear();
    this.state.next([]);
  }

  ngOnDestroy(): void {
    this.clear();
  }

  private show(
    severity: NotificationSeverity,
    summary: string,
    detail?: string,
    action?: NotificationAction,
  ): void {
    const id = ++this.nextId;
    const sticky = action?.sticky ?? false;
    if (action) {
      this.actions.set(id, action.run);
    }
    const toast: Toast = {
      id,
      severity,
      summary,
      detail,
      actionLabel: action?.label,
      icon: ICONS[severity],
      sticky,
    };
    const visible = [...this.state.value, toast];
    visible.slice(0, Math.max(0, visible.length - MAX_VISIBLE)).forEach((old) => {
      this.stopTimer(old.id);
      this.actions.delete(old.id);
    });
    this.state.next(visible.slice(-MAX_VISIBLE));

    if (!sticky) {
      const life = action ? ACTION_LIFE_MS : DEFAULT_LIFE_MS[severity];
      this.startTimer(id, { handle: null, remainingMs: life, startedAt: 0 });
    }
  }

  private startTimer(id: number, timer: Timer): void {
    timer.startedAt = Date.now();
    timer.handle = setTimeout(() => this.dismiss(id), timer.remainingMs);
    this.timers.set(id, timer);
  }

  private stopTimer(id: number): void {
    const timer = this.timers.get(id);
    if (timer?.handle) {
      clearTimeout(timer.handle);
    }
    this.timers.delete(id);
  }
}
