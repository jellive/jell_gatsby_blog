import { defineConfig, devices } from '@playwright/test'

/* 9000 번을 다른 서버가 쓰고 있을 때 바꾼다. 떠 있는 서버를 그대로 재사용하기 때문이다. */
const origin = `http://localhost:${process.env.E2E_PORT ?? '9000'}`

/**
 * @see https://playwright.dev/docs/test-configuration
 */
export default defineConfig({
  testDir: './tests/e2e',
  /* Run tests in files in parallel */
  fullyParallel: true,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: Boolean(process.env.CI),
  /* Retry on CI only */
  retries: process.env.CI ? 2 : 0,
  /* Optimize workers for better performance */
  workers: process.env.CI ? 2 : 4,
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  reporter: 'html',
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    /* Base URL to use in actions like `await page.goto('/')`. */
    baseURL: origin,

    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    trace: 'on-first-retry',

    /* Screenshot on failure */
    screenshot: 'only-on-failure',

    /* Video recording on failure */
    video: 'retain-on-failure',

    /* Increase default timeout for actions */
    actionTimeout: 20000,

    /* Increase navigation timeout */
    navigationTimeout: 30000,
  },

  /* Global test timeout */
  timeout: 90000,

  /* 개발 서버는 태그 페이지를 열 때마다 모든 글을 다시 변환한다. 여러 시험이 겹치면
     링크를 누르고 화면이 바뀌기까지 10초를 넘긴다. */
  expect: {
    timeout: 30000,
  },

  /* Configure projects for major browsers - focus on chromium for development */
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },

    // Enable additional browsers once core tests are stable
    // {
    //   name: 'firefox',
    //   use: { ...devices['Desktop Firefox'] },
    // },

    // {
    //   name: 'webkit',
    //   use: { ...devices['Desktop Safari'] },
    // },

    // /* Test against mobile viewports. */
    // {
    //   name: 'Mobile Chrome',
    //   use: { ...devices['Pixel 5'] },
    // },
    // {
    //   name: 'Mobile Safari',
    //   use: { ...devices['iPhone 12'] },
    // },
  ],

  /* Run your local dev server before starting the tests */
  webServer: {
    command: `npm run dev -- -p ${new URL(origin).port}`,
    url: origin,
    reuseExistingServer: !process.env.CI,
    timeout: 120 * 1000,
  },
})
