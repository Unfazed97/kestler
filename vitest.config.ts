import { defineConfig } from 'vitest/config';

// Le moteur est du TypeScript pur : pas besoin de l'environnement WXT pour le tester.
export default defineConfig({
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
});
