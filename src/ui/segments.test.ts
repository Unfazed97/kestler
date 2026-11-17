import { describe, expect, it } from 'vitest';
import { detect } from '../engine';
import { toSegments } from './segments';

describe('toSegments', () => {
  it('alterne texte normal et détections, sans rien perdre', () => {
    const text = 'Paul : paul@ex.fr !';
    const segments = toSegments(text, detect(text, { keywords: ['Paul'] }));
    expect(segments).toEqual([
      { text: 'Paul', matchIndex: 0 },
      { text: ' : ' },
      { text: 'paul@ex.fr', matchIndex: 1 },
      { text: ' !' },
    ]);
    expect(segments.map((s) => s.text).join('')).toBe(text);
  });
});
