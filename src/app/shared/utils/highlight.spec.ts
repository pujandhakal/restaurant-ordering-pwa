import { highlightSegments, trackBySegment } from './highlight';

describe('highlightSegments', () => {
  it('should return the whole text unmarked for an empty term', () => {
    expect(highlightSegments('Margherita', '  ')).toEqual([{ text: 'Margherita', match: false }]);
    expect(highlightSegments('', 'x')).toEqual([{ text: '', match: false }]);
  });

  it('should mark every occurrence of every word, ignoring case', () => {
    expect(highlightSegments('Tomato and tomato basil', 'TOMATO basil')).toEqual([
      { text: 'Tomato', match: true },
      { text: ' and ', match: false },
      { text: 'tomato', match: true },
      { text: ' ', match: false },
      { text: 'basil', match: true },
    ]);
  });

  it('should match across accents in both directions', () => {
    expect(highlightSegments('Crème brûlée', 'creme')).toEqual([
      { text: 'Crème', match: true },
      { text: ' brûlée', match: false },
    ]);
    expect(highlightSegments('Creme', 'crème')[0]).toEqual({ text: 'Creme', match: true });
    expect(trackBySegment(3)).toBe(3);
  });
});
