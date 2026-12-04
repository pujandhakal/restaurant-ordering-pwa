import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { InstallOption, InstallPromptService } from '@core/services/install-prompt.service';
import { NotificationService } from '@core/services/notification.service';
import { BehaviorSubject } from 'rxjs';

import { InstallCardComponent } from './install-card.component';

describe('InstallCardComponent', () => {
  let fixture: ComponentFixture<InstallCardComponent>;
  let option$: BehaviorSubject<InstallOption>;
  let installer: {
    option$: BehaviorSubject<InstallOption>;
    install: jasmine.Spy;
    dismiss: jasmine.Spy;
  };
  let notifications: jasmine.SpyObj<NotificationService>;
  const query = (testId: string): HTMLElement | null =>
    (fixture.nativeElement as HTMLElement).querySelector(`[data-testid="${testId}"]`);

  beforeEach(() => {
    option$ = new BehaviorSubject<InstallOption>(null);
    installer = {
      option$,
      install: jasmine.createSpy('install').and.resolveTo(true),
      dismiss: jasmine.createSpy('dismiss').and.callFake(() => option$.next(null)),
    };
    notifications = jasmine.createSpyObj<NotificationService>('NotificationService', ['success']);
    TestBed.configureTestingModule({
      imports: [InstallCardComponent],
      providers: [
        { provide: InstallPromptService, useValue: installer },
        { provide: NotificationService, useValue: notifications },
      ],
    });
    fixture = TestBed.createComponent(InstallCardComponent);
    fixture.detectChanges();
  });

  it('should render nothing when the app cannot be installed', () => {
    expect(query('install-card')).toBeNull();
  });

  it('should install through the browser prompt and confirm it', fakeAsync(() => {
    option$.next('prompt');
    fixture.detectChanges();

    query('install-app')?.click();
    tick();

    expect(installer.install).toHaveBeenCalled();
    expect(notifications.success).toHaveBeenCalledWith(
      'App installed',
      jasmine.stringContaining('home screen'),
    );
  }));

  it('should not celebrate a declined install', fakeAsync(() => {
    installer.install.and.resolveTo(false);
    option$.next('prompt');
    fixture.detectChanges();

    query('install-app')?.click();
    tick();

    expect(notifications.success).not.toHaveBeenCalled();
  }));

  it('should explain the iOS steps, without an install button', () => {
    option$.next('ios');
    fixture.detectChanges();

    expect(query('install-ios-steps')?.textContent).toContain('Add to Home Screen');
    expect(query('install-app')).toBeNull();
  });

  it('should go away on "Not now"', () => {
    option$.next('ios');
    fixture.detectChanges();

    query('install-dismiss')?.click();
    fixture.detectChanges();

    expect(installer.dismiss).toHaveBeenCalled();
    expect(query('install-card')).toBeNull();
  });
});
