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
