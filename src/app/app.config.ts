import { provideHttpClient } from '@angular/common/http';
import { importProvidersFrom } from '@angular/core';
import { ApplicationConfig } from '@angular/platform-browser';
import { provideAnimations } from '@angular/platform-browser/animations';
import {
  PreloadAllModules,
  provideRouter,
  withInMemoryScrolling,
  withPreloading,
} from '@angular/router';
import { ServiceWorkerModule } from '@angular/service-worker';
import { provideCore } from '@core/config/core.providers';
import { providePwa } from '@core/config/pwa.providers';
import { provideDomain } from '@domain/domain.providers';
import { environment } from '@env/environment';

import { APP_ROUTES } from './app.routes';

/**
 * Root providers for the standalone application.
 * Angular 15 has no `provideServiceWorker()`, so the module is bridged with `importProvidersFrom`.
 */
export const appConfig: ApplicationConfig = {
  providers: [
    ...provideCore(),
    ...provideDomain(),
    provideRouter(
      APP_ROUTES,
      withPreloading(PreloadAllModules),
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled', anchorScrolling: 'enabled' }),
    ),
    provideHttpClient(),
    provideAnimations(),
    importProvidersFrom(
      ServiceWorkerModule.register('ngsw-worker.js', {
        enabled: environment.serviceWorkerEnabled,
        // Register once the app is stable, or after 30 seconds, whichever comes first.
        registrationStrategy: 'registerWhenStable:30000',
      }),
    ),
    ...providePwa(),
  ],
};
