import type { Vault } from './vault';

/**
 * Repère un jeton même légèrement reformulé par l'IA :
 *   [NOM_1]  NOM_1  [Nom_1]  nom_1  [ NOM_1 ]  [NOM-1]  NOM1
 * - (?:\[\s*)? / (?:\s*\])? : crochets optionnels ; les espaces ne sont tolérés
 *   qu'à l'intérieur des crochets, jamais autour d'un jeton nu
 * - (?<![\p{L}\p{N}]) : le type n'est pas collé à une lettre ("PRENOM_1" ne compte pas)
 * - (?![\p{L}\p{N}]) après le numéro : "NOM_12" n'est jamais lu comme "NOM_1",
 *   et "NOM_1abc" ne compte pas
 */
const TOKEN_LIKE =
  /(?:\[\s*)?(?<![\p{L}\p{N}])(EMAIL|TEL|IBAN|NIR|IP|NOM)[_-]?(\d+)(?![\p{L}\p{N}])(?:\s*\])?/giu;

/**
 * Remplace les jetons par les vraies valeurs. Un jeton inconnu du vault
 * (ex. "IP_9" inventé par l'IA, ou "NOM1" dans un texte normal) est laissé tel quel.
 */
export function deanonymize(text: string, vault: Vault): string {
  return text.replace(TOKEN_LIKE, (match, type: string, n: string) => {
    const value = vault.valueOf(`[${type.toUpperCase()}_${Number(n)}]`);
    return value ?? match;
  });
}
