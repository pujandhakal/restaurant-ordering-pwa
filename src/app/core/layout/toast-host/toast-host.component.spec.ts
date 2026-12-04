import { ComponentFixture, TestBed } from '@angular/core/testing';

import { NotificationService } from '../../services/notification.service';
import { ToastHostComponent } from './toast-host.component';

describe('ToastHostComponent', () => {
  let fixture: ComponentFixture<ToastHostComponent>;
  let notifications: NotificationService;
  const el = (): HTMLElement => fixture.nativeElement as HTMLElement;
  const toasts = (): HTMLElement[] => Array.from(el().querySelectorAll('[data-testid="toast"]'));

  beforeEach(() => {
    fixture = TestBed.createComponent(ToastHostComponent);
    notifications = TestBed.inject(NotificationService);
    fixture.detectChanges();
  });

  afterEach(() => notifications.clear());

  it('should render toasts inside a permanent polite live region', () => {
    const region = el().querySelector('[data-testid="toasts"]');
    expect(region?.getAttribute('aria-live')).toBe('polite');

    notifications.success('Added to cart', '2 × Margherita');
    fixture.detectChanges();

    const [toast] = toasts();
    expect(toast.getAttribute('role')).toBe('status');
    expect(toast.textContent).toContain('Added to cart');
    expect(toast.textContent).toContain('2 × Margherita');
    expect(toast.querySelector('.pi')?.classList).toContain('pi-check');
  });

  it('should announce errors and warnings at once', () => {
    notifications.error('Failed');
    notifications.warn('Careful');
    fixture.detectChanges();

    expect(toasts().map((t) => t.getAttribute('role'))).toEqual(['alert', 'alert']);
  });

  it('should run the action and close from the buttons', () => {
    const undo = jasmine.createSpy('undo');
    notifications.info('Removed', undefined, { label: 'Undo', run: undo });
    notifications.info('Other');
    fixture.detectChanges();

    el().querySelector<HTMLButtonElement>('[data-testid="toast-action"]')?.click();
    fixture.detectChanges();
    expect(undo).toHaveBeenCalled();
    expect(toasts().length).toBe(1);

    el().querySelector<HTMLButtonElement>('[data-testid="toast-close"]')?.click();
    fixture.detectChanges();
    expect(toasts().length).toBe(0);
  });

  it('should pause while hovered or focused', () => {
    const pause = spyOn(notifications, 'pause');
    const resume = spyOn(notifications, 'resume');
    notifications.info('Hello');
    fixture.detectChanges();
    const [toast] = toasts();

    toast.dispatchEvent(new Event('mouseenter'));
    toast.dispatchEvent(new Event('mouseleave'));
    toast.dispatchEvent(new FocusEvent('focusin'));
    toast.dispatchEvent(new FocusEvent('focusout'));

    expect(pause).toHaveBeenCalledTimes(2);
    expect(resume).toHaveBeenCalledTimes(2);
  });
});
