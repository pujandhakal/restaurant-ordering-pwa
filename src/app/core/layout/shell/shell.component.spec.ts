import { Component, NgZone } from '@angular/core';
import { ComponentFixture, fakeAsync, flush, TestBed, tick } from '@angular/core/testing';
import { provideNoopAnimations } from '@angular/platform-browser/animations';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { MessageService } from 'primeng/api';
import { BehaviorSubject } from 'rxjs';

import { NetworkStatusService } from '../../services/network-status.service';
import { NotificationService } from '../../services/notification.service';
import { ShellComponent } from './shell.component';

@Component({ standalone: true, template: '<h1>Page</h1>' })
class BlankComponent {}

function navigate(url: string): void {
  TestBed.inject(NgZone).run(() => TestBed.inject(Router).navigateByUrl(url));
}

describe('ShellComponent', () => {
  let fixture: ComponentFixture<ShellComponent>;
  let online$: BehaviorSubject<boolean>;
  let host: HTMLElement;

  const main = (): HTMLElement => host.querySelector('main#main-content') as HTMLElement;

  beforeEach(() => {
    online$ = new BehaviorSubject(true);
    TestBed.configureTestingModule({
      imports: [
        ShellComponent,
        RouterTestingModule.withRoutes([
          { path: 'a', component: BlankComponent },
          { path: 'b', component: BlankComponent },
        ]),
      ],
      providers: [
        provideNoopAnimations(),
        MessageService,
        { provide: NetworkStatusService, useValue: { isOnline$: online$ } },
      ],
    });
    fixture = TestBed.createComponent(ShellComponent);
    host = fixture.nativeElement;
    document.body.appendChild(host); // focus only works for attached elements
    fixture.detectChanges();
  });

  afterEach(() => host.remove());

  it('should render the header, main landmark, bottom navigation and toast host', () => {
    expect(host.querySelector('app-top-bar')).not.toBeNull();
    expect(main()).not.toBeNull();
    expect(host.querySelector('app-bottom-nav')).not.toBeNull();
    expect(host.querySelector('p-toast')).not.toBeNull();
  });

  it('should show the offline banner only while offline', () => {
    expect(host.querySelector('[data-testid="offline-banner"]')).toBeNull();

    online$.next(false);
    fixture.detectChanges();

    expect(host.querySelector('[data-testid="offline-banner"]')).not.toBeNull();
  });

  it('should move focus to the main landmark after navigating (but not on first load)', fakeAsync(() => {
    navigate('/a');
    tick();
    expect(document.activeElement).not.toBe(main());

    navigate('/b');
    tick();
    expect(document.activeElement).toBe(main());
  }));

  it('should focus the main landmark from the skip link without navigating', () => {
    const skipLink = host.querySelector<HTMLAnchorElement>('.skip-link');
    const event = new MouseEvent('click', { cancelable: true });

    skipLink?.dispatchEvent(event);

    expect(event.defaultPrevented).toBeTrue();
    expect(document.activeElement).toBe(main());
  });

  it('should render toast actions and run them', fakeAsync(() => {
    const undo = jasmine.createSpy('undo');
    TestBed.inject(NotificationService).info('Removed', 'Margherita', { label: 'Undo', run: undo });
    fixture.detectChanges();

    const action = host.querySelector<HTMLButtonElement>('[data-testid="toast-action"]');
    expect(host.querySelector('.p-toast-summary')?.textContent).toContain('Removed');
    expect(host.querySelector('.p-toast-message-icon')?.classList).toContain('pi-info-circle');
    expect(action?.textContent?.trim()).toBe('Undo');

    action?.click();
    fixture.detectChanges();
    flush();

    expect(undo).toHaveBeenCalledTimes(1);
    expect(host.querySelector('[data-testid="toast-action"]')).toBeNull();
  }));
});
