/** Log levels in ascending severity. Levels below `minLogLevel` are suppressed. */
export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

/**
 * Build-time environment settings.
 * Everything here ships to the browser, so it is public: never put secrets in it.
 */
export interface Environment {
  readonly production: boolean;
  readonly serviceWorkerEnabled: boolean;
  readonly minLogLevel: LogLevel;
}
