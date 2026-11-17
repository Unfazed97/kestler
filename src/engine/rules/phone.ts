import type { RuleMatch } from '../types';

// Numéro français : un préfixe (0, +33, 0033, éventuellement « +33 (0) »),
// un chiffre de 1 à 9, puis 4 paires de chiffres.
// Le séparateur entre les paires (espace, point, tiret ou rien) est capturé
// une fois puis réutilisé avec \k<sep> : "06 12.34-56 78" n'est pas accepté,
// ce qui évite beaucoup de faux positifs.
const PHONE =
  /(?<![\w+])(?<!\d[ .-])(?:(?:\+|00)33[ .-]?(?:\(0\)[ .-]?)?|0)[1-9](?<sep>[ .-]?)\d{2}(?:\k<sep>\d{2}){3}(?![ .-]?\d)/g;

export function findPhones(text: string): RuleMatch[] {
  return [...text.matchAll(PHONE)].map((m) => ({
    type: 'TEL',
    value: m[0],
    start: m.index,
    end: m.index + m[0].length,
  }));
}
