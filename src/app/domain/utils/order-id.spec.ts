import { generateOrderId } from './order-id';

describe('generateOrderId', () => {
  it('should produce ORD- followed by unambiguous characters', () => {
    const id = generateOrderId((bytes) => bytes.map((_, i) => i * 7));

    expect(id).toMatch(/^ORD-[2-9A-HJKMNP-TV-Z]{6}$/);
  });

  it('should be deterministic for a given random source', () => {
    const source = (bytes: Uint8Array): Uint8Array => bytes.fill(0);

    expect(generateOrderId(source)).toBe('ORD-222222');
  });

  it('should reject biased bytes (>= 240) and draw again', () => {
    let call = 0;
    const source = (bytes: Uint8Array): Uint8Array => bytes.fill(call++ === 0 ? 255 : 1);

    expect(generateOrderId(source, 4)).toBe('ORD-3333');
    expect(call).toBe(2);
  });
});
