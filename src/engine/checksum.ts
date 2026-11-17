/**
 * Reste de la division par 97 d'un nombre écrit en chiffres, de longueur quelconque.
 * On avance chiffre par chiffre (« division à la main ») pour ne jamais dépasser
 * la précision des nombres JavaScript.
 */
export function mod97(digits: string): number {
  let rest = 0;
  for (const d of digits) {
    rest = (rest * 10 + Number(d)) % 97;
  }
  return rest;
}
