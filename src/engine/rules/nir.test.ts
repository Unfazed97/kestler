import { describe, expect, it } from 'vitest';
import { findNirs, isValidNir } from './nir';

const values = (text: string) => findNirs(text).map((m) => m.value);

describe('isValidNir', () => {
  it('accepte une clé correcte', () => {
    expect(isValidNir('185057800608491')).toBe(true);
    expect(isValidNir('2 90 02 75 123 456 21')).toBe(true);
  });

  it('gère la Corse (2A → 19, 2B → 18)', () => {
    expect(isValidNir('185052A00401270')).toBe(true);
    expect(isValidNir('269022B12345667')).toBe(true);
    expect(isValidNir('1 85 05 2a 004 012 70')).toBe(true);
  });

  it('refuse une clé fausse', () => {
    expect(isValidNir('185057800608490')).toBe(false);
    expect(isValidNir('185052A00401271')).toBe(false);
  });
});

describe('findNirs', () => {
  it('détecte avec et sans espaces', () => {
    expect(values('NIR : 1 85 05 78 006 084 91.')).toEqual(['1 85 05 78 006 084 91']);
    expect(values('Sécu 185057800608491')).toEqual(['185057800608491']);
    expect(values('n° 2 69 02 2B 123 456 67')).toEqual(['2 69 02 2B 123 456 67']);
  });

  it('renvoie les bonnes positions', () => {
    expect(findNirs('NIR 178012041234568')).toEqual([
      { type: 'NIR', value: '178012041234568', start: 4, end: 19 },
    ]);
  });

  it('ignore les nombres de 15 chiffres à clé invalide et les nombres plus longs', () => {
    expect(values('Commande 185057800608490')).toEqual([]);
    expect(values('1850578006084910')).toEqual([]); // 16 chiffres
    expect(values('Montant 123 456 789,00 €')).toEqual([]);
  });
});
