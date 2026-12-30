import { defineConfig } from '@playwright/test'

const url = 'http://localhost:4173'

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  use: {
    baseURL: url,
    // Uses the installed browser. Set CHROMIUM_PATH if yours lives elsewhere.
    launchOptions: { executablePath: process.env.CHROMIUM_PATH ?? '/usr/bin/chromium' },
  },
  // Test the production build, because that is where the presenter page went missing.
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url,
    reuseExistingServer: false,
  },
})
