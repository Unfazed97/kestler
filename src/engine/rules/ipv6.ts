import type { RuleMatch } from '../types';

// Candidat : des groupes hexadécimaux séparés par ":" (au moins 2 ":").
// La validation précise est faite ensuite par isValidIpv6, plus lisible qu'une regex géante.
const IPV6_CANDIDATE = /(?<![\w:])(?:[0-9a-f]{0,4}:){2,7}[0-9a-f]{0,4}(?![\w:])/gi;
const GROUP = /^[0-9a-f]{1,4}$/i;

/**
 * Règles IPv6 (forme texte, sans IPv4 embarquée) :
 * - 8 groupes de 1 à 4 caractères hexadécimaux, séparés par ":"
 * - ou moins de 8 groupes, avec exactement un "::" qui remplace les groupes nuls.
 * On exige au moins 2 groupes écrits pour ignorer "::" ou "::1" seuls.
 */
export function isValidIpv6(value: string): boolean {
  const halves = value.split('::');
  if (halves.length > 2) return false;
  const split = (part: string) => (part === '' ? [] : part.split(':'));
  const groups = halves.flatMap(split);
  if (groups.length < 2 || !groups.every((g) => GROUP.test(g))) return false;
  const compressed = halves.length === 2;
  return compressed ? groups.length <= 7 : groups.length === 8;
}

export function findIpv6s(text: string): RuleMatch[] {
  const matches: RuleMatch[] = [];
  for (const m of text.matchAll(IPV6_CANDIDATE)) {
    let value = m[0];
    // Un ":" final isolé est de la ponctuation : "adresse fe80::1:" → "fe80::1".
    if (value.endsWith(':') && !value.endsWith('::')) value = value.slice(0, -1);
    if (!isValidIpv6(value)) continue;
    matches.push({ type: 'IP', value, start: m.index, end: m.index + value.length });
  }
  return matches;
}
