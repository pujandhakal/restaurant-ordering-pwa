/* eslint-disable no-console -- LoggerService is the single sanctioned console wrapper (engineering_requirement §13). */
import { inject, Injectable } from '@angular/core';
import { LogLevel } from '@env/environment.model';

import { ENVIRONMENT } from '../config/environment.token';

const LEVEL_WEIGHT: Readonly<Record<LogLevel, number>> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

/**
 * Levelled logging. Messages below the environment's `minLogLevel` are dropped.
 * Never pass personal data (names, phone numbers, addresses) to the logger.
 */
@Injectable({ providedIn: 'root' })
export class LoggerService {
  private readonly minWeight = LEVEL_WEIGHT[inject(ENVIRONMENT).minLogLevel];

  debug(message: string, ...context: unknown[]): void {
    this.write('debug', message, context);
  }

  info(message: string, ...context: unknown[]): void {
    this.write('info', message, context);
  }

  warn(message: string, ...context: unknown[]): void {
    this.write('warn', message, context);
  }

  error(message: string, ...context: unknown[]): void {
    this.write('error', message, context);
  }

  private write(level: LogLevel, message: string, context: unknown[]): void {
    if (LEVEL_WEIGHT[level] < this.minWeight) {
      return;
    }
    console[level](`[${level.toUpperCase()}] ${message}`, ...context);
  }
}
