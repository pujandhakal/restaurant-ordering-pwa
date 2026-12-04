import { inject, Injectable } from '@angular/core';
import { Message, MessageService } from 'primeng/api';

export type NotificationSeverity = 'success' | 'info' | 'warn' | 'error';

/** A single button in a toast, such as "Undo". */
export interface NotificationAction {
  readonly label: string;
  readonly run: () => void;
  /** Keep the toast until the user acts or closes it (for messages that must not be missed). */
  readonly sticky?: boolean;
}

/** What the shell's toast template reads from `Message.data`. */
export interface NotificationData {
  readonly actionLabel?: string;
}

const DEFAULT_LIFE_MS: Readonly<Record<NotificationSeverity, number>> = {
  success: 2500,
  info: 3500,
  warn: 5000,
  error: 6000,
};
/** Toasts with an action stay longer, so there is time to reach the button (it also pauses on hover). */
const ACTION_LIFE_MS = 8000;

const ICONS: Readonly<Record<NotificationSeverity, string>> = {
  success: 'pi-check',
  info: 'pi-info-circle',
  warn: 'pi-exclamation-triangle',
  error: 'pi-times-circle',
};

/** The single entry point for transient user notifications (rendered by the shell's <p-toast>). */
@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly messages = inject(MessageService);
  /** Pending actions by toast id; dropped when the toast closes. */
  private readonly actions = new Map<string, () => void>();
  private nextId = 0;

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

  /** Runs a toast's action (called by the shell) and dismisses the toasts. Each action runs at most once. */
  runAction(message: Message): void {
    const run = this.actions.get(String(message.id));
    this.clear();
    run?.();
  }

  /** Forgets a closed toast's action (called by the shell when a toast closes or expires). */
  dismiss(message: Message): void {
    this.actions.delete(String(message.id));
  }

  clear(): void {
    this.actions.clear();
    this.messages.clear();
  }

  private show(
    severity: NotificationSeverity,
    summary: string,
    detail?: string,
    action?: NotificationAction,
  ): void {
    const id = `toast-${++this.nextId}`;
    if (action) {
      this.actions.set(id, action.run);
    }
    const data: NotificationData = { actionLabel: action?.label };
    this.messages.add({
      id,
      severity,
      summary,
      detail,
      icon: ICONS[severity],
      life: action ? ACTION_LIFE_MS : DEFAULT_LIFE_MS[severity],
      sticky: action?.sticky ?? false,
      data,
    });
  }
}
