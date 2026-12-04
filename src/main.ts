import { bootstrapApplication } from '@angular/platform-browser';

import { AppComponent } from './app/app.component';
import { appConfig } from './app/app.config';
import { installTrustedTypesPolicy } from './app/core/config/trusted-types';

/**
 * Bootstraps after the next frame, so the loading screen in index.html is painted first. Without
 * this, when the scripts arrive quickly the browser runs the whole bootstrap before its first paint.
 */
function bootstrap(): void {
  bootstrapApplication(AppComponent, appConfig).catch((error: unknown) => {
    // The DI-based LoggerService is unavailable when bootstrap itself fails.
    // eslint-disable-next-line no-console
    console.error(error);
  });
}

installTrustedTypesPolicy();
requestAnimationFrame(() => setTimeout(bootstrap));
