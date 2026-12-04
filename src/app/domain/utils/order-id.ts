/** Alphabet without look-alike characters (0/O, 1/I/L, U). 30 symbols. */
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTVWXYZ';
/** Largest multiple of the alphabet size that fits in a byte; higher bytes are rejected to avoid modulo bias. */
const UNBIASED_LIMIT = 256 - (256 % ALPHABET.length);

/** Fills a byte array with random values (e.g. `crypto.getRandomValues`). Injected for testability. */
export type RandomSource = (bytes: Uint8Array) => Uint8Array;

/** Creates a short, human-friendly order reference such as `ORD-7K3F9Q`, with uniformly random characters. */
export function generateOrderId(random: RandomSource, length = 6): string {
  let suffix = '';
  while (suffix.length < length) {
    for (const byte of random(new Uint8Array(length))) {
      if (byte < UNBIASED_LIMIT && suffix.length < length) {
        suffix += ALPHABET[byte % ALPHABET.length];
      }
    }
  }
  return `ORD-${suffix}`;
}

const ORDER_ID = new RegExp(`^ORD-[${ALPHABET}]{6}$`);

/** Whether `value` looks like an order reference we issue (for validating links before lookup). */
export function isOrderId(value: unknown): value is string {
  return typeof value === 'string' && ORDER_ID.test(value);
}
