import type { RuleMatch } from '../types';
import { mod97 } from '../checksum';

// Candidat : 2 lettres (pays) + 2 chiffres (clé) + des blocs de 4 caractères,
// avec ou sans espace, et un dernier bloc éventuellement plus court.
const IBAN_CANDIDATE =
  /(?<![a-z0-9])[a-z]{2}\d{2}(?: ?[a-z0-9]{4}){2,7}(?: ?[a-z0-9]{1,4})?(?![a-z0-9])/gi;

const MIN_LENGTH = 15; // Norvège
const MAX_LENGTH = 34;

/** Validation officielle : pays+clé passés à la fin, lettres → nombres (A=10…Z=35), reste 97 = 1. */
export function isValidIban(raw: string): boolean {
  const iban = raw.replace(/ /g, '').toUpperCase();
  if (iban.length < MIN_LENGTH || iban.length > MAX_LENGTH) return false;
  const rearranged = iban.slice(4) + iban.slice(0, 4);
  const digits = rearranged.replace(/[A-Z]/g, (letter) => String(letter.charCodeAt(0) - 55));
  return mod97(digits) === 1;
}

export function findIbans(text: string): RuleMatch[] {
  const matches: RuleMatch[] = [];
  for (const m of text.matchAll(IBAN_CANDIDATE)) {
    // Le candidat a pu avaler un mot qui suit ("… 189 MERCI").
    // On retire des blocs par la fin jusqu'à obtenir un IBAN valide.
    let value = m[0];
    while (value.replace(/ /g, '').length >= MIN_LENGTH) {
      if (isValidIban(value)) {
        matches.push({ type: 'IBAN', value, start: m.index, end: m.index + value.length });
        break;
      }
      const lastSpace = value.lastIndexOf(' ');
      if (lastSpace === -1) break;
      value = value.slice(0, lastSpace);
    }
  }
  return matches;
}
