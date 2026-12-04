import { installTrustedTypesPolicy, isAllowedScriptUrl } from './trusted-types';

describe('Trusted Types policy', () => {
  const BASE = 'https://shop.example/';

  it('should allow only the service worker script', () => {
    expect(isAllowedScriptUrl('ngsw-worker.js', BASE)).toBeTrue();
    expect(isAllowedScriptUrl('/ngsw-worker.js', BASE)).toBeTrue();
    expect(isAllowedScriptUrl('https://shop.example/ngsw-worker.js', BASE)).toBeTrue();

    expect(isAllowedScriptUrl('https://evil.example/ngsw-worker.js', BASE)).toBeFalse();
    expect(isAllowedScriptUrl('main.js', BASE)).toBeFalse();
    expect(isAllowedScriptUrl('ngsw-worker.js?x=1', BASE)).toBeFalse();
    expect(isAllowedScriptUrl('data:text/javascript,alert(1)', BASE)).toBeFalse();
  });

  it('should register a default policy that returns allowed URLs and rejects the rest', () => {
    const factory = jasmine.createSpyObj('trustedTypes', ['createPolicy']);

    installTrustedTypesPolicy(factory, BASE);

    const [name, rules] = factory.createPolicy.calls.mostRecent().args;
    expect(name).toBe('default');
    expect(rules.createScriptURL('ngsw-worker.js')).toBe('ngsw-worker.js');
    expect(rules.createScriptURL('https://evil.example/x.js')).toBeNull();
  });

  it('should not stop the app from starting if the policy is refused', () => {
    const factory = jasmine.createSpyObj('trustedTypes', { createPolicy: undefined });
    factory.createPolicy.and.throwError('Policy "default" disallowed.');
    const consoleError = spyOn(console, 'error');

    expect(() => installTrustedTypesPolicy(factory, BASE)).not.toThrow();
    expect(consoleError).toHaveBeenCalled();
  });

  it('should do nothing in browsers without Trusted Types', () => {
    expect(() => installTrustedTypesPolicy(undefined, BASE)).not.toThrow();
  });
});
