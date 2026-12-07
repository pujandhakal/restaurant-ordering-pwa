import { Component, NgZone } from '@angular/core';
import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';
import { BehaviorSubject } from 'rxjs';

import { NetworkStatusService } from '../../services/network-status.service';
import { NotificationService } from '../../services/notification.service';
import { PAGE_ANIMATION_CLASS, ShellComponent } from './shell.component';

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
          { path: 'a', title: 'Page A', component: BlankComponent },
          {
            path: 'b',
            title: 'Long title of B',
            data: { screenName: 'B' },
            component: BlankComponent,
          },
        ]),
      ],
      providers: [{ provide: NetworkStatusService, useValue: { isOnline$: online$ } }],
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
    expect(host.querySelector('app-toast-host')).not.toBeNull();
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

  it('should name the screen in the app bar: its own short name, or else the page title', fakeAsync(() => {
    const name = (): string | undefined =>
      host.querySelector('[data-testid="screen-name"]')?.textContent?.trim();

    navigate('/a');
    tick();
    fixture.detectChanges();
    expect(name()).toBe('Page A');

    navigate('/b');
    tick();
    fixture.detectChanges();
    expect(name()).toBe('B');
  }));

  it('should animate page changes, but not the first page (it holds back the first paint)', fakeAsync(() => {
    navigate('/a');
    tick();
    expect(main().classList).not.toContain(PAGE_ANIMATION_CLASS);

    navigate('/b');
    tick();
    expect(main().classList).toContain(PAGE_ANIMATION_CLASS);
  }));

  it('should focus the main landmark from the skip link without navigating', () => {
    const skipLink = host.querySelector<HTMLAnchorElement>('.skip-link');
    const event = new MouseEvent('click', { cancelable: true });

    skipLink?.dispatchEvent(event);

    expect(event.defaultPrevented).toBeTrue();
    expect(document.activeElement).toBe(main());
  });

  it('should render notifications', () => {
    TestBed.inject(NotificationService).info('Removed', 'Margherita');
    fixture.detectChanges();

    expect(host.querySelector('[data-testid="toast"]')?.textContent).toContain('Removed');
    TestBed.inject(NotificationService).clear();
  });
});
