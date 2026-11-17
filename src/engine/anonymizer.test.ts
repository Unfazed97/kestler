import { describe, expect, it } from 'vitest';
import { anonymize, applyTokens, detect, resolveOverlaps } from './anonymizer';
import { Vault } from './vault';
import type { RuleMatch } from './types';

const m = (type: RuleMatch['type'], start: number, end: number): RuleMatch => ({
  type,
  value: 'x'.repeat(end - start),
  start,
  end,
});

describe('resolveOverlaps', () => {
  it('garde la plus longue', () => {
    expect(resolveOverlaps([m('NOM', 5, 11), m('EMAIL', 0, 20)])).toEqual([m('EMAIL', 0, 20)]);
  });

  it('à longueur égale, garde la plus spécifique', () => {
    expect(resolveOverlaps([m('TEL', 0, 10), m('IBAN', 0, 10)])).toEqual([m('IBAN', 0, 10)]);
  });

  it('garde les correspondances qui ne se touchent pas, triées par position', () => {
    expect(resolveOverlaps([m('NOM', 10, 12), m('NOM', 0, 3)])).toEqual([m('NOM', 0, 3), m('NOM', 10, 12)]);
  });
});

describe('anonymize', () => {
  it('remplace par des jetons et renvoie les positions originales', () => {
    const text = 'Jean (jean@ex.fr) au 06 12 34 56 78';
    const result = anonymize(text, { keywords: ['Jean'] });
    expect(result.text).toBe('[NOM_1] ([EMAIL_1]) au [TEL_1]');
    expect(result.detections.map((d) => [d.type, d.token, text.slice(d.start, d.end)])).toEqual([
      ['NOM', '[NOM_1]', 'Jean'],
      ['EMAIL', '[EMAIL_1]', 'jean@ex.fr'],
      ['TEL', '[TEL_1]', '06 12 34 56 78'],
    ]);
  });

  it("un mot-clé dans un email ne casse pas l'email", () => {
    const result = anonymize('Écrire à jean.dupont@ex.fr', { keywords: ['Dupont'] });
    expect(result.text).toBe('Écrire à [EMAIL_1]');
  });

  it('réutilise le vault de la conversation entre deux messages', () => {
    const first = anonymize('Appeler Paul', { keywords: ['Paul'] });
    const second = anonymize('Paul a rappelé', { keywords: ['Paul'], vault: first.vault });
    expect(second.text).toBe('[NOM_1] a rappelé');
  });

  it('ne touche pas un texte sans donnée sensible', () => {
    const text = 'Réunion le 12/03/2024 à 10:30, budget 1 234,56 €, commande n° 4521.';
    expect(anonymize(text)).toMatchObject({ text, detections: [] });
  });
});

describe('detect + applyTokens', () => {
  const text = 'Paul : paul@ex.fr, 06 12 34 56 78';

  it('respecte les types désactivés', () => {
    const types = detect(text, { keywords: ['Paul'], enabledTypes: ['EMAIL', 'NOM'] }).map((d) => d.type);
    expect(types).toEqual(['NOM', 'EMAIL']);
  });

  it("n'applique que les correspondances gardées, sans consommer de jeton pour les autres", () => {
    const vault = new Vault();
    const matches = detect(text, { keywords: ['Paul'] });
    const kept = matches.filter((m) => m.type !== 'NOM'); // l'utilisateur a décoché "Paul"
    expect(applyTokens(text, kept, vault).text).toBe('Paul : [EMAIL_1], [TEL_1]');
    expect(vault.size).toBe(2);
  });
});
