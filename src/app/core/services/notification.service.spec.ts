import { TestBed } from '@angular/core/testing';
import { MessageService } from 'primeng/api';

import { NotificationService } from './notification.service';

describe('NotificationService', () => {
  let messages: jasmine.SpyObj<MessageService>;
  let service: NotificationService;

  beforeEach(() => {
    messages = jasmine.createSpyObj<MessageService>('MessageService', ['add', 'clear']);
    TestBed.configureTestingModule({
      providers: [{ provide: MessageService, useValue: messages }],
    });
    service = TestBed.inject(NotificationService);
  });

  it('should show each severity with a sensible lifetime', () => {
    service.success('Added');
    service.info('FYI', 'details');
    service.warn('Careful');
    service.error('Failed');

    const severities = messages.add.calls.allArgs().map(([m]) => m.severity);
    expect(severities).toEqual(['success', 'info', 'warn', 'error']);
    expect(messages.add.calls.argsFor(1)[0]).toEqual(
      jasmine.objectContaining({ summary: 'FYI', detail: 'details' }),
    );
    expect(messages.add.calls.allArgs().every(([m]) => (m.life ?? 0) > 0)).toBeTrue();
  });

  it('should clear all notifications', () => {
    service.clear();

    expect(messages.clear).toHaveBeenCalled();
  });
});
