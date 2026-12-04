import { TestBed } from '@angular/core/testing';
import { Message, MessageService } from 'primeng/api';

import { NotificationService } from './notification.service';

describe('NotificationService', () => {
  let messages: jasmine.SpyObj<MessageService>;
  let service: NotificationService;
  const shown = (index: number): Message => messages.add.calls.argsFor(index)[0];

  beforeEach(() => {
    messages = jasmine.createSpyObj<MessageService>('MessageService', ['add', 'clear']);
    TestBed.configureTestingModule({
      providers: [{ provide: MessageService, useValue: messages }],
    });
    service = TestBed.inject(NotificationService);
  });

  it('should show each severity with an icon and a sensible lifetime', () => {
    service.success('Added');
    service.info('FYI', 'details');
    service.warn('Careful');
    service.error('Failed');

    const severities = messages.add.calls.allArgs().map(([m]) => m.severity);
    expect(severities).toEqual(['success', 'info', 'warn', 'error']);
    expect(shown(1)).toEqual(
      jasmine.objectContaining({ summary: 'FYI', detail: 'details', icon: 'pi-info-circle' }),
    );
    expect(messages.add.calls.allArgs().every(([m]) => (m.life ?? 0) > 0)).toBeTrue();
    expect(new Set(messages.add.calls.allArgs().map(([m]) => m.id)).size).toBe(4);
  });

  it('should run a toast action once and dismiss the toasts', () => {
    const undo = jasmine.createSpy('undo');
    service.info('Removed', 'Margherita', { label: 'Undo', run: undo });
    const message = shown(0);

    expect(message.data).toEqual({ actionLabel: 'Undo' });
    expect(message.life).toBe(8000);
    expect(message.sticky).toBeFalse();

    service.runAction(message);
    service.runAction(message);

    expect(undo).toHaveBeenCalledTimes(1);
    expect(messages.clear).toHaveBeenCalled();
  });

  it('should keep a sticky toast until the user acts on it', () => {
    service.info('Update', undefined, { label: 'Reload', run: () => undefined, sticky: true });

    expect(shown(0).sticky).toBeTrue();
  });

  it('should forget the action of a toast that closed', () => {
    const undo = jasmine.createSpy('undo');
    service.warn('Removed', undefined, { label: 'Undo', run: undo });

    service.dismiss(shown(0));
    service.runAction(shown(0));

    expect(undo).not.toHaveBeenCalled();
  });

  it('should clear all notifications', () => {
    service.clear();

    expect(messages.clear).toHaveBeenCalled();
  });
});
