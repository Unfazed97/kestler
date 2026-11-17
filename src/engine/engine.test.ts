import { describe, expect, it } from 'vitest';
import { anonymize } from './anonymizer';
import { deanonymize } from './deanonymizer';

const MAIL_RH = `Objet : Dossier d'embauche de Mme Hélène Durand

Bonjour Karim,

Suite à notre échange du 14/03/2025, voici les éléments pour l'intégration d'Hélène Durand
(contrat n° CDI-2025-0457, version 2.4.1 du modèle) :

- Email perso : helene.durand@gmail.com
- Téléphone : 06 12 34 56 78 (ou +33 1 42 68 53 00 au bureau)
- N° de sécurité sociale : 2 90 02 75 123 456 21
- IBAN pour la paie : FR76 3000 6000 0112 3456 7890 189
- Salaire brut annuel : 42 500,00 € — prime de 1 200 € le 30.06.2025
- Commande matériel n° 458712, poste configuré sur 192.168.10.42 (VPN 2001:db8::8a2e:370:7334)

Merci de mettre à jour le SIRH avant vendredi 10:30. Hélène DURAND commence lundi.

Cordialement,
Sophie Martin — RH, Acme Industries
sophie.martin@acme-industries.fr`;

const KEYWORDS = ['Hélène Durand', 'Karim', 'Sophie Martin', 'Acme Industries'];

describe('mail RH réaliste', () => {
  const result = anonymize(MAIL_RH, { keywords: KEYWORDS });

  it('détecte toutes les données sensibles, et seulement elles', () => {
    expect(result.detections.map((d) => `${d.token} ${d.value}`)).toEqual([
      '[NOM_1] Hélène Durand',
      '[NOM_2] Karim',
      '[NOM_1] Hélène Durand',
      '[EMAIL_1] helene.durand@gmail.com',
      '[TEL_1] 06 12 34 56 78',
      '[TEL_2] +33 1 42 68 53 00',
      '[NIR_1] 2 90 02 75 123 456 21',
      '[IBAN_1] FR76 3000 6000 0112 3456 7890 189',
      '[IP_1] 192.168.10.42',
      '[IP_2] 2001:db8::8a2e:370:7334',
      '[NOM_1] Hélène DURAND',
      '[NOM_3] Sophie Martin',
      '[NOM_4] Acme Industries',
      '[EMAIL_2] sophie.martin@acme-industries.fr',
    ]);
  });

  it('ne laisse aucune donnée sensible dans le texte envoyé', () => {
    for (const secret of ['Durand', 'DURAND', 'Karim', 'gmail', '06 12', '42 68', '123 456', 'FR76', '192.168', '2001:db8', 'Sophie', 'Acme']) {
      expect(result.text).not.toContain(secret);
    }
  });

  it('laisse intacts dates, montants, n° de commande et de version', () => {
    for (const kept of ['14/03/2025', 'CDI-2025-0457', 'version 2.4.1', '42 500,00 €', '1 200 €', '30.06.2025', 'n° 458712', '10:30']) {
      expect(result.text).toContain(kept);
    }
  });
});

describe('aller-retour', () => {
  it('anonymiser puis désanonymiser redonne le texte exact', () => {
    const { text, vault } = anonymize(MAIL_RH, { keywords: KEYWORDS });
    // "Hélène DURAND" (2e écriture de [NOM_1]) revient sous sa première forme : on la fixe pour ce test.
    const source = MAIL_RH.replace('Hélène DURAND', 'Hélène Durand');
    const again = anonymize(source, { keywords: KEYWORDS, vault });
    expect(again.text).toBe(text);
    expect(deanonymize(again.text, vault)).toBe(source);
  });

  it("restaure aussi une réponse où l'IA a reformulé les jetons", () => {
    const { vault } = anonymize('Écrire à Karim : karim@ex.fr', { keywords: ['Karim'] });
    const reply = 'Voici un brouillon pour Nom_1 (à envoyer à EMAIL_1) : « Bonjour [nom_1], … »';
    expect(deanonymize(reply, vault)).toBe('Voici un brouillon pour Karim (à envoyer à karim@ex.fr) : « Bonjour Karim, … »');
  });
});

describe('performance', () => {
  it('traite 10 000 caractères en moins de 50 ms', () => {
    let text = '';
    while (text.length < 10_000) text += MAIL_RH + '\n\n';
    text = text.slice(0, 10_000);

    anonymize(text, { keywords: KEYWORDS }); // échauffement (compilation JIT)
    const runs = 5;
    const t0 = performance.now();
    for (let i = 0; i < runs; i++) {
      const { text: out, vault } = anonymize(text, { keywords: KEYWORDS });
      deanonymize(out, vault);
    }
    const perRun = (performance.now() - t0) / runs;
    console.info(`anonymize + deanonymize, 10 000 caractères : ${perRun.toFixed(2)} ms`);
    expect(perRun).toBeLessThan(50);
  });
});
