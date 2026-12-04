import { TestBed } from '@angular/core/testing';
import { SwUpdate, VersionEvent } from '@angular/service-worker';
import { Subject } from 'rxjs';

import { PAGE_RELOAD } from '../config/platform.tokens';
import { LoggerService } from './logger.service';
import { NotificationAction, NotificationService } from './notification.service';
import { AppUpdateService } from './app-update.service';

describe('AppUpdateService', () => {
  let versionUpdates: Subject<VersionEvent>;
  let unrecoverable: Subject<{ type: 'UNRECOVERABLE_STATE'; reason: string }>;
  let updates: { isEnabled: boolean; checkForUpdate: jasmine.Spy };
  let notifications: jasmine.SpyObj<NotificationService>;
  let logger: jasmine.SpyObj<LoggerService>;
  let reload: jasmine.Spy;

  function setup(isEnabled = true): AppUpdateService {
    versionUpdates = new Subject();
    unrecoverable = new Subject();
    updates = {
      isEnabled,
      checkForUpdate: jasmine.createSpy('checkForUpdate').and.resolveTo(false),
    };
    notifications = jasmine.createSpyObj<NotificationService>('NotificationService', [
      'info',
      'error',
    ]);
    logger = jasmine.createSpyObj<LoggerService>('LoggerService', ['warn', 'error']);
    reload = jasmine.createSpy('reload');
    TestBed.configureTestingModule({
      providers: [
        { provide: SwUpdate, useValue: { ...updates, versionUpdates, unrecoverable } },
        { provide: NotificationService, useValue: notifications },
        { provide: LoggerService, useValue: logger },
        { provide: PAGE_RELOAD, useValue: reload },
      ],
    });
    const service = TestBed.inject(AppUpdateService);
    service.start();
    return service;
  }

  const lastAction = (spy: jasmine.Spy): NotificationAction =>
    spy.calls.mostRecent().args[2] as NotificationAction;

  it('should offer a reload (never force one) when a new version is ready', () => {
    setup();
    versionUpdates.next({ type: 'VERSION_DETECTED', version: { hash: 'b' } });
    expect(notifications.info).not.toHaveBeenCalled();

    versionUpdates.next({
      type: 'VERSION_READY',
      currentVersion: { hash: 'a' },
      latestVersion: { hash: 'b' },
    });

    expect(notifications.info).toHaveBeenCalledOnceWith(
      'A new version is available',
      'Reload to update. Your cart is saved.',
      jasmine.objectContaining({ label: 'Reload', sticky: true }),
    );
    expect(reload).not.toHaveBeenCalled();
    lastAction(notifications.info).run();
    expect(reload).toHaveBeenCalled();
  });

  it('should log a failed installation without bothering the user', () => {
    setup();
    versionUpdates.next({
      type: 'VERSION_INSTALLATION_FAILED',
      version: { hash: 'b' },
      error: 'quota',
    });

    expect(logger.warn).toHaveBeenCalled();
    expect(notifications.info).not.toHaveBeenCalled();
  });

  it('should ask for a reload when the cache is broken', () => {
    setup();
    unrecoverable.next({ type: 'UNRECOVERABLE_STATE', reason: 'hash mismatch' });

    expect(logger.error).toHaveBeenCalled();
    expect(notifications.error).toHaveBeenCalled();
    lastAction(notifications.error).run();
    expect(reload).toHaveBeenCalled();
  });

  it('should check for an update when the tab becomes visible again', async () => {
    const service = setup();
    service.start(); // a second start adds no second listener
    spyOnProperty(document, 'visibilityState', 'get').and.returnValue('visible');

    document.dispatchEvent(new Event('visibilitychange'));

    expect(updates.checkForUpdate).toHaveBeenCalledTimes(1);
  });

  it('should log a failed update check', async () => {
    setup();
    updates.checkForUpdate.and.rejectWith(new Error('offline'));
    spyOnProperty(document, 'visibilityState', 'get').and.returnValue('visible');

    document.dispatchEvent(new Event('visibilitychange'));
    await Promise.resolve();
    await Promise.resolve();

    expect(logger.warn).toHaveBeenCalledWith('Update check failed', jasmine.any(Error));
  });

  it('should do nothing without a service worker', () => {
    setup(false);
    versionUpdates.next({
      type: 'VERSION_READY',
      currentVersion: { hash: 'a' },
      latestVersion: { hash: 'b' },
    });

    expect(notifications.info).not.toHaveBeenCalled();
  });
});
