import { describe, expect, it } from 'vitest';
import { findKeywords } from './keywords';

const values = (text: string, keywords: string[]) => findKeywords(text, keywords).map((m) => m.value);

describe('findKeywords', () => {
  it('ignore la casse et les accents, dans les deux sens', () => {
    expect(values('Bonjour RENÉ, puis rene.', ['René'])).toEqual(['RENÉ', 'rene']);
    expect(values('Mme Hélène Durand', ['helene durand'])).toEqual(['Hélène Durand']);
  });

  it('cherche en mot entier uniquement', () => {
    expect(values('Irene, Renée et René', ['Rene'])).toEqual(['René']);
    expect(values('Martinez et Martin', ['Martin'])).toEqual(['Martin']);
    expect(values("l'entreprise Acme-Corp", ['Acme'])).toEqual(['Acme']);
  });

  it('tolère des espaces différents dans les mots-clés multi-mots', () => {
    expect(values('Jean   Dupont', ['Jean Dupont'])).toEqual(['Jean   Dupont']);
  });

  it('renvoie les bonnes positions dans le texte original', () => {
    expect(findKeywords('À Zoé', ['zoe'])).toEqual([{ type: 'NOM', value: 'Zoé', start: 2, end: 5 }]);
  });

  it('ignore les mots-clés vides et les doublons', () => {
    expect(values('Paul', ['', '  ', 'paul', 'PAUL'])).toEqual(['Paul']);
    expect(values('Paul', [])).toEqual([]);
  });
});
