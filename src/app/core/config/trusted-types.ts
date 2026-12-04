/** The Angular service worker script, relative to the base href. */
export const SERVICE_WORKER_URL = 'ngsw-worker.js';

/** The parts of the Trusted Types API used here (TypeScript 4.9's DOM types do not include it). */
interface TrustedTypePolicyFactory {
  createPolicy(name: string, rules: { createScriptURL(input: string): string | null }): unknown;
}

/**
 * Whether a script URL may be used where Trusted Types require a `TrustedScriptURL`. Only the
 * app's own service worker is allowed.
 */
export function isAllowedScriptUrl(input: string, baseUri: string): boolean {
  try {
    return new URL(input, baseUri).href === new URL(SERVICE_WORKER_URL, baseUri).href;
  } catch {
    return false;
  }
}

/**
 * The Content-Security-Policy (src/_headers) requires Trusted Types, which Angular's own code
 * supports through its `angular` and `angular#bundler` policies. Angular 15's service worker
 * registration is the exception: it passes a plain string to `navigator.serviceWorker.register`.
 * This `default` policy accepts that one URL and rejects every other untrusted script URL.
 * Call it before bootstrapping; it never throws. Browsers without Trusted Types are unaffected.
 */
export function installTrustedTypesPolicy(
  factory = (globalThis as { trustedTypes?: TrustedTypePolicyFactory }).trustedTypes,
  baseUri = document.baseURI,
): void {
  try {
    factory?.createPolicy('default', {
      createScriptURL: (input) => (isAllowedScriptUrl(input, baseUri) ? input : null),
    });
  } catch (error: unknown) {
    // The CSP does not allow a `default` policy: the app still works, without offline support.
    // The DI-based LoggerService is not available before bootstrap.
    // eslint-disable-next-line no-console
    console.error(error);
  }
}
