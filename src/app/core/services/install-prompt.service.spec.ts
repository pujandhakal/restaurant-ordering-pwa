import { TestBed } from '@angular/core/testing';
import { FakeStorage } from '@testing/fake-storage';

import { CLOCK } from '../config/platform.tokens';
import {
  BeforeInstallPromptEvent,
  INSTALL_DISMISSED_KEY,
  InstallOption,
  InstallPromptService,
  isIos,
} from './install-prompt.service';
import { BROWSER_STORAGE } from './storage.service';

const NOW = new Date('2026-12-04T12:00:00Z');
const DAY = 24 * 60 * 60 * 1000;

function installEvent(outcome: 'accepted' | 'dismissed'): BeforeInstallPromptEvent & {
  prompt: jasmine.Spy;
} {
  const event = new Event('beforeinstallprompt', { cancelable: true });
  return Object.assign(event, {
    prompt: jasmine.createSpy('prompt').and.resolveTo(),
    userChoice: Promise.resolve({ outcome }),
  });
}

describe('InstallPromptService', () => {
  let storage: FakeStorage;
  let service: InstallPromptService;
  let option: InstallOption;

  function setup(dismissedAt?: number): void {
    storage = new FakeStorage();
    if (dismissedAt !== undefined) {
      storage.setItem(`roa:v1:${INSTALL_DISMISSED_KEY}`, JSON.stringify(dismissedAt));
    }
    TestBed.configureTestingModule({
      providers: [
        { provide: BROWSER_STORAGE, useValue: storage },
        { provide: CLOCK, useValue: () => NOW },
      ],
    });
    service = TestBed.inject(InstallPromptService);
    service.option$.subscribe((value) => (option = value));
    service.start();
  }

  it('should keep the browser prompt for our own install button', async () => {
    setup();
    expect(option).toBeNull();

    const event = installEvent('accepted');
    window.dispatchEvent(event);

    expect(event.defaultPrevented).toBeTrue();
    expect(option).toBe('prompt');
    expect(await service.install()).toBeTrue();
    expect(event.prompt).toHaveBeenCalled();
    expect(option).toBeNull();
    expect(await service.install()).toBeFalse(); // the event works only once
  });

  it('should report a declined install', async () => {
    setup();
    window.dispatchEvent(installEvent('dismissed'));

    expect(await service.install()).toBeFalse();
  });

  it('should hide the offer once the app is installed', () => {
    setup();
    window.dispatchEvent(installEvent('accepted'));
    window.dispatchEvent(new Event('appinstalled'));

    expect(option).toBeNull();
  });

  it('should stay quiet for 30 days after "Not now"', () => {
    setup();
    window.dispatchEvent(installEvent('accepted'));
    service.dismiss();

    expect(option).toBeNull();
    expect(JSON.parse(storage.getItem(`roa:v1:${INSTALL_DISMISSED_KEY}`) ?? '0')).toBe(
      NOW.getTime(),
    );

    TestBed.resetTestingModule();
    setup(NOW.getTime() - 29 * DAY);
    window.dispatchEvent(installEvent('accepted'));
    expect(option).toBeNull();

    TestBed.resetTestingModule();
    setup(NOW.getTime() - 31 * DAY);
    window.dispatchEvent(installEvent('accepted'));
    expect(option).toBe('prompt');
  });

  it('should stop listening when destroyed', () => {
    setup();
    TestBed.resetTestingModule();
    const event = installEvent('accepted');

    window.dispatchEvent(event);

    expect(event.defaultPrevented).toBeFalse();
  });
});

describe('isIos', () => {
  const nav = (userAgent: string, platform = '', maxTouchPoints = 0): Navigator =>
    ({ userAgent, platform, maxTouchPoints }) as Navigator;

  it('should recognise iPhones and iPads, including iPadOS desktop mode', () => {
    expect(isIos(nav('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)'))).toBeTrue();
    expect(isIos(nav('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 'MacIntel', 5))).toBeTrue();
    expect(
      isIos(nav('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 'MacIntel', 0)),
    ).toBeFalse();
    expect(isIos(nav('Mozilla/5.0 (Linux; Android 14; Pixel 7)', 'Linux armv8l', 5))).toBeFalse();
  });
});
