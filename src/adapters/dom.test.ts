// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from 'vitest';
import { adapterFor, composerFrom, readText, sendButtonFrom } from '.';
import { chatgptAdapter } from './chatgpt';
import { claudeAdapter } from './claude';

describe('adapterFor', () => {
  it('choisit le bon site', () => {
    expect(adapterFor('chatgpt.com')?.name).toBe('chatgpt');
    expect(adapterFor('claude.ai')?.name).toBe('claude');
    expect(adapterFor('example.com')).toBeNull();
    expect(adapterFor('notchatgpt.com')).toBeNull();
  });
});

describe('ChatGPT', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <form>
        <div id="prompt-textarea" class="ProseMirror" contenteditable="true"><p>Bonjour <b>Paul</b></p></div>
        <button data-testid="send-button"><svg><path id="icon"/></svg></button>
      </form>
      <textarea name="prompt">texte du champ</textarea>`;
  });

  it('trouve la zone de saisie depuis un élément intérieur', () => {
    const inner = document.querySelector('b')!;
    expect(composerFrom(inner, chatgptAdapter)?.id).toBe('prompt-textarea');
  });

  it('reconnaît aussi le textarea de la version sans compte', () => {
    const textarea = document.querySelector('textarea')!;
    expect(composerFrom(textarea, chatgptAdapter)).toBe(textarea);
    expect(readText(textarea)).toBe('texte du champ');
  });

  it("reconnaît un clic sur l'icône du bouton d'envoi", () => {
    expect(sendButtonFrom(document.getElementById('icon'), chatgptAdapter)?.dataset.testid).toBe('send-button');
  });

  it("ignore ce qui n'est pas la zone de saisie", () => {
    document.body.insertAdjacentHTML('beforeend', '<p id="other">x</p>');
    expect(composerFrom(document.getElementById('other'), chatgptAdapter)).toBeNull();
  });
});

describe('Claude', () => {
  it('trouve l’éditeur ProseMirror et le bouton d’envoi français', () => {
    document.body.innerHTML = `
      <fieldset>
        <div class="ProseMirror" contenteditable="true"><p id="p">Salut</p></div>
        <button aria-label="Envoyer le message">↑</button>
      </fieldset>`;
    expect(composerFrom(document.getElementById('p'), claudeAdapter)?.className).toBe('ProseMirror');
    expect(sendButtonFrom(document.querySelector('button'), claudeAdapter)).not.toBeNull();
  });
});

describe('sendButtonFrom — règle de secours', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <main>
        <form>
          <div id="prompt-textarea" contenteditable="true">Karim</div>
          <div><div><button type="submit" id="unknown-submit"><svg><path id="submit-icon"/></svg></button></div></div>
          <button type="button" aria-label="Send now" id="hinted">↑</button>
          <button type="button" aria-label="Joindre un fichier" id="attach">+</button>
        </form>
      </main>
      <aside><div><div><div><div><div><div><div>
        <button aria-label="Envoyer des commentaires" id="far">Feedback</button>
      </div></div></div></div></div></div></div></aside>`;
  });

  it('reconnaît un bouton submit inconnu dans le formulaire de la saisie', () => {
    expect(sendButtonFrom(document.getElementById('submit-icon'), chatgptAdapter)?.id).toBe('unknown-submit');
  });

  it('reconnaît un bouton dont le libellé parle d’envoi, près de la saisie', () => {
    expect(sendButtonFrom(document.getElementById('hinted'), chatgptAdapter)?.id).toBe('hinted');
  });

  it('ignore les autres boutons et les boutons "envoyer" loin de la saisie', () => {
    expect(sendButtonFrom(document.getElementById('attach'), chatgptAdapter)).toBeNull();
    expect(sendButtonFrom(document.getElementById('far'), chatgptAdapter)).toBeNull();
  });
});
