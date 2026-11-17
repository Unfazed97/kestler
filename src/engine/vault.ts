import type { EntityType } from './types';
import { fold } from './normalize';

/**
 * Forme "canonique" d'une valeur : deux écritures de la même donnée
 * ("06 12 34 56 78" et "+33612345678") reçoivent ainsi le même jeton.
 */
export function canonicalize(type: EntityType, value: string): string {
  switch (type) {
    case 'EMAIL':
    case 'IP':
      return value.toLowerCase();
    case 'TEL': {
      const digits = value.replace(/\D/g, ''); // "+33 (0)6…" → "3306…"
      return digits.replace(/^(?:0033|33)0?/, '0');
    }
    case 'IBAN':
    case 'NIR':
      return value.replace(/\s/g, '').toUpperCase();
    case 'NOM':
      return fold(value).trim();
  }
}

/**
 * Table jeton ↔ valeur, en mémoire uniquement (jamais écrite sur disque ni envoyée).
 * Une instance par conversation : les jetons restent stables d'un message à l'autre.
 */
export class Vault {
  private tokenByKey = new Map<string, string>();
  private valueByToken = new Map<string, string>();
  private counters = new Map<EntityType, number>();

  /** Renvoie le jeton de cette valeur, en le créant au premier passage. */
  tokenFor(type: EntityType, value: string): string {
    const key = `${type}:${canonicalize(type, value)}`;
    const existing = this.tokenByKey.get(key);
    if (existing) return existing;

    const n = (this.counters.get(type) ?? 0) + 1;
    this.counters.set(type, n);
    const token = `[${type}_${n}]`;
    this.tokenByKey.set(key, token);
    // On garde la valeur telle qu'elle a été écrite la première fois.
    this.valueByToken.set(token, value);
    return token;
  }

  /** Valeur d'origine d'un jeton, ex. valueOf("[TEL_1]"). */
  valueOf(token: string): string | undefined {
    return this.valueByToken.get(token);
  }

  get size(): number {
    return this.valueByToken.size;
  }

  clear(): void {
    this.tokenByKey.clear();
    this.valueByToken.clear();
    this.counters.clear();
  }
}
