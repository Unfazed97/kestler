/** Retire accents et majuscules : "Éloïse" → "eloise". */
export function fold(text: string): string {
  return foldWithMap(text).folded;
}

export interface FoldedText {
  /** Texte en minuscules, sans accents, espaces multiples réduits à un seul. */
  folded: string;
  /** Pour chaque caractère de `folded` : position de début du caractère d'origine. */
  starts: number[];
  /** Pour chaque caractère de `folded` : position de fin (exclue) du caractère d'origine. */
  ends: number[];
}

const COMBINING_MARKS = /\p{M}/gu;
const WHITESPACE = /\s/u;

/**
 * Comme `fold`, mais garde la correspondance avec le texte d'origine :
 * on cherche dans `folded`, puis on retrouve les vraies positions avec `starts`/`ends`.
 */
export function foldWithMap(text: string): FoldedText {
  let folded = '';
  const starts: number[] = [];
  const ends: number[] = [];
  let index = 0;
  for (const char of text) {
    const start = index;
    index += char.length; // un emoji compte pour 2 unités UTF-16
    let out = WHITESPACE.test(char)
      ? ' '
      : char.normalize('NFD').replace(COMBINING_MARKS, '').toLowerCase();
    if (out === ' ' && folded.endsWith(' ')) out = ''; // espace en trop
    if (out === '' && ends.length > 0) {
      // Rien à écrire (espace en trop, accent isolé "◌́") : ce caractère
      // appartient au précédent, dont on prolonge la fin.
      ends[ends.length - 1] = index;
      continue;
    }
    // Une entrée par unité UTF-16, pour rester aligné avec les index de `folded`.
    folded += out;
    for (let k = 0; k < out.length; k++) {
      starts.push(start);
      ends.push(index);
    }
  }
  return { folded, starts, ends };
}

/** Lettre ou chiffre, dans n'importe quel alphabet. Sert aux limites de mot. */
export function isWordChar(char: string | undefined): boolean {
  return char !== undefined && /[\p{L}\p{N}]/u.test(char);
}
