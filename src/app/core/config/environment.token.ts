import { InjectionToken } from '@angular/core';
import { environment } from '@env/environment';
import { Environment } from '@env/environment.model';

/** Injectable access to the build-time environment, so services can be tested with other values. */
export const ENVIRONMENT = new InjectionToken<Environment>('ENVIRONMENT', {
  providedIn: 'root',
  factory: () => environment,
});
