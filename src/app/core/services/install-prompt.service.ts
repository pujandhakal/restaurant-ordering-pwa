import { DOCUMENT } from '@angular/common';
import { inject, Injectable, OnDestroy } from '@angular/core';
import { BehaviorSubject, fromEvent, Observable, Subscription } from 'rxjs';

import { CLOCK } from '../config/platform.tokens';
import { StorageService } from './storage.service';

/** Chromium's install event (not in the TypeScript DOM library). */
export interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  readonly userChoice: Promise<{ readonly outcome: 'accepted' | 'dismissed' }>;
}

/** How the app can be installed here: the browser's prompt, iOS's manual steps, or not at all. */
export type InstallOption = 'prompt' | 'ios' | null;

export const INSTALL_DISMISSED_KEY = 'install-dismissed-at';
/** After "Not now", stay quiet for this long. */
const QUIET_PERIOD_MS = 30 * 24 * 60 * 60 * 1000;

/**
 * Offers to install the app. Chromium fires `beforeinstallprompt` once, early, so `start()` runs
 * at startup and keeps the event until the user asks. iOS has no prompt: it gets instructions.
 */
@Injectable({ providedIn: 'root' })
export class InstallPromptService implements OnDestroy {
  private readonly window = inject(DOCUMENT).defaultView;
  private readonly storage = inject(StorageService);
  private readonly clock = inject(CLOCK);
  private readonly state = new BehaviorSubject<InstallOption>(null);
  private deferred: BeforeInstallPromptEvent | null = null;
  private started = false;
  private readonly listeners = new Subscription();

  readonly option$: Observable<InstallOption> = this.state.asObservable();

  start(): void {
    const win = this.window;
    if (this.started || !win || this.isStandalone(win) || this.recentlyDismissed()) {
      return;
    }
    this.started = true;

    this.listeners.add(
      fromEvent(win, 'beforeinstallprompt').subscribe((event) => {
        event.preventDefault(); // show our own button instead of the browser's mini-infobar
        this.deferred = event as BeforeInstallPromptEvent;
        this.state.next('prompt');
      }),
    );
    this.listeners.add(fromEvent(win, 'appinstalled').subscribe(() => this.reset()));

    if (isIos(win.navigator)) {
      this.state.next('ios');
    }
  }

  ngOnDestroy(): void {
    this.listeners.unsubscribe();
  }

  /** Shows the browser's install dialog. Resolves `true` if the user installed the app. */
  async install(): Promise<boolean> {
    const event = this.deferred;
    this.reset(); // the event can be used only once
    if (!event) {
      return false;
    }
    await event.prompt();
    return (await event.userChoice).outcome === 'accepted';
  }

  /** "Not now": hide the offer for a while. */
  dismiss(): void {
    this.storage.write(INSTALL_DISMISSED_KEY, this.clock().getTime());
    this.reset();
  }

  private reset(): void {
    this.deferred = null;
    this.state.next(null);
  }

  private recentlyDismissed(): boolean {
    const at = this.storage.read(INSTALL_DISMISSED_KEY, isTimestamp);
    return at !== null && this.clock().getTime() - at < QUIET_PERIOD_MS;
  }

  private isStandalone(win: Window): boolean {
    const iosStandalone = (win.navigator as Navigator & { standalone?: boolean }).standalone;
    return (
      iosStandalone === true || win.matchMedia?.('(display-mode: standalone)').matches === true
    );
  }
}

function isTimestamp(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

/** iPhone, iPod or iPad (iPadOS reports itself as a Mac with touch). */
export function isIos(navigator: Navigator): boolean {
  return (
    /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}
