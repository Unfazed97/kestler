// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { chatgptAdapter } from '../adapters/chatgpt';
import { DEFAULT_SETTINGS, type KestlerSettings } from '../settings';
import { approveNextSend, installInterceptor } from './interceptor';

// Les vrais appuis clavier et clics ne peuvent pas être simulés (isTrusted),
// on teste donc le chemin "soumission du formulaire", qui partage la même logique.

let settings: KestlerSettings;
let uninstall: () => void;
const onSensitiveSend = vi.fn();

function submit(text: string): SubmitEvent {
  const textarea = document.querySelector('textarea')!;
  textarea.value = text;
  const event = new SubmitEvent('submit', { bubbles: true, cancelable: true });
  document.querySelector('form')!.dispatchEvent(event);
  return event;
}

beforeEach(() => {
  settings = { ...DEFAULT_SETTINGS, keywords: ['Karim'] };
  document.body.innerHTML = '<form><textarea name="prompt"></textarea></form>';
  onSensitiveSend.mockReset();
  uninstall = installInterceptor({
    adapter: chatgptAdapter,
    getSettings: () => settings,
    isOwnUi: () => false,
    onSensitiveSend,
  });
});

afterEach(() => uninstall());

describe('installInterceptor', () => {
  it('bloque un envoi qui contient des données sensibles', () => {
    const event = submit('Appeler Karim au 06 12 34 56 78');
    expect(event.defaultPrevented).toBe(true);
    expect(onSensitiveSend).toHaveBeenCalledOnce();
    expect(onSensitiveSend.mock.calls[0]![0].matches.map((m: { type: string }) => m.type)).toEqual(['NOM', 'TEL']);
  });

  it('laisse passer un message sans donnée sensible', () => {
    expect(submit('Explique-moi les fractions').defaultPrevented).toBe(false);
    expect(onSensitiveSend).not.toHaveBeenCalled();
  });

  it('laisse passer quand la protection est désactivée', () => {
    settings = { ...settings, enabled: false };
    expect(submit('Karim').defaultPrevented).toBe(false);
  });

  it('laisse passer une seule fois un texte validé dans la modale', () => {
    approveNextSend('Karim');
    expect(submit('Karim').defaultPrevented).toBe(false);
    expect(submit('Karim').defaultPrevented).toBe(true);
  });

  it("laisse passer le texte anonymisé (les jetons ne sont pas des données sensibles)", () => {
    expect(submit('Appeler [NOM_1] au [TEL_1]').defaultPrevented).toBe(false);
  });
});
