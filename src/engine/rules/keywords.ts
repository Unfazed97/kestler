import type { RuleMatch } from '../types';
import { fold, foldWithMap, isWordChar } from '../normalize';

/**
 * Mots-clés personnalisés (noms, clients, projets…).
 * Insensible à la casse et aux accents, en mot entier uniquement :
 * le mot-clé "Rene" trouve "RENÉ" mais pas "Renée" ni "Irene".
 */
export function findKeywords(text: string, keywords: readonly string[]): RuleMatch[] {
  const needles = [...new Set(keywords.map((k) => fold(k).trim()).filter((k) => k !== ''))];
  if (needles.length === 0) return [];

  const { folded, starts, ends } = foldWithMap(text);
  const matches: RuleMatch[] = [];

  for (const needle of needles) {
    let from = 0;
    let at: number;
    while ((at = folded.indexOf(needle, from)) !== -1) {
      const last = at + needle.length - 1;
      from = at + 1;
      if (isWordChar(folded[at - 1]) || isWordChar(folded[last + 1])) continue;
      const start = starts[at]!;
      const end = ends[last]!;
      matches.push({ type: 'NOM', value: text.slice(start, end), start, end });
    }
  }
  return matches;
}
