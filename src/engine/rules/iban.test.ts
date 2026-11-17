import { describe, expect, it } from 'vitest';
import { findIbans, isValidIban } from './iban';

const values = (text: string) => findIbans(text).map((m) => m.value);

describe('isValidIban', () => {
  it('accepte des IBAN valides', () => {
    expect(isValidIban('FR7630006000011234567890189')).toBe(true);
    expect(isValidIban('FR76 3000 6000 0112 3456 7890 189')).toBe(true);
    expect(isValidIban('DE89370400440532013000')).toBe(true);
    expect(isValidIban('GB82WEST12345698765432')).toBe(true);
    expect(isValidIban('fr7630006000011234567890189')).toBe(true);
  });

  it('refuse une clé fausse', () => {
    expect(isValidIban('FR7630006000011234567890188')).toBe(false);
    expect(isValidIban('FR7730006000011234567890189')).toBe(false);
  });
});

describe('findIbans', () => {
  it('détecte avec et sans espaces', () => {
    expect(values('IBAN : FR76 3000 6000 0112 3456 7890 189.')).toEqual(['FR76 3000 6000 0112 3456 7890 189']);
    expect(values('IBAN:FR7630006000011234567890189')).toEqual(['FR7630006000011234567890189']);
    expect(values('Compte DE89 3704 0044 0532 0130 00 ok')).toEqual(['DE89 3704 0044 0532 0130 00']);
  });

  it('renvoie les bonnes positions', () => {
    expect(findIbans('x GB82WEST12345698765432')).toEqual([
      { type: 'IBAN', value: 'GB82WEST12345698765432', start: 2, end: 24 },
    ]);
  });

  it("n'avale pas le mot suivant", () => {
    expect(values('FR76 3000 6000 0112 3456 7890 189 MERCI')).toEqual(['FR76 3000 6000 0112 3456 7890 189']);
  });

  it('ignore les faux IBAN', () => {
    expect(values('FR76 3000 6000 0112 3456 7890 188')).toEqual([]); // mauvaise clé
    expect(values('Commande AB12CDEF34567890XYZ')).toEqual([]);
    expect(values('version FR12 2024')).toEqual([]);
  });
});
