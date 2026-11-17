import { describe, expect, it } from 'vitest';
import { findPhones } from './phone';

const values = (text: string) => findPhones(text).map((m) => m.value);

describe('findPhones', () => {
  it.each([
    '06 12 34 56 78',
    '0612345678',
    '+33 6 12 34 56 78',
    '+33612345678',
    '06.12.34.56.78',
    '06-12-34-56-78',
    '01 23 45 67 89',
    '0033 6 12 34 56 78',
    '+33 (0)6 12 34 56 78',
  ])('détecte %s', (phone) => {
    expect(values(`Tél : ${phone}, merci.`)).toEqual([phone]);
  });

  it('renvoie les bonnes positions', () => {
    expect(findPhones('Appelez 0612345678')).toEqual([
      { type: 'TEL', value: '0612345678', start: 8, end: 18 },
    ]);
  });

  it('refuse les séparateurs incohérents', () => {
    expect(values('06 12.34-56 78')).toEqual([]);
  });

  it('ignore les dates, montants et autres nombres', () => {
    expect(values('le 01.02.2023')).toEqual([]);
    expect(values('le 01/02/2023 à 10:30')).toEqual([]);
    expect(values('Montant : 1 234 567,89 €')).toEqual([]);
    expect(values('SIRET 732 829 320 00074')).toEqual([]);
    expect(values('n° 00612345678')).toEqual([]); // 11 chiffres
    expect(values('061234567')).toEqual([]); // 9 chiffres
    expect(values('ref A0612345678')).toEqual([]); // collé à une lettre
    expect(values('06 12 34 56 78 90')).toEqual([]); // nombre plus long
    expect(values('00 12 34 56 78')).toEqual([]); // 00 n'est pas un préfixe valide
  });

  it('limite assumée : un n° de commande de 10 chiffres commençant par 0X est vu comme un téléphone', () => {
    expect(values('Commande 0612345678')).toEqual(['0612345678']);
  });
});
