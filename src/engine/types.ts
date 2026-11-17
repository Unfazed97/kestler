/** Catégories de données sensibles. La valeur sert aussi de préfixe au jeton ([EMAIL_1], [TEL_1]…). */
export type EntityType = 'EMAIL' | 'TEL' | 'IBAN' | 'NIR' | 'IP' | 'NOM';

/** Ce qu'une règle trouve dans le texte. `end` est exclusif, comme pour `String.slice`. */
export interface RuleMatch {
  type: EntityType;
  value: string;
  start: number;
  end: number;
}

/** Une détection retenue par l'anonymiseur, avec le jeton qui la remplace. */
export interface Detection extends RuleMatch {
  token: string;
}
