import { formatDays } from './format-days';

const NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

describe('formatDays', () => {
  it('should describe the whole week as every day', () => {
    expect(formatDays([1, 2, 3, 4, 5, 6, 0], NAMES)).toBe('Every day');
  });

  it('should collapse runs of three or more days into a range', () => {
    expect(formatDays([1, 2, 3, 4, 5], NAMES)).toBe('Mon – Fri');
    expect(formatDays([5, 6, 0], NAMES)).toBe('Fri – Sun');
  });

  it('should list short runs and gaps individually', () => {
    expect(formatDays([6, 0], NAMES)).toBe('Sat, Sun');
    expect(formatDays([1, 3, 4, 5], NAMES)).toBe('Mon, Wed – Fri');
    expect(formatDays([], NAMES)).toBe('');
  });
});
