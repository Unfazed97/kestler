import { describe, expect, it } from 'vitest';
import { anonymize } from './anonymizer';

// Entrées "piégeuses" de 10 000 caractères : une regex mal écrite peut y
// exploser en temps (backtracking). Chacune doit rester sous la barre des 50 ms.
const ADVERSARIAL: Record<string, string> = {
  'chiffres collés': '1'.repeat(10_000),
  'paires de chiffres espacées': '12 '.repeat(3_334),
  'groupes hexa et deux-points': 'a:'.repeat(5_000),
  'points avant un @': 'a.'.repeat(5_000) + '@',
  'domaine sans fin': 'a@' + 'b.'.repeat(5_000),
  'blocs façon IBAN': 'FR76 ' + 'ABCD '.repeat(2_000),
  'points et chiffres': '1.'.repeat(5_000),
};

describe('robustesse', () => {
  it.each(Object.entries(ADVERSARIAL))('reste rapide sur : %s', (_label, text) => {
    const t0 = performance.now();
    anonymize(text, { keywords: ['a', 'b c'] });
    expect(performance.now() - t0).toBeLessThan(50);
  });
});
