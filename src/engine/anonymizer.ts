import type { Detection, EntityType, RuleMatch } from './types';
import { Vault } from './vault';
import { findEmails } from './rules/email';
import { findPhones } from './rules/phone';
import { findIbans } from './rules/iban';
import { findNirs } from './rules/nir';
import { findIpv4s } from './rules/ipv4';
import { findIpv6s } from './rules/ipv6';
import { findKeywords } from './rules/keywords';

export interface AnonymizeOptions {
  /** Mots-clés personnalisés de l'utilisateur (remplacés par [NOM_n]). */
  keywords?: readonly string[];
  /** Vault de la conversation. Un nouveau est créé si absent. */
  vault?: Vault;
}

export interface AnonymizeResult {
  /** Texte à envoyer à l'IA. */
  text: string;
  /** Détections triées par position dans le texte ORIGINAL (pour surligner). */
  detections: Detection[];
  vault: Vault;
}

/** En cas d'égalité de longueur, la règle la plus spécifique gagne. */
const PRIORITY: Record<EntityType, number> = {
  IBAN: 6,
  NIR: 5,
  TEL: 4,
  IP: 3,
  EMAIL: 2,
  NOM: 1,
};

/**
 * Quand plusieurs correspondances se chevauchent, on garde la plus longue
 * (puis la plus spécifique). Algorithme : on examine les correspondances de la
 * plus longue à la plus courte et on garde chacune si aucun de ses caractères
 * n'est déjà pris par une correspondance gardée.
 */
export function resolveOverlaps(matches: RuleMatch[]): RuleMatch[] {
  const byPreference = [...matches].sort(
    (a, b) =>
      b.end - b.start - (a.end - a.start) ||
      PRIORITY[b.type] - PRIORITY[a.type] ||
      a.start - b.start,
  );
  // taken[i] = 1 si le caractère i appartient déjà à une correspondance gardée.
  // (Comparer chaque correspondance à toutes les autres serait quadratique.)
  const taken = new Uint8Array(matches.reduce((max, m) => Math.max(max, m.end), 0));
  const kept: RuleMatch[] = [];
  for (const m of byPreference) {
    if (taken.subarray(m.start, m.end).includes(1)) continue;
    taken.fill(1, m.start, m.end);
    kept.push(m);
  }
  return kept.sort((a, b) => a.start - b.start);
}

export function anonymize(text: string, options: AnonymizeOptions = {}): AnonymizeResult {
  const vault = options.vault ?? new Vault();

  const candidates = [
    ...findEmails(text),
    ...findPhones(text),
    ...findIbans(text),
    ...findNirs(text),
    ...findIpv4s(text),
    ...findIpv6s(text),
    ...findKeywords(text, options.keywords ?? []),
  ];

  const detections: Detection[] = resolveOverlaps(candidates).map((m) => ({
    ...m,
    token: vault.tokenFor(m.type, m.value),
  }));

  // Reconstruction : morceaux de texte intacts + jetons.
  let output = '';
  let cursor = 0;
  for (const d of detections) {
    output += text.slice(cursor, d.start) + d.token;
    cursor = d.end;
  }
  output += text.slice(cursor);

  return { text: output, detections, vault };
}
