import { describe, expect, it } from 'vitest';
import { fold, foldWithMap } from './normalize';

describe('fold', () => {
  it('retire accents et majuscules', () => {
    expect(fold('Éloïse ÇA Noël')).toBe('eloise ca noel');
  });

  it('réduit les espaces multiples', () => {
    expect(fold('Jean   \n Dupont')).toBe('jean dupont');
  });
});

describe('foldWithMap', () => {
  it('garde les positions du texte original, même avec des accents décomposés', () => {
    const text = 'Réné et 😀 Zoé';
    const { folded, starts, ends } = foldWithMap(text);
    expect(folded).toBe('rene et 😀 zoe');
    const at = folded.indexOf('zoe');
    expect(text.slice(starts[at], ends[at + 2])).toBe('Zoé');
    expect(text.slice(starts[0], ends[3])).toBe('Réné');
  });
});
