import { describe, expect, it } from 'vitest';
import { findEmails } from './email';

const values = (text: string) => findEmails(text).map((m) => m.value);

describe('findEmails', () => {
  it('trouve des emails classiques', () => {
    expect(values('Écrire à jean.dupont@exemple.fr svp')).toEqual(['jean.dupont@exemple.fr']);
    expect(values('marie+rh@sous.domaine.co.uk')).toEqual(['marie+rh@sous.domaine.co.uk']);
    expect(values('A.B_C-d@Mail-Pro.COM')).toEqual(['A.B_C-d@Mail-Pro.COM']);
  });

  it('renvoie les bonnes positions', () => {
    const [m] = findEmails('mail : a@b.fr');
    expect(m).toEqual({ type: 'EMAIL', value: 'a@b.fr', start: 7, end: 13 });
  });

  it("n'avale pas la ponctuation autour", () => {
    expect(values('Contact : rh@societe.fr.')).toEqual(['rh@societe.fr']);
    expect(values('(rh@societe.fr), ou <paie@societe.fr>')).toEqual(['rh@societe.fr', 'paie@societe.fr']);
  });

  it('ignore ce qui ressemble à un email sans en être un', () => {
    expect(values('@jean sur Twitter')).toEqual([]);
    expect(values('jean@localhost')).toEqual([]);
    expect(values('version 1.2@3.4')).toEqual([]);
    expect(values('rendez-vous @ 14h')).toEqual([]);
  });
});
