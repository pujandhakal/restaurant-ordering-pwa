import { Environment } from './environment.model';

/** Development settings, swapped in through `fileReplacements` in angular.json. */
export const environment: Environment = {
  production: false,
  serviceWorkerEnabled: false,
  minLogLevel: 'debug',
};
