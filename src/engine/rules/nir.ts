import type { RuleMatch } from '../types';
import { mod97 } from '../checksum';

// NIR (n° de sécurité sociale) : 13 caractères + 2 chiffres de clé.
//   sexe (1 chiffre) · année (2) · mois (2) · département (2, ou 2A/2B) · commune (3) · ordre (3) · clé (2)
// Un espace optionnel est toléré entre chaque groupe : "1 85 05 78 006 084 36".
const NIR =
  /(?<![\w])([1-478]) ?(\d{2}) ?(\d{2}) ?(\d{2}|2[AB]) ?(\d{3}) ?(\d{3}) ?(\d{2})(?![\w])/gi;

/**
 * Clé = 97 − (13 premiers chiffres modulo 97).
 * Corse : on remplace 2A par 19 et 2B par 18 pour le calcul.
 */
export function isValidNir(raw: string): boolean {
  const nir = raw.replace(/ /g, '').toUpperCase();
  if (nir.length !== 15) return false;
  const body = nir.slice(0, 13).replace('2A', '19').replace('2B', '18');
  if (!/^\d{13}$/.test(body)) return false;
  const key = Number(nir.slice(13));
  return key === 97 - mod97(body);
}

export function findNirs(text: string): RuleMatch[] {
  const matches: RuleMatch[] = [];
  for (const m of text.matchAll(NIR)) {
    if (!isValidNir(m[0])) continue;
    matches.push({ type: 'NIR', value: m[0], start: m.index, end: m.index + m[0].length });
  }
  return matches;
}
