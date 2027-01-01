import { defineConfig, mergeConfig } from 'vitest/config'
import viteConfig from './vite.config.ts'

export default defineConfig((ortam) =>
  mergeConfig(
    viteConfig(ortam),
    defineConfig({
      test: {
        include: ['src/**/*.test.ts', 'scripts/**/*.test.mjs'],
        // Yereldeki gerçek .env teste karışmasın.
        env: { VITE_MAPTILER_ANAHTARI: '' },
      },
    }),
  ),
)
