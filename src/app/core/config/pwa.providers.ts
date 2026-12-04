import { ENVIRONMENT_INITIALIZER, inject, Provider } from '@angular/core';

import { AppUpdateService } from '../services/app-update.service';
import { InstallPromptService } from '../services/install-prompt.service';

/**
 * Starts the PWA services at startup: the install event fires early and only once, and update
 * events should be caught from the first page. Register after the service worker providers.
 */
export function providePwa(): Provider[] {
  return [
    {
      provide: ENVIRONMENT_INITIALIZER,
      multi: true,
      useValue: () => {
        inject(InstallPromptService).start();
        inject(AppUpdateService).start();
      },
    },
  ];
}
