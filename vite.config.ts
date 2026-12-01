import { defineConfig } from 'vitest/config';

export default defineConfig({
  server: {
    proxy: {
      // En desarrollo, Vite reenvía el WebSocket al servidor del juego.
      '/ws': { target: 'ws://localhost:8080', ws: true },
    },
  },
  test: {
    include: ['tests/**/*.test.ts'],
  },
});
