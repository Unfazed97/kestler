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
    name: 'Kestler',
    description: 'Anonymise localement vos données sensibles avant envoi à ChatGPT et Claude.',
    permissions: ['storage'],
    host_permissions: TARGET_HOSTS,
    web_accessible_resources: [
      {
        resources: ['fonts/*.woff2'],
        matches: TARGET_HOSTS,
        // URL aléatoire par session : les sites ne peuvent pas détecter l'extension par une URL fixe.
        use_dynamic_url: true,
      },
    ],
    // Zéro réseau : en production, les pages de l'extension ne peuvent ouvrir
    // aucune connexion. En dev, WXT a besoin d'un websocket local pour le rechargement.
    ...(mode === 'production' && {
      content_security_policy: {
        extension_pages: "script-src 'self'; object-src 'self'; connect-src 'none'",
      },
    }),
  }),
});
