import { describe, expect, it } from 'vitest';
import { Vault, canonicalize } from './vault';

describe('canonicalize', () => {
  it('ramène les écritures d’un même téléphone à une seule forme', () => {
    const forms = ['06 12 34 56 78', '0612345678', '+33 6 12 34 56 78', '0033612345678', '+33 (0)6 12 34 56 78'];
    expect(new Set(forms.map((f) => canonicalize('TEL', f)))).toEqual(new Set(['0612345678']));
  });

  it('normalise emails, IBAN et noms', () => {
    expect(canonicalize('EMAIL', 'Jean@Ex.FR')).toBe('jean@ex.fr');
    expect(canonicalize('IBAN', 'fr76 3000 6000')).toBe('FR7630006000');
    expect(canonicalize('NOM', 'Hélène')).toBe('helene');
  });
});

describe('Vault', () => {
  it('donne le même jeton à la même valeur, et numérote par type', () => {
    const vault = new Vault();
    expect(vault.tokenFor('NOM', 'Dupont')).toBe('[NOM_1]');
    expect(vault.tokenFor('NOM', 'Martin')).toBe('[NOM_2]');
    expect(vault.tokenFor('EMAIL', 'a@b.fr')).toBe('[EMAIL_1]');
    expect(vault.tokenFor('NOM', 'DUPONT')).toBe('[NOM_1]');
    expect(vault.tokenFor('TEL', '06 12 34 56 78')).toBe('[TEL_1]');
    expect(vault.tokenFor('TEL', '+33612345678')).toBe('[TEL_1]');
  });

  it('garde la première écriture rencontrée', () => {
    const vault = new Vault();
    vault.tokenFor('TEL', '06 12 34 56 78');
    vault.tokenFor('TEL', '0612345678');
    expect(vault.valueOf('[TEL_1]')).toBe('06 12 34 56 78');
    expect(vault.valueOf('[TEL_2]')).toBeUndefined();
  });

  it('clear() repart de zéro', () => {
    const vault = new Vault();
    vault.tokenFor('IP', '1.2.3.4');
    vault.clear();
    expect(vault.size).toBe(0);
    expect(vault.tokenFor('IP', '5.6.7.8')).toBe('[IP_1]');
  });
});

describe('Vault.toJSON / fromJSON', () => {
  it('fait un aller-retour complet et reprend la numérotation', () => {
    const vault = new Vault();
    vault.tokenFor('NOM', 'Dupont');
    vault.tokenFor('NOM', 'Martin');
    vault.tokenFor('TEL', '06 12 34 56 78');

    const copy = Vault.fromJSON(JSON.parse(JSON.stringify(vault.toJSON())));
    expect(copy.valueOf('[NOM_2]')).toBe('Martin');
    expect(copy.tokenFor('TEL', '+33612345678')).toBe('[TEL_1]');
    expect(copy.tokenFor('NOM', 'DUPONT')).toBe('[NOM_1]');
    expect(copy.tokenFor('NOM', 'Durand')).toBe('[NOM_3]');
  });
});
