import { defineConfig } from 'vitest/config';
import { WxtVitest } from 'wxt/testing/vitest-plugin';

// Le plugin WXT résout `#imports` et fournit un faux `browser` (fakeBrowser) pour les tests.
// Le moteur reste testé sous Node ; les fichiers qui touchent au DOM le demandent
// avec le commentaire `// @vitest-environment happy-dom`.
export default defineConfig({
  plugins: [WxtVitest()],
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
});
