import react from '@vitejs/plugin-react-swc';
import tsconfigPaths from 'vite-tsconfig-paths';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  server: {
    proxy: {
      '/1': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
  plugins: [react(), tsconfigPaths()],
  test: {
    globals: true,
    environment: 'happy-dom',
    setupFiles: '.vitest/setup',
    include: ['**/test.{ts,tsx}'],
    // Les tests ne dépendent pas du .env local : extension et saison fixées ici.
    env: { VITE_WOW_EXTENSION: 'Midnight', VITE_CURRENT_SEASON: 'season-02' },
  },
});
