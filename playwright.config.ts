import { defineConfig } from '@playwright/test';

// Tests end-to-end: abren la web en un navegador y usan el backend de verdad.
// Los puertos no son los de desarrollo, así se pueden lanzar con todo lo demás abierto.
export default defineConfig({
  testDir: 'e2e',
  use: {
    baseURL: 'http://localhost:5174',
    locale: 'es-ES',
    // La pregunta de los datos de uso ya está contestada, para que no tape la pantalla (se prueba en usage.spec.ts)
    storageState: {
      cookies: [],
      origins: [
        { origin: 'http://localhost:5174', localStorage: [{ name: 'spotter.shareUsage', value: 'no' }] },
      ],
    },
  },
  webServer: [
    {
      command: 'node e2e/backend.js',
      url: 'http://localhost:1338/ping',
    },
    {
      command: 'npx vite --port 5174 --strictPort',
      url: 'http://localhost:5174',
      // El Matomo es de mentira (ver matomo.spec.ts)
      env: { VITE_API_URL: 'http://localhost:1338', VITE_MATOMO_URL: 'http://matomo.test' },
    },
  ],
});
