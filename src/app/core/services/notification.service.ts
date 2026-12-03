import { inject, Injectable } from '@angular/core';
import { MessageService } from 'primeng/api';

export type NotificationSeverity = 'success' | 'info' | 'warn' | 'error';

const DEFAULT_LIFE_MS: Readonly<Record<NotificationSeverity, number>> = {
  success: 2500,
  info: 3500,
  warn: 5000,
  error: 6000,
};

/** The single entry point for transient user notifications (rendered by the shell's <p-toast>). */
@Injectable({ providedIn: 'root' })
export class NotificationService {
  private readonly messages = inject(MessageService);

  success(summary: string, detail?: string): void {
    this.show('success', summary, detail);
  }

  info(summary: string, detail?: string): void {
    this.show('info', summary, detail);
  }

  warn(summary: string, detail?: string): void {
    this.show('warn', summary, detail);
  }

  error(summary: string, detail?: string): void {
    this.show('error', summary, detail);
  }

  clear(): void {
    this.messages.clear();
  }

  private show(severity: NotificationSeverity, summary: string, detail?: string): void {
    this.messages.add({ severity, summary, detail, life: DEFAULT_LIFE_MS[severity] });
  }
}
