import { Environment } from './environment.model';

/** Production settings (default). Replaced by `environment.development.ts` in development builds. */
export const environment: Environment = {
  production: true,
  serviceWorkerEnabled: true,
  minLogLevel: 'warn',
};
