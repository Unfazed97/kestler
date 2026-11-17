import { defineConfig } from 'wxt';
import preact from '@preact/preset-vite';
import tailwindcss from '@tailwindcss/vite';

// Seuls sites ciblés par Kestler.
const TARGET_HOSTS = ['https://chatgpt.com/*', 'https://claude.ai/*'];

export default defineConfig({
  srcDir: 'src',
  vite: () => ({
    plugins: [preact(), tailwindcss()],
  }),
  manifest: ({ mode }) => ({
    // Icônes : public/icon/<taille>.png, détectées automatiquement par WXT.
    action: { default_title: 'Kestler — Réglages' },
    name: 'Kestler',
    description: 'Anonymise localement vos données sensibles avant envoi à ChatGPT et Claude.',
    permissions: ['storage'],
    host_permissions: TARGET_HOSTS,
    // Zéro réseau : en production, les pages de l'extension ne peuvent ouvrir
    // aucune connexion. En dev, WXT a besoin d'un websocket local pour le rechargement.
    ...(mode === 'production' && {
      content_security_policy: {
        extension_pages: "script-src 'self'; object-src 'self'; connect-src 'none'",
      },
    }),
  }),
});
