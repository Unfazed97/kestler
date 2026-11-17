import { composerFrom, findSendButton, readText, sendButtonFrom, type SiteAdapter } from '../adapters';
import { detect, type RuleMatch } from '../engine';
import type { KestlerSettings } from '../settings';

export interface InterceptorOptions {
  adapter: SiteAdapter;
  getSettings: () => KestlerSettings;
  /** Vrai si l'événement vient de l'interface de Kestler (la modale). */
  isOwnUi: (event: Event) => boolean;
  /**
   * Appelé quand un envoi contient des données sensibles. L'envoi est bloqué ;
   * `resume` le relance une fois le texte (éventuellement) remplacé.
   */
  onSensitiveSend: (request: {
    composer: HTMLElement;
    text: string;
    matches: RuleMatch[];
    resume: () => void;
  }) => void;
}

/** Texte déjà validé par l'utilisateur : on le laisse passer une fois, sans redemander. */
let approved: { text: string; until: number } | null = null;

export function approveNextSend(text: string): void {
  approved = { text, until: Date.now() + 5000 };
}

/**
 * Intercepte les trois façons d'envoyer un message : Entrée, clic sur le bouton
 * d'envoi, soumission du formulaire. Les écouteurs sont posés sur `window` en
 * phase de capture : ils passent AVANT ceux du site, qui ne voit rien si on bloque.
 */
export function installInterceptor(options: InterceptorOptions): () => void {
  const { adapter } = options;

  function intercept(event: Event, composer: HTMLElement, resume: () => void): void {
    const settings = options.getSettings();
    if (!settings.enabled) return;

    const text = readText(composer);
    if (approved && approved.text === text && Date.now() < approved.until) {
      approved = null;
      return; // déjà validé dans la modale
    }

    const matches = detect(text, settings);
    if (matches.length === 0) return; // rien de sensible : le site envoie normalement

    event.preventDefault();
    event.stopImmediatePropagation();
    options.onSensitiveSend({ composer, text, matches, resume });
  }

  function onKeyDown(event: KeyboardEvent): void {
    if (event.key !== 'Enter' || event.shiftKey || event.altKey || event.isComposing) return;
    if (!event.isTrusted || options.isOwnUi(event)) return;
    const composer = composerFrom(event.target, adapter);
    if (!composer) return;
    intercept(event, composer, () => sendFrom(adapter, composer));
  }

  function onClick(event: MouseEvent): void {
    if (!event.isTrusted || options.isOwnUi(event)) return;
    const button = sendButtonFrom(event.target, adapter);
    if (!button) return;
    const composer = findComposerNear(button, adapter);
    if (!composer) return;
    intercept(event, composer, () => button.click());
  }

  function onSubmit(event: SubmitEvent): void {
    const form = event.target;
    if (!(form instanceof HTMLFormElement)) return;
    const composer = form.querySelector<HTMLElement>(adapter.composerSelectors.join(','));
    if (!composer) return;
    intercept(event, composer, () => form.requestSubmit());
  }

  window.addEventListener('keydown', onKeyDown, true);
  window.addEventListener('click', onClick, true);
  window.addEventListener('submit', onSubmit, true);
  return () => {
    window.removeEventListener('keydown', onKeyDown, true);
    window.removeEventListener('click', onClick, true);
    window.removeEventListener('submit', onSubmit, true);
  };
}

function findComposerNear(button: HTMLElement, adapter: SiteAdapter): HTMLElement | null {
  // On remonte depuis le bouton jusqu'à trouver un conteneur qui contient la zone de saisie.
  const selector = adapter.composerSelectors.join(',');
  for (let el = button.parentElement; el; el = el.parentElement) {
    const composer = el.querySelector<HTMLElement>(selector);
    if (composer) return composer;
  }
  return null;
}

/**
 * Relance l'envoi après un appui sur Entrée bloqué : clic sur le bouton d'envoi
 * s'il existe, sinon un Entrée simulé dans la zone de saisie.
 */
function sendFrom(adapter: SiteAdapter, composer: HTMLElement): void {
  const button = findSendButton(adapter, composer);
  if (button && !button.disabled) {
    button.click();
    return;
  }
  composer.dispatchEvent(
    new KeyboardEvent('keydown', {
      key: 'Enter',
      code: 'Enter',
      keyCode: 13,
      which: 13,
      bubbles: true,
      cancelable: true,
      composed: true,
    } as KeyboardEventInit),
  );
}
