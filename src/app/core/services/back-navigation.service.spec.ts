import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';

import { BackNavigationService } from './back-navigation.service';

describe('BackNavigationService', () => {
  let location: jasmine.SpyObj<Location>;
  let router: jasmine.SpyObj<Router>;
  let service: BackNavigationService;

  beforeEach(() => {
    location = jasmine.createSpyObj<Location>('Location', ['back', 'getState']);
    router = jasmine.createSpyObj<Router>('Router', ['navigateByUrl']);
    TestBed.configureTestingModule({
      providers: [
        { provide: Location, useValue: location },
        { provide: Router, useValue: router },
      ],
    });
    service = TestBed.inject(BackNavigationService);
  });

  it('should go back in history after navigating within the app', () => {
    location.getState.and.returnValue({ navigationId: 2 });

    service.back('/menu');

    expect(location.back).toHaveBeenCalled();
    expect(router.navigateByUrl).not.toHaveBeenCalled();
  });

  for (const state of [null, { navigationId: 1 }]) {
    it(`should open the fallback page on a direct visit (state: ${JSON.stringify(state)})`, () => {
      location.getState.and.returnValue(state);

      service.back('/menu');

      expect(location.back).not.toHaveBeenCalled();
      expect(router.navigateByUrl).toHaveBeenCalledWith('/menu');
    });
  }
});
