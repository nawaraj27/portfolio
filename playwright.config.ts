import { defineConfig, devices } from '@playwright/test'

// Tests run against the production build: `npm run build` first. Set CHROME_PATH to use an installed Chrome, or SITE_URL to test a published site.
const launchOptions = { executablePath: process.env.CHROME_PATH || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }
const baseURL = process.env.SITE_URL ?? `http://localhost:4173${process.env.BASE_PATH ?? ''}/`.replace(/\/+$/, '/')
export default defineConfig({
  testDir: 'tests', timeout: 60_000, workers: process.env.CI ? 2 : 3, fullyParallel: true, reporter: 'list',
  use: { baseURL, launchOptions },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 }, launchOptions } },
    { name: 'phone', use: { ...devices['Pixel 7'], deviceScaleFactor: 1, launchOptions }, grep: /@phone/ },
  ],
  webServer: process.env.SITE_URL ? undefined : { command: 'npx vite preview --port 4173 --strictPort', url: baseURL, reuseExistingServer: true },
})
