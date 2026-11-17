import type { SiteAdapter } from './types';

/** Fonctions DOM communes aux deux sites. */

export function isVisible(el: Element): boolean {
  return el.getClientRects().length > 0;
}

function isEditable(el: HTMLElement): boolean {
  return el instanceof HTMLTextAreaElement || el.isContentEditable;
}

/** La zone de saisie qui contient `target` (là où l'utilisateur a appuyé sur Entrée). */
export function composerFrom(target: EventTarget | null, adapter: SiteAdapter): HTMLElement | null {
  if (!(target instanceof Element)) return null;
  const el = target.closest<HTMLElement>(adapter.composerSelectors.join(','));
  return el && isEditable(el) ? el : null;
}

/** La zone de saisie visible de la page. */
export function findComposer(adapter: SiteAdapter, root: ParentNode = document): HTMLElement | null {
  for (const selector of adapter.composerSelectors) {
    for (const el of root.querySelectorAll<HTMLElement>(selector)) {
      if (isEditable(el) && isVisible(el)) return el;
    }
  }
  return null;
}

/** Indices qu'un bouton sert à envoyer : "Envoyer le prompt", "Send message", data-testid="send-button"… */
const SEND_HINT = /\b(send|envoy)/i;

/**
 * Le bouton d'envoi sur lequel l'utilisateur a cliqué, s'il en est un.
 * 1. un sélecteur connu de l'adaptateur ;
 * 2. sinon, un bouton proche de la zone de saisie qui ressemble à un bouton
 *    d'envoi (type="submit" dans le formulaire, ou libellé "envoyer"/"send").
 */
export function sendButtonFrom(target: EventTarget | null, adapter: SiteAdapter): HTMLButtonElement | null {
  if (!(target instanceof Element)) return null;
  const known = target.closest<HTMLButtonElement>(adapter.sendButtonSelectors.join(','));
  if (known) return known;

  const button = target.closest<HTMLButtonElement>('button');
  if (!button) return null;
  const isSubmit = button.getAttribute('type') === 'submit' && button.form !== null;
  const hint = [button.getAttribute('aria-label'), button.dataset.testid, button.id].join(' ');
  if (!isSubmit && !SEND_HINT.test(hint)) return null;
  // Il doit être à côté de la zone de saisie (pas un bouton "Envoyer" ailleurs dans la page).
  return findComposerNear(button, adapter, 6) ? button : null;
}

/**
 * La zone de saisie la plus proche d'un bouton : on remonte ses parents (au plus
 * `maxDepth` niveaux) jusqu'à trouver un conteneur qui la contient.
 */
export function findComposerNear(
  button: HTMLElement,
  adapter: SiteAdapter,
  maxDepth = Infinity,
): HTMLElement | null {
  const selector = adapter.composerSelectors.join(',');
  let depth = 0;
  for (let el = button.parentElement; el && depth < maxDepth; el = el.parentElement, depth++) {
    const composer = el.querySelector<HTMLElement>(selector);
    if (composer) return composer;
  }
  return null;
}

/** Le bouton d'envoi visible : sélecteurs connus, sinon le bouton "submit" du formulaire. */
export function findSendButton(adapter: SiteAdapter, composer: HTMLElement): HTMLButtonElement | null {
  for (const selector of adapter.sendButtonSelectors) {
    for (const el of document.querySelectorAll<HTMLButtonElement>(selector)) {
      if (isVisible(el)) return el;
    }
  }
  const submit = composer.closest('form')?.querySelector<HTMLButtonElement>('button[type="submit"]');
  return submit && isVisible(submit) ? submit : null;
}

/** Le texte tapé par l'utilisateur. */
export function readText(composer: HTMLElement): string {
  if (composer instanceof HTMLTextAreaElement) return composer.value;
  return composer.innerText;
}

const collapse = (s: string) => s.replace(/\s+/g, ' ').trim();

/**
 * Remplace le contenu de la zone de saisie, de façon à ce que le site
 * (React, ProseMirror…) voie la modification comme une vraie saisie.
 */
export function writeText(composer: HTMLElement, text: string): void {
  composer.focus();

  if (composer instanceof HTMLTextAreaElement) {
    composer.select();
    document.execCommand('insertText', false, text);
    if (composer.value !== text) {
      // Plan B : modifier la valeur puis prévenir le site.
      const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')?.set;
      setter?.call(composer, text);
      composer.dispatchEvent(new Event('input', { bubbles: true }));
    }
    return;
  }

  // Éditeur contenteditable (ProseMirror) : tout sélectionner, puis taper le texte.
  selectContents(composer);
  document.execCommand('insertText', false, text);
  if (collapse(readText(composer)) !== collapse(text)) {
    // Plan B : simuler un collage, que ProseMirror sait découper en paragraphes.
    selectContents(composer);
    const data = new DataTransfer();
    data.setData('text/plain', text);
    composer.dispatchEvent(
      new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }),
    );
  }
}

function selectContents(el: HTMLElement): void {
  const range = document.createRange();
  range.selectNodeContents(el);
  const selection = window.getSelection();
  selection?.removeAllRanges();
  selection?.addRange(range);
}
