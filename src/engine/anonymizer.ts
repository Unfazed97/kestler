import type { Detection, EntityType, RuleMatch } from './types';
import { Vault } from './vault';
import { findEmails } from './rules/email';
import { findPhones } from './rules/phone';
import { findIbans } from './rules/iban';
import { findNirs } from './rules/nir';
import { findIpv4s } from './rules/ipv4';
import { findIpv6s } from './rules/ipv6';
import { findKeywords } from './rules/keywords';

export interface DetectOptions {
  /** Mots-clés personnalisés de l'utilisateur (remplacés par [NOM_n]). */
  keywords?: readonly string[];
  /** Types à rechercher. Par défaut : tous. */
  enabledTypes?: readonly EntityType[];
}

export interface AnonymizeOptions extends DetectOptions {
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

/** Les règles automatiques (les mots-clés, qui ont besoin d'une liste, sont à part). */
const RULES: ReadonlyArray<{ type: EntityType; find: (text: string) => RuleMatch[] }> = [
  { type: 'EMAIL', find: findEmails },
  { type: 'TEL', find: findPhones },
  { type: 'IBAN', find: findIbans },
  { type: 'NIR', find: findNirs },
  { type: 'IP', find: findIpv4s },
  { type: 'IP', find: findIpv6s },
];

export const ALL_TYPES: readonly EntityType[] = ['EMAIL', 'TEL', 'IBAN', 'NIR', 'IP', 'NOM'];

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

/** Étape 1 : trouver les données sensibles (sans rien remplacer). */
export function detect(text: string, options: DetectOptions = {}): RuleMatch[] {
  const enabled = new Set(options.enabledTypes ?? ALL_TYPES);
  const candidates: RuleMatch[] = [];
  for (const rule of RULES) {
    if (enabled.has(rule.type)) candidates.push(...rule.find(text));
  }
  if (enabled.has('NOM')) candidates.push(...findKeywords(text, options.keywords ?? []));
  return resolveOverlaps(candidates);
}

/**
 * Étape 2 : remplacer les correspondances choisies par leurs jetons.
 * `matches` doit venir de `detect` (triées, sans chevauchement) ; on peut en
 * retirer certaines, par exemple celles que l'utilisateur a décochées.
 */
export function applyTokens(
  text: string,
  matches: readonly RuleMatch[],
  vault: Vault,
): { text: string; detections: Detection[] } {
  const detections: Detection[] = matches.map((m) => ({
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

  return { text: output, detections };
}

/** Détecter puis tout remplacer, en un appel. */
export function anonymize(text: string, options: AnonymizeOptions = {}): AnonymizeResult {
  const vault = options.vault ?? new Vault();
  const result = applyTokens(text, detect(text, options), vault);
  return { ...result, vault };
}
