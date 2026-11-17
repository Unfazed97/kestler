import type { SiteAdapter } from './types';

export const chatgptAdapter: SiteAdapter = {
  name: 'chatgpt',
  composerSelectors: [
    '#prompt-textarea', // éditeur ProseMirror (compte connecté)
    'textarea[name="prompt"]', // version sans compte
    '[data-mobile-composer-prompt]',
    'form .ProseMirror[contenteditable="true"]',
  ],
  sendButtonSelectors: [
    '[data-testid="send-button"]',
    '#composer-submit-button',
    'button[data-composer-submit]',
    'button[aria-label="Envoyer le prompt"]',
    'button[aria-label="Send prompt"]',
  ],
};
