/** A run of text, flagged when it matches a search word. */
export interface TextSegment {
  readonly text: string;
  readonly match: boolean;
}

/** Lower-cases and strips accents from one character (may return '' for combining marks). */
function fold(char: string): string {
  return char
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

/**
 * Splits `text` into segments, marking every occurrence of any word in `term`. Matching ignores
 * case and accents, consistently with menu search ("creme" highlights "Crème"). Rendering the
 * segments with interpolation keeps this XSS-safe (no innerHTML).
 */
export function highlightSegments(text: string, term: string): TextSegment[] {
  const words = term
    .split(/\s+/)
    .map((word) => [...word].map(fold).join(''))
    .filter((word) => word.length > 0);
  if (words.length === 0 || text.length === 0) {
    return [{ text, match: false }];
  }

  // Folded text plus, for each folded character, the index of the original character it came from.
  let folded = '';
  const origin: number[] = [];
  [...text].forEach((char, index) => {
    for (const f of fold(char)) {
      folded += f;
      origin.push(index);
    }
  });
  const chars = [...text];
  const marked = new Array<boolean>(chars.length).fill(false);
  for (const word of words) {
    for (let at = folded.indexOf(word); at !== -1; at = folded.indexOf(word, at + 1)) {
      for (let i = at; i < at + word.length; i++) {
        marked[origin[i]] = true;
      }
    }
  }

  const segments: TextSegment[] = [];
  chars.forEach((char, index) => {
    const last = segments[segments.length - 1];
    if (last && last.match === marked[index]) {
      segments[segments.length - 1] = { text: last.text + char, match: last.match };
    } else {
      segments.push({ text: char, match: marked[index] });
    }
  });
  return segments;
}

export function trackBySegment(index: number): number {
  return index;
}
