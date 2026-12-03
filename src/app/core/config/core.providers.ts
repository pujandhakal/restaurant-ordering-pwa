import { DEFAULT_CURRENCY_CODE, ErrorHandler, inject, LOCALE_ID, Provider } from '@angular/core';
import { TitleStrategy } from '@angular/router';
import { MessageService } from 'primeng/api';

import { GlobalErrorHandler } from '../error-handling/global-error-handler';
import { AppTitleStrategy } from '../services/app-title.strategy';
import { APP_CONFIG } from './app-config';

/**
 * App-wide infrastructure providers. Register once, in `app.config.ts`.
 * Locale and currency come from APP_CONFIG and are exposed through Angular's standard tokens,
 * so shared pipes stay independent of core/.
 */
export function provideCore(): Provider[] {
  return [
    MessageService,
    { provide: ErrorHandler, useClass: GlobalErrorHandler },
    { provide: TitleStrategy, useClass: AppTitleStrategy },
    { provide: LOCALE_ID, useFactory: () => inject(APP_CONFIG).locale },
    { provide: DEFAULT_CURRENCY_CODE, useFactory: () => inject(APP_CONFIG).currency },
  ];
}
