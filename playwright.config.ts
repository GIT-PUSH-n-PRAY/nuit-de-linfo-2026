import { defineConfig, devices } from '@playwright/test'

/**
 * Local: builds nothing; serves the last `npm run build` with `vite preview`
 * (the API is mocked per test with page.route).
 * Live:  E2E_BASE_URL=https://nuit-info-2026-mnemo.vercel.app npm run e2e
 *        (also runs e2e/api.live.spec.ts against the real /api/mnemo).
 */
const live = process.env.E2E_BASE_URL
const baseURL = live ?? 'http://localhost:4173'

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  retries: live ? 1 : 0,
  reporter: [['list']],
  timeout: 30_000,
  use: { baseURL, trace: 'retain-on-failure' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: live
    ? undefined
    : {
        command: 'npx vite preview --port 4173 --strictPort',
        url: 'http://localhost:4173',
        reuseExistingServer: true,
      },
})
