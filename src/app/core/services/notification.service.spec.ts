import { discardPeriodicTasks, fakeAsync, TestBed, tick } from '@angular/core/testing';

import { NotificationService, Toast } from './notification.service';

describe('NotificationService', () => {
  let service: NotificationService;
  let toasts: readonly Toast[];

  beforeEach(() => {
    service = TestBed.inject(NotificationService);
    service.toasts$.subscribe((value) => (toasts = value));
  });

  afterEach(() => service.clear());

  it('should show each severity with an icon, then hide it after its lifetime', fakeAsync(() => {
    service.success('Added');
    service.info('FYI', 'details');
    service.error('Failed');

    expect(toasts.map((t) => t.severity)).toEqual(['success', 'info', 'error']);
    expect(toasts[1]).toEqual(
      jasmine.objectContaining({ summary: 'FYI', detail: 'details', icon: 'pi-info-circle' }),
    );
    expect(new Set(toasts.map((t) => t.id)).size).toBe(3);

    tick(2500);
    expect(toasts.map((t) => t.summary)).toEqual(['FYI', 'Failed']); // success: 2.5 s
    tick(3500);
    expect(toasts.map((t) => t.summary)).toEqual([]); // info 3.5 s, error 6 s
  }));

  it('should keep at most three toasts, dropping the oldest', fakeAsync(() => {
    ['a', 'b', 'c', 'd'].forEach((s) => service.warn(s));

    expect(toasts.map((t) => t.summary)).toEqual(['b', 'c', 'd']);
    tick(5000);
    expect(toasts).toEqual([]);
  }));

  it('should run a toast action once and close the toast', fakeAsync(() => {
    const undo = jasmine.createSpy('undo');
    service.info('Removed', 'Margherita', { label: 'Undo', run: undo });
    const [toast] = toasts;

    expect(toast.actionLabel).toBe('Undo');
    tick(7999);
    expect(toasts.length).toBe(1); // action toasts stay 8 s

    service.runAction(toast.id);
    service.runAction(toast.id);

    expect(undo).toHaveBeenCalledTimes(1);
    expect(toasts).toEqual([]);
  }));

  it('should keep a sticky toast until it is closed', fakeAsync(() => {
    service.info('Update', undefined, { label: 'Reload', run: () => undefined, sticky: true });
    tick(60_000);

    expect(toasts.length).toBe(1);
    expect(toasts[0].sticky).toBeTrue();
    service.dismiss(toasts[0].id);
    expect(toasts).toEqual([]);
  }));

  it('should pause the countdown and resume with the time that was left', fakeAsync(() => {
    service.success('Added'); // 2.5 s
    const [toast] = toasts;

    tick(1000);
    service.pause(toast.id);
    tick(10_000);
    expect(toasts.length).toBe(1);

    service.resume(toast.id);
    service.resume(toast.id); // no second timer
    tick(1499);
    expect(toasts.length).toBe(1);
    tick(1);
    expect(toasts).toEqual([]);
    discardPeriodicTasks();
  }));

  it('should forget the action of a closed toast', () => {
    const undo = jasmine.createSpy('undo');
    service.warn('Removed', undefined, { label: 'Undo', run: undo });
    const [toast] = toasts;

    service.dismiss(toast.id);
    service.runAction(toast.id);

    expect(undo).not.toHaveBeenCalled();
  });

  it('should clear all notifications', () => {
    service.info('a');
    service.error('b');
    service.clear();

    expect(toasts).toEqual([]);
  });
});
