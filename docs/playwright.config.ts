import { defineConfig } from '@playwright/test'

// A port of its own, so the tests always get their own production server:
// never the dev server on the start script's port, nor any other running
// here.
const PORT = 3130

export default defineConfig({
  testDir: './app',
  testMatch: '**/test.ts',
  forbidOnly: !!process.env.CI,
  // Each test opens a page of its own, so those of one file run beside each other too, and CI can share them out evenly.
  fullyParallel: true,
  // `trace: 'on-first-retry'` below only ever produces a trace if retries are
  // allowed, and shared CI runners are slow enough that interactions race with
  // re-rendering component trees. A test that passes on retry is still reported
  // as flaky rather than green, and one that keeps failing now leaves a trace to
  // diagnose from.
  retries: process.env.CI ? 2 : 0,
  // By itself it uses half of the cores, and GitHub's computers have four with nothing else to do.
  workers: process.env.CI ? '100%' : undefined,
  reporter: 'html',
  // Screenshots sit beside the test that takes them (`test.ts-snapshots/`),
  // named without the platform: the browser always runs in the Playwright
  // image, whatever machine runs the tests. The `og` project below puts its
  // images in `public/` instead.
  snapshotPathTemplate: '{testDir}/{testFileDir}/{testFileName}-snapshots/{arg}{ext}',
  // Screenshots only mean something from that image's browser: through
  // `pnpm test:e2e` (`docs browser` sets PLAYWRIGHT_SERVER) or inside the
  // image, as CI runs. Anywhere else the comparisons are skipped, not failed.
  ignoreSnapshots: !process.env.PLAYWRIGHT_SERVER && process.env.PLAYWRIGHT_BROWSERS_PATH !== '/ms-playwright',
  expect: {
    toHaveScreenshot: {
      animations: 'disabled',
      caret: 'hide',
      scale: 'css',
      // A pixel counts as changed past this colour difference. Playwright's
      // default (0.2) reads one page ground as another, a pastel as paper,
      // so a changed ground passed and `--update-snapshots` kept the old image.
      threshold: 0.05,
      // Headroom for antialiasing, not for a changed component.
      maxDiffPixelRatio: 0.002,
    },
  },
  // OpenGraph images (`@og`, see app/(lib)/og.ts) are served by the site, so
  // their project writes them into `public/` instead: each at its demo's
  // route (`public/actions/button/demos/variants.png`), the URL its page
  // names in `openGraph.images`. The other tests keep the template above.
  projects: [
    { name: 'e2e', grepInvert: /@og/ },
    { name: 'og', grep: /@og/, snapshotPathTemplate: '{testDir}/../public/{arg}{ext}' },
  ],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'on-first-retry',
    viewport: { width: 1440, height: 900 },
    connectOptions: process.env.PLAYWRIGHT_SERVER
      ? { wsEndpoint: process.env.PLAYWRIGHT_SERVER }
      : undefined,
  },
  webServer: {
    // `exec`, not `pnpm exec`: pnpm 12 starts what it runs in a process group
    // of its own, which Playwright's shutdown never reaches, so the server
    // outlived the run and the run waited on it.
    // CI builds once for all of its parts, and says so with PREBUILT.
    command: `${process.env.PREBUILT ? '' : 'pnpm build && '}exec next start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    stdout: 'pipe',
    timeout: 5 * 60 * 1000,
  },
})
