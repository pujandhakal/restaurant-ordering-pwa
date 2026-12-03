import {
  isArrayOf,
  isIsoDateString,
  isNonEmptyString,
  isNonNegativeInteger,
  isNullable,
  isOneOf,
  isPositiveInteger,
  isRecord,
  isTimeOfDay,
} from './type-guards';

describe('type guards', () => {
  it('should recognise plain objects only', () => {
    expect(isRecord({})).toBeTrue();
    expect(isRecord([])).toBeFalse();
    expect(isRecord(null)).toBeFalse();
    expect(isRecord('x')).toBeFalse();
  });

  it('should reject blank strings as non-empty', () => {
    expect(isNonEmptyString('a')).toBeTrue();
    expect(isNonEmptyString('   ')).toBeFalse();
    expect(isNonEmptyString(1)).toBeFalse();
  });

  it('should accept only safe, non-negative integers', () => {
    expect(isNonNegativeInteger(0)).toBeTrue();
    expect(isNonNegativeInteger(-1)).toBeFalse();
    expect(isNonNegativeInteger(1.5)).toBeFalse();
    expect(isNonNegativeInteger(Number.MAX_SAFE_INTEGER + 1)).toBeFalse();
    expect(isNonNegativeInteger('1')).toBeFalse();
    expect(isPositiveInteger(0)).toBeFalse();
    expect(isPositiveInteger(3)).toBeTrue();
  });

  it('should validate every array entry', () => {
    expect(isArrayOf([1, 2], isPositiveInteger)).toBeTrue();
    expect(isArrayOf([1, -2], isPositiveInteger)).toBeFalse();
    expect(isArrayOf('nope', isPositiveInteger)).toBeFalse();
  });

  it('should build enum-like and nullable guards', () => {
    const isColour = isOneOf(['red', 'green'] as const);

    expect(isColour('red')).toBeTrue();
    expect(isColour('blue')).toBeFalse();
    expect(isNullable(isColour)(null)).toBeTrue();
    expect(isNullable(isColour)(undefined)).toBeFalse();
  });

  it('should validate times of day and ISO dates', () => {
    expect(isTimeOfDay('09:30')).toBeTrue();
    expect(isTimeOfDay('24:00')).toBeFalse();
    expect(isTimeOfDay('9:30')).toBeFalse();
    expect(isIsoDateString('2026-12-03T10:00:00.000Z')).toBeTrue();
    expect(isIsoDateString('not a date')).toBeFalse();
    expect(isIsoDateString(5)).toBeFalse();
  });
});
