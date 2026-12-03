import { TestBed } from '@angular/core/testing';

import { LoggerService } from '../services/logger.service';
import { NotificationService } from '../services/notification.service';
import { ERROR_TOAST_THROTTLE_MS, GlobalErrorHandler } from './global-error-handler';

describe('GlobalErrorHandler', () => {
  let logger: jasmine.SpyObj<LoggerService>;
  let notifications: jasmine.SpyObj<NotificationService>;
  let handler: GlobalErrorHandler;
  let now: number;

  beforeEach(() => {
    logger = jasmine.createSpyObj<LoggerService>('LoggerService', ['error']);
    notifications = jasmine.createSpyObj<NotificationService>('NotificationService', [
      'error',
      'warn',
    ]);
    TestBed.configureTestingModule({
      providers: [
        GlobalErrorHandler,
        { provide: LoggerService, useValue: logger },
        { provide: NotificationService, useValue: notifications },
      ],
    });
    handler = TestBed.inject(GlobalErrorHandler);
    now = 1_000_000;
    spyOn(Date, 'now').and.callFake(() => now);
  });

  it('should log the error and show a friendly message', () => {
    const error = new Error('boom');

    handler.handleError(error);

    expect(logger.error).toHaveBeenCalledWith('Unhandled error', error);
    expect(notifications.error).toHaveBeenCalledTimes(1);
  });

  it('should log every error but throttle repeated toasts', () => {
    handler.handleError(new Error('one'));
    now += ERROR_TOAST_THROTTLE_MS - 1;
    handler.handleError(new Error('two'));
    now += 1;
    handler.handleError('three');

    expect(logger.error).toHaveBeenCalledTimes(3);
    expect(notifications.error).toHaveBeenCalledTimes(2);
  });

  it('should ask for a reload when a lazy chunk fails to load after a deploy', () => {
    handler.handleError(
      new Error('Uncaught (in promise): ChunkLoadError: Loading chunk 387 failed.'),
    );

    expect(notifications.warn).toHaveBeenCalledWith(
      'A new version is available',
      jasmine.any(String),
    );
    expect(notifications.error).not.toHaveBeenCalled();
  });
});
