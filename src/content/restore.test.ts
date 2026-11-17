// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';
import { Vault } from '../engine';
import { restoreTokens, watchAndRestore } from './restore';

function makeVault() {
  const vault = new Vault();
  vault.tokenFor('NOM', 'Hélène Durand'); // [NOM_1]
  vault.tokenFor('EMAIL', 'helene@ex.fr'); // [EMAIL_1]
  return vault;
}

describe('restoreTokens', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <div class="message">Bonjour <strong>[NOM_1]</strong>, écrivez à EMAIL_1.</div>
      <div contenteditable="true">Brouillon pour [NOM_1]</div>
      <textarea>[NOM_1]</textarea>
      <p>[NOM_9] inconnu</p>`;
  });

  it('remplace les jetons dans le texte affiché', () => {
    restoreTokens(document.body, makeVault());
    expect(document.querySelector('.message')!.textContent).toBe('Bonjour Hélène Durand, écrivez à helene@ex.fr.');
  });

  it("ne touche ni à la saisie de l'utilisateur ni aux jetons inconnus", () => {
    restoreTokens(document.body, makeVault());
    expect(document.querySelector('[contenteditable]')!.textContent).toBe('Brouillon pour [NOM_1]');
    expect(document.querySelector('textarea')!.value).toBe('[NOM_1]');
    expect(document.querySelector('p')!.textContent).toBe('[NOM_9] inconnu');
  });

  it('garde la structure de la page (seule la valeur des nœuds texte change)', () => {
    const strong = document.querySelector('strong')!;
    restoreTokens(document.body, makeVault());
    expect(document.querySelector('strong')).toBe(strong);
  });
});

describe('watchAndRestore', () => {
  it('restaure les messages qui arrivent et le texte qui s’écrit', async () => {
    document.body.innerHTML = '<main></main>';
    const observer = watchAndRestore(makeVault);
    const main = document.querySelector('main')!;

    main.insertAdjacentHTML('beforeend', '<div id="reply">Merci [NOM_1]</div>');
    await new Promise((r) => setTimeout(r, 0));
    expect(document.getElementById('reply')!.textContent).toBe('Merci Hélène Durand');

    // Réponse en streaming : le site modifie le nœud texte existant.
    const text = document.getElementById('reply')!.firstChild as Text;
    text.nodeValue = 'Merci [NOM_1], je contacte [EMAIL_1]';
    await new Promise((r) => setTimeout(r, 0));
    expect(text.nodeValue).toBe('Merci Hélène Durand, je contacte helene@ex.fr');

    observer.disconnect();
  });
});
