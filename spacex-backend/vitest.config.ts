import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts'],
      // server.ts só abre a porta; a lógica está em app.ts, que é testado.
      exclude: ['src/server.ts'],
      reporter: ['text-summary', 'text'],
    },
  },
});
