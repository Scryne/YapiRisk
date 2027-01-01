import { defineConfig, devices } from '@playwright/test'

// Başka projenin sunucusu aynı porttaysa test onu sınamasın: port değiştirilebilir, açık sunucu kullanılmaz.
const PORT = Number(process.env.YAPIRISK_E2E_PORT ?? 4173)

export default defineConfig({
  testDir: 'e2e',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL: `http://localhost:${PORT}`, trace: 'on-first-retry', screenshot: 'only-on-failure' },
  projects: [
    { name: 'masaustu', use: { ...devices['Desktop Chrome'] } },
    { name: 'telefon', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    // Testin kendi derlemesi: yereldeki .env'in gerçek MapTiler anahtarı pakete girmez, uydu istekleri testte
    // yakalanır (kota harcanmaz).
    command: `npx vite build --outDir dist-e2e && npx vite preview --outDir dist-e2e --port ${PORT} --strictPort`,
    env: { VITE_MAPTILER_ANAHTARI: 'e2e-sahte-anahtar', YAPIRISK_TABAN: '/' },
    port: PORT,
    timeout: 120_000,
    reuseExistingServer: false,
  },
})
