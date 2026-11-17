import type { RuleMatch } from '../types';

// partie-locale@domaine.tld — volontairement simple et lisible.
// Le domaine est une suite de labels séparés par des points ; on vérifie
// ensuite que le dernier label (le TLD) est fait de lettres.
const EMAIL = /(?<![\w.+-])[\w.%+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+(?![\w-])/gi;
const TLD = /\.[a-z]{2,}$/i;

export function findEmails(text: string): RuleMatch[] {
  const matches: RuleMatch[] = [];
  for (const m of text.matchAll(EMAIL)) {
    const value = m[0];
    if (!TLD.test(value)) continue;
    matches.push({ type: 'EMAIL', value, start: m.index, end: m.index + value.length });
  }
  return matches;
}
