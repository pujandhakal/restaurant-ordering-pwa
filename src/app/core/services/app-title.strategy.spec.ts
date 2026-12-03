import { Component, NgZone } from '@angular/core';
import { fakeAsync, TestBed, tick } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { Router, TitleStrategy } from '@angular/router';
import { RouterTestingModule } from '@angular/router/testing';

import { APP_CONFIG, DEFAULT_APP_CONFIG } from '../config/app-config';
import { AppTitleStrategy } from './app-title.strategy';

@Component({ standalone: true, template: '' })
class BlankComponent {}

function navigate(url: string): void {
  TestBed.inject(NgZone).run(() => TestBed.inject(Router).navigateByUrl(url));
}

describe('AppTitleStrategy', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        RouterTestingModule.withRoutes([
          { path: 'menu', title: 'Menu', component: BlankComponent },
          { path: 'untitled', component: BlankComponent },
        ]),
      ],
      providers: [
        { provide: TitleStrategy, useClass: AppTitleStrategy },
        { provide: APP_CONFIG, useValue: { ...DEFAULT_APP_CONFIG, appName: 'Test Kitchen' } },
      ],
    });
  });

  it('should suffix route titles with the app name', fakeAsync(() => {
    navigate('/menu');
    tick();

    expect(TestBed.inject(Title).getTitle()).toBe('Menu | Test Kitchen');
  }));

  it('should fall back to the app name for routes without a title', fakeAsync(() => {
    navigate('/untitled');
    tick();

    expect(TestBed.inject(Title).getTitle()).toBe('Test Kitchen');
  }));
});
