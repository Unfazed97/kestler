import { describe, expect, it } from 'vitest';
import { deanonymize } from './deanonymizer';
import { Vault } from './vault';

function makeVault() {
  const vault = new Vault();
  vault.tokenFor('NOM', 'Dupont'); // [NOM_1]
  vault.tokenFor('EMAIL', 'a@b.fr'); // [EMAIL_1]
  for (let i = 2; i <= 12; i++) vault.tokenFor('NOM', `Nom${i}`); // [NOM_2]…[NOM_12]
  return vault;
}

describe('deanonymize', () => {
  const vault = makeVault();

  it('remplace les jetons exacts', () => {
    expect(deanonymize('Bonjour [NOM_1], écrivez à [EMAIL_1].', vault)).toBe('Bonjour Dupont, écrivez à a@b.fr.');
  });

  it.each(['NOM_1', '[Nom_1]', 'nom_1', '[ NOM_1 ]', '[NOM-1]', 'NOM1', '[NOM_1', 'NOM_1]', '**[NOM_1]**'])(
    'tolère la variante %s',
    (variant) => {
      expect(deanonymize(`M. ${variant} est absent`, vault)).toMatch(/^M\. (\*\*)?Dupont(\*\*)? est absent$/);
    },
  );

  it('ne confond pas NOM_1 et NOM_12', () => {
    expect(deanonymize('[NOM_12] et [NOM_1]', vault)).toBe('Nom12 et Dupont');
  });

  it('laisse intacts les jetons inconnus et les faux jetons', () => {
    expect(deanonymize('[NOM_99] et [IP_1]', vault)).toBe('[NOM_99] et [IP_1]');
    expect(deanonymize('PRENOM_1 et NOM_1abc', vault)).toBe('PRENOM_1 et NOM_1abc');
  });
});
