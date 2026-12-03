/* eslint-disable no-console -- the logger's console output is what is under test */
import { TestBed } from '@angular/core/testing';
import { Environment, LogLevel } from '@env/environment.model';

import { ENVIRONMENT } from '../config/environment.token';
import { LoggerService } from './logger.service';

describe('LoggerService', () => {
  function setup(minLogLevel: LogLevel): LoggerService {
    const env: Environment = { production: false, serviceWorkerEnabled: false, minLogLevel };
    TestBed.configureTestingModule({ providers: [{ provide: ENVIRONMENT, useValue: env }] });
    return TestBed.inject(LoggerService);
  }

  beforeEach(() => {
    spyOn(console, 'debug');
    spyOn(console, 'info');
    spyOn(console, 'warn');
    spyOn(console, 'error');
  });

  it('should write messages at or above the minimum level with a level prefix', () => {
    const logger = setup('warn');
    const detail = { code: 1 };

    logger.warn('careful', detail);
    logger.error('broken');

    expect(console.warn).toHaveBeenCalledWith('[WARN] careful', detail);
    expect(console.error).toHaveBeenCalledWith('[ERROR] broken');
  });

  it('should drop messages below the minimum level', () => {
    const logger = setup('warn');

    logger.debug('noise');
    logger.info('chatter');

    expect(console.debug).not.toHaveBeenCalled();
    expect(console.info).not.toHaveBeenCalled();
  });

  it('should write every level when the minimum is debug', () => {
    const logger = setup('debug');

    logger.debug('a');
    logger.info('b');

    expect(console.debug).toHaveBeenCalledWith('[DEBUG] a');
    expect(console.info).toHaveBeenCalledWith('[INFO] b');
  });
});
