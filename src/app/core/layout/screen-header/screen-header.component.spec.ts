import { Component, NgZone } from '@angular/core';
import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';

import { APP_CONFIG } from '../../config/app-config';
import { ScreenHeaderComponent } from './screen-header.component';

@Component({ standalone: true, template: '' })
class BlankComponent {}

describe('ScreenHeaderComponent', () => {
  let fixture: ComponentFixture<ScreenHeaderComponent>;
  let host: HTMLElement;
  let router: Router;

  const query = <T extends HTMLElement>(id: string): T | null =>
    host.querySelector<T>(`[data-testid="${id}"]`);
  const input = (): HTMLInputElement => query<HTMLInputElement>('bar-search') as HTMLInputElement;

  function go(url: string): void {
    TestBed.inject(NgZone).run(() => router.navigateByUrl(url));
    tick();
    fixture.detectChanges();
  }

  function type(value: string): void {
    input().value = value;
    input().dispatchEvent(new Event('input'));
  }

  function settle(): void {
    tick(TestBed.inject(APP_CONFIG).searchDebounceMs);
    tick();
    fixture.detectChanges();
  }

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        ScreenHeaderComponent,
        RouterTestingModule.withRoutes([
          { path: 'menu', component: BlankComponent },
          { path: 'cart', component: BlankComponent },
        ]),
      ],
    });
    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(ScreenHeaderComponent);
    fixture.componentRef.setInput('screenName', 'Your cart');
    host = fixture.nativeElement;
    document.body.appendChild(host); // focus only works for attached elements
    fixture.detectChanges();
  });

  afterEach(() => host.remove());

  it('should show the name of the screen, and no search field until the icon is tapped', fakeAsync(() => {
    go('/menu');
    const name = query('screen-name');
    expect(name?.textContent?.trim()).toBe('Your cart');
    expect(name?.getAttribute('aria-hidden')).toBe('true'); // the page's h1 says it already
    expect(query('bar-search')).toBeNull();

    query('bar-search-open')?.click();

    expect(document.activeElement).toBe(input());
    expect(query('screen-name')).toBeNull();
  }));

  it('should filter the menu while typing, keeping the category', fakeAsync(() => {
    go('/menu?category=pizza');
    query('bar-search-open')?.click();
    type('  basil ');
    settle();

    expect(router.url).toBe('/menu?category=pizza&q=basil');
    expect(input().value).toBe('  basil '); // the text being typed is left alone
  }));

  it('should offer search only on the menu', fakeAsync(() => {
    go('/menu');
    expect(query('bar-search-open')).not.toBeNull();

    go('/cart');
    expect(query('bar-search-open')).toBeNull();
    expect(query('screen-name')).not.toBeNull();
  }));

  it('should show the results at once on submit', fakeAsync(() => {
    go('/menu');
    query('bar-search-open')?.click();
    type('basil');
    host.querySelector('form')?.dispatchEvent(new Event('submit', { cancelable: true }));
    tick();

    expect(router.url).toBe('/menu?q=basil');
    expect(document.activeElement).not.toBe(input()); // closes the on-screen keyboard
    settle();
  }));

  it('should clear the search and return focus to the icon when closed', fakeAsync(() => {
    go('/menu?q=basil');
    expect(input().value).toBe('basil'); // a search in the URL is shown

    query('bar-search-close')?.click();
    settle();

    expect(router.url).toBe('/menu');
    expect(query('bar-search')).toBeNull();
    expect(document.activeElement).toBe(query('bar-search-open'));
  }));

  it('should close with Escape', fakeAsync(() => {
    go('/menu');
    query('bar-search-open')?.click();
    input().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    settle();

    expect(query('bar-search')).toBeNull();
  }));

  it('should close on a new page', fakeAsync(() => {
    go('/menu?q=basil');
    go('/cart');

    expect(query('bar-search')).toBeNull();
  }));
});
