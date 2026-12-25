import { defineConfig, devices } from '@playwright/test';

/**
 * CI 환경용 Playwright E2E 테스트 설정
 * - Chromium만 실행
 * - API 응답 없이 통과하는 화면 테스트만 (운영 API 를 부르지 않는 빌드로 실행)
 * - 워커 2개로 병렬 처리
 * - 실패하면 두 번까지 재시도
 */
export default defineConfig({
  testDir: './tests/e2e',

  /* 병렬 실행 */
  fullyParallel: true,

  /* CI에서 .only 금지 */
  forbidOnly: true,

  /* 화면이 늦게 그려져 가끔 실패하는 테스트가 있어 두 번까지 다시 시도한다 */
  retries: 2,

  /* 워커 2개로 병렬 처리 (4개에서는 로딩 지연으로 실패가 늘었다) */
  workers: 2,

  /* 타임아웃 설정 */
  timeout: 20000,
  expect: { timeout: 5000 },

  /* 리포터 설정 */
  reporter: [
    ['github'],
    ['list'],
  ],

  /* 공통 테스트 설정 */
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:4173',
    screenshot: 'off',
    video: 'off',
    trace: 'off',
  },

  /*
   * E2E 전용 빌드를 따로 만들어 띄운다.
   * API 주소를 닿지 않는 곳으로 바꿔 빌드하므로 테스트가 운영 API 를 부르지 않는다.
   * 그래서 여기 있는 spec 은 API 응답 없이 통과하는 화면만 다룬다.
   * 산출물은 dist-e2e 에 두어 배포용 dist 를 덮어쓰지 않는다.
   */
  webServer: {
    command:
      'npx vite build --outDir dist-e2e && npx vite preview --outDir dist-e2e --port 4173 --strictPort',
    url: 'http://localhost:4173',
    env: { VITE_WORKERS_API_URL: 'http://127.0.0.1:9' },
    reuseExistingServer: false,
    timeout: 300000,
  },

  /* CI에서는 Chromium만 실행 */
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
