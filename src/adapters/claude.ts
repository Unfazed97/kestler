import type { SiteAdapter } from './types';

export const claudeAdapter: SiteAdapter = {
  name: 'claude',
  composerSelectors: [
    '[data-testid="chat-input"]',
    'div.ProseMirror[contenteditable="true"]',
    'fieldset [contenteditable="true"]',
  ],
  sendButtonSelectors: [
    'button[aria-label="Send message"]',
    'button[aria-label="Envoyer le message"]',
    'button[aria-label="Envoyer un message"]',
    '[data-testid="send-button"]',
  ],
};
