import {
  composerFrom,
  findComposerNear,
  findSendButton,
  readText,
  sendButtonFrom,
  type SiteAdapter,
} from '../adapters';
import { detect, type RuleMatch } from '../engine';
import type { KestlerSettings } from '../settings';

/** Un envoi bloqué parce qu'il contient des données sensibles. */
export interface SensitiveSend {
  composer: HTMLElement;
  text: string;
  matches: RuleMatch[];
  /** Relance l'envoi (après remplacement éventuel du texte). */
  resume: () => void;
}

export interface InterceptorOptions {
  adapter: SiteAdapter;
  getSettings: () => KestlerSettings;
  /** Vrai si l'événement vient de l'interface de Kestler (la modale). */
  isOwnUi: (event: Event) => boolean;
  /**
   * Appelé quand un envoi contient des données sensibles. L'envoi est bloqué ;
   * `resume` le relance une fois le texte (éventuellement) remplacé.
   */
  onSensitiveSend: (request: SensitiveSend) => void;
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
    log(`envoi détecté (${event.type}) : ${matches.length} donnée(s) sensible(s)`);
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

  /**
   * Appui sur le bouton d'envoi. On écoute pointerdown, mousedown ET click :
   * certains sites envoient dès l'appui, avant le click. Si les trois arrivent,
   * le premier ouvre la modale et les suivants sont simplement bloqués.
   */
  function onPress(event: Event): void {
    if (!event.isTrusted || options.isOwnUi(event)) return;
    if (event instanceof MouseEvent && event.button !== 0) return; // clic gauche uniquement
    const button = sendButtonFrom(event.target, adapter);
    if (!button) {
      if (event.type === 'pointerdown') logUnknownButton(event.target, adapter);
      return;
    }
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

  const listeners: Array<[string, (event: never) => void]> = [
    ['keydown', onKeyDown],
    ['pointerdown', onPress],
    ['mousedown', onPress],
    ['click', onPress],
    ['submit', onSubmit],
  ];
  for (const [type, listener] of listeners) window.addEventListener(type, listener as EventListener, true);
  return () => {
    for (const [type, listener] of listeners) window.removeEventListener(type, listener as EventListener, true);
  };
}

/**
 * Diagnostic : un bouton proche de la zone de saisie que Kestler ne reconnaît pas.
 * Si c'est en fait le bouton d'envoi, sa description permet d'ajouter le bon
 * sélecteur dans src/adapters/.
 */
function logUnknownButton(target: EventTarget | null, adapter: SiteAdapter): void {
  if (!(target instanceof Element)) return;
  const button = target.closest<HTMLElement>('button, [role="button"]');
  if (!button || !findComposerNear(button, adapter, 6)) return;
  const attributes = [...button.attributes]
    .filter((a) => a.name !== 'class' && a.name !== 'style')
    .map((a) => `${a.name}="${a.value.slice(0, 40)}"`)
    .join(' ');
  log(`bouton non reconnu près de la saisie : <${button.tagName.toLowerCase()} ${attributes}>`);
}

/** Messages de diagnostic, visibles dans la console en filtrant sur "Kestler". Rien ne sort du navigateur. */
function log(message: string): void {
  console.info(`[Kestler] ${message}`);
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
