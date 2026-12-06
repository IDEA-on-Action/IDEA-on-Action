import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react-swc';
import path from 'path';

/**
 * Vitest 유닛/컴포넌트 테스트 설정
 * @see https://vitest.dev/config/
 */
export default defineConfig({
  plugins: [
    react({
      jsxImportSource: 'react',
    }),
  ],
  test: {
    /* jsdom 환경 (React 컴포넌트 테스트) */
    environment: 'jsdom',

    /* 글로벌 테스트 API 활성화 */
    globals: true,

    /* 테스트 파일 설정 */
    include: ['tests/unit/**/*.test.ts', 'tests/unit/**/*.test.tsx', 'src/**/*.test.ts', 'src/**/*.test.tsx'],
    exclude: ['tests/e2e/**', 'node_modules/**', 'dist/**'],
    setupFiles: ['./tests/setupTests.ts'],

    /* 테스트 타임아웃 설정 (15초) */
    testTimeout: 15000,

    /* 커버리지 설정 */
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'lcov', 'json'],
      include: [
        'src/**/*.ts',
        'src/**/*.tsx',
      ],
      exclude: [
        'node_modules/',
        'tests/',
        '*.config.ts',
        '*.config.js',
        'dist/',
        'src/**/*.d.ts',
        'src/**/*.test.ts',
        'src/**/*.test.tsx',
        'src/vite-env.d.ts',
        'src/main.tsx',
        'src/integrations/**',
      ],
      all: true,
      lines: 80,
      functions: 80,
      branches: 80,
      statements: 80,
      reportsDirectory: './coverage',
    },

    /* 병렬 실행 - 메모리 최적화 (forks로 변경하여 NODE_OPTIONS 상속) */
    pool: 'forks',
    poolOptions: {
      forks: {
        /* 메모리 최적화: 프로세스는 한 번에 1개만 띄운다.
         * singleFork 는 쓰지 않는다 - 모든 파일이 같은 window·document 를 공유해서,
         * 앞 파일이 바꾼 전역(localStorage·innerWidth 등)과 남은 DOM 이 뒤 파일로 넘어가
         * 실행 순서에 따라 실패가 났다. 파일마다 새 프로세스를 띄워 격리한다. */
        singleFork: false,
        maxForks: 1,
        minForks: 1,
      },
    },
    /* 테스트 격리로 메모리 누수 방지 */
    isolate: true,
    /* 파일 병렬 처리 비활성화 - 메모리 최적화 */
    fileParallelism: false,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      // xlsx 모듈 mock (deprecated, exceljs로 마이그레이션됨)
      xlsx: path.resolve(__dirname, './tests/mocks/xlsx.ts'),
    },
  },
});
