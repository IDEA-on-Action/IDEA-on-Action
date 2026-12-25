import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import { VitePWA } from "vite-plugin-pwa";
import { siteContentPlugin } from "./scripts/build/site-content-plugin";

// https://vitejs.dev/config/
// Force build cache invalidation - 2025-11-16
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [
    react(),
    siteContentPlugin(),
    mode === "development" && componentTagger(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.ico", "robots.txt", "logo-full.png", "logo-symbol.png", "pwa-192x192.png", "pwa-512x512.png"],
      manifest: {
        name: "IDEA on Action - FDE Platform과 AI 운영 파트너",
        short_name: "IDEA on Action",
        description: "생각과행동은 FDE Platform과 AI 운영 파트너, 두 가지에 집중합니다.",
        theme_color: "#3b82f6",
        background_color: "#ffffff",
        display: "standalone",
        orientation: "portrait",
        scope: "/",
        start_url: "/",
        id: "/",
        icons: [
          {
            src: "/pwa-192x192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "/pwa-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "/pwa-192x192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "maskable",
          },
          {
            src: "/pwa-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
        categories: ["productivity", "business", "developer tools"],
        lang: "ko-KR",
        dir: "ltr",
        shortcuts: [
          {
            name: "서비스 보기",
            short_name: "서비스",
            description: "IDEA on Action 서비스 목록",
            url: "/services",
            icons: [{ src: "/pwa-192x192.png", sizes: "192x192" }],
          },
          {
            name: "포트폴리오",
            short_name: "포트폴리오",
            description: "프로젝트 포트폴리오",
            url: "/portfolio",
            icons: [{ src: "/pwa-192x192.png", sizes: "192x192" }],
          },
        ],
      },
      workbox: {
        // ============================================================
        // PWA CACHING STRATEGY (Optimized for Performance)
        // ============================================================
        // Goal: Reduce precache size from 4 MB to 2 MB by selectively
        // caching only essential files. Large vendor chunks and admin
        // pages are loaded on-demand via runtime caching.
        //
        // Precache Strategy:
        // - Core files: index.html, manifest, icons
        // - Essential JS: vendor-react-core, vendor-ui, vendor-router
        // - Essential CSS: all CSS files
        // - Public assets: fonts, logos
        //
        // Runtime Cache Strategy:
        // - Large vendor chunks: charts, markdown, sentry (lazy load)
        // - Admin pages: all /admin routes (lazy load)
        // - Images: on-demand caching (CacheFirst)
        // - External resources: Google Fonts, Supabase API
        //
        // Expected Result:
        // - Precache: ~2 MB (100 entries, down from 166 entries)
        // - Runtime Cache: ~2 MB (on-demand loading)
        // ============================================================

        // Precache only essential files (Phase 4: 600 KB 목표)
        // v2.38.0: index-*.js를 제외하여 초기 로딩 최소화
        // JS는 모두 runtime caching으로 처리 (CacheFirst)
        globPatterns: [
          "**/*.{css,html,ico,woff,woff2}",  // 스타일, 폰트만 precache
          "**/workbox-*.js",                  // PWA 필수
        ],

        // Offline fallback configuration
        navigateFallback: "/index.html",
        navigateFallbackDenylist: [/^\/api/, /^\/auth/, /^\/rss\.xml$/, /^\/sitemap\.xml$/, /^\/s\//],

        // Exclude admin pages and lazy-loaded components from precache
        // Phase 3: PWA Precache 최적화 - 번들 크기 목표 < 600 KB
        globIgnores: [
          // Admin pages (lazy load via runtime caching)
          "**/pages-admin-*.js",              // All admin chunks (split for better loading)
          "**/Admin*.js",                     // All admin components
          "**/Dashboard-*.js",                // Admin dashboard
          "**/Analytics-*.js",                // Admin analytics
          "**/Revenue-*.js",                  // Admin revenue
          "**/RealtimeDashboard-*.js",        // Admin realtime
          "**/AuditLogs-*.js",                // Admin audit logs
          "**/AdminRoles-*.js",               // Admin roles

          // Large vendor chunks (lazy load via runtime caching) - Phase 3
          "**/vendor-*.js",                   // 모든 vendor 청크 (charts, editor, markdown, auth 등)
          "**/skill-*.js",                    // 모든 skill 청크 (xlsx, docx, pptx, jszip 등)
          "**/vendor-charts-*.js",            // ~421 kB (Recharts + d3)
          "**/vendor-editor-*.js",            // ~500 kB (TipTap + ProseMirror)
          "**/vendor-markdown-*.js",          // ~340 kB (markdown rendering)
          "**/xlsx-skill-*.js",               // ~429 kB (Excel export, v2.34.0 동적 로딩)
          "**/docx-skill-*.js",               // ~350 kB (Word export, v2.34.0 동적 로딩)
          "**/pptx-skill-*.js",               // ~200 kB (PowerPoint export, v2.34.0 동적 로딩)
          "**/jszip-skill-*.js",              // ~98 kB (ZIP compression)
          "**/vendor-auth-*.js",              // ~48 kB (2FA/QR codes)

          // Non-critical pages (lazy load via runtime caching)
          "**/DateRangePicker-*.js",          // ~38 kB (12 kB gzip)

          // Chart components (Phase 3: Recharts 동적 로딩)
          "**/DailyRevenueChart-*.js",        // Dashboard 차트
          "**/PaymentMethodChart-*.js",       // Dashboard 차트
        ],

        runtimeCaching: [
          // 1. Google Fonts (external)
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: "CacheFirst",
            options: {
              cacheName: "google-fonts-cache",
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365, // 1년
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: "CacheFirst",
            options: {
              cacheName: "gstatic-fonts-cache",
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365, // 1년
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },

          // 2. Supabase API (external)
          {
            urlPattern: /^https:\/\/zykjdneewbzyazfukzyg\.supabase\.co\/.*/i,
            handler: "NetworkFirst",
            options: {
              cacheName: "supabase-cache",
              expiration: {
                maxEntries: 50,
                maxAgeSeconds: 60 * 5, // 5분
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },

          // 3. Admin pages (on-demand) - Split into multiple chunks
          {
            urlPattern: /\/assets\/pages-admin-.*\.js$/,
            handler: "CacheFirst",
            options: {
              cacheName: "admin-pages-cache",
              expiration: {
                maxEntries: 30,  // Increased due to more chunks
                maxAgeSeconds: 60 * 60 * 24 * 7, // 7일
              },
            },
          },

          // 4. Vendor chunks (on-demand)
          {
            urlPattern: /\/assets\/(vendor-charts|vendor-editor|vendor-markdown|xlsx-skill|docx-skill|pptx-skill|jszip-skill|vendor-auth|components-charts)-.*\.js$/,
            handler: "CacheFirst",
            options: {
              cacheName: "vendor-chunks-cache",
              expiration: {
                maxEntries: 20,  // Increased for xlsx/docx/pptx skill chunks (v2.34.0)
                maxAgeSeconds: 60 * 60 * 24 * 30, // 30일 (vendor는 더 오래 캐시)
              },
            },
          },

          // 5. Main bundle (index-*.js) - v2.38.0 runtime caching
          {
            urlPattern: /\/assets\/index-.*\.js$/,
            handler: "CacheFirst",
            options: {
              cacheName: "main-bundle-cache",
              expiration: {
                maxEntries: 5,
                maxAgeSeconds: 60 * 60 * 24 * 30, // 30일
              },
            },
          },

          // 6. Other lazy-loaded chunks (on-demand)
          {
            urlPattern: /\/assets\/DateRangePicker-.*\.js$/,
            handler: "CacheFirst",
            options: {
              cacheName: "lazy-chunks-cache",
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 7, // 7일
              },
            },
          },

          // 7. All remaining JS chunks (fallback)
          {
            urlPattern: /\/assets\/.*\.js$/,
            handler: "CacheFirst",
            options: {
              cacheName: "js-chunks-cache",
              expiration: {
                maxEntries: 100,
                maxAgeSeconds: 60 * 60 * 24 * 7, // 7일
              },
            },
          },

          // 8. Images (on-demand)
          {
            urlPattern: /\.(?:png|jpg|jpeg|svg|gif|webp)$/i,
            handler: "CacheFirst",
            options: {
              cacheName: "images-cache",
              expiration: {
                maxEntries: 100,
                maxAgeSeconds: 60 * 60 * 24 * 30, // 30일
              },
            },
          },
        ],
      },
      devOptions: {
        enabled: false, // 개발 중에는 비활성화
      },
    }),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
    // React 중복 인스턴스 방지 (recharts, tiptap 등 별도 청크에서 React 사용 시 필수)
    dedupe: ['react', 'react-dom', 'react-is'],
  },
  build: {
    // ============================================================
    // BUILD OPTIMIZATION (Sprint 5)
    // ============================================================
    // Target: ES2020 for better tree-shaking and smaller output
    target: 'es2020',
    // Minification: Use terser for better compression
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true, // Remove console.log in production
        drop_debugger: true,
        pure_funcs: ['console.log', 'console.debug', 'console.trace'],
      },
      format: {
        comments: false, // Remove comments
      },
    },
    // CSS code splitting
    cssCodeSplit: true,
    // Source maps (disable in production for smaller bundle)
    sourcemap: false,
    // Chunk size warnings
    chunkSizeWarningLimit: 1000,
    rollupOptions: {
      output: {
        // 파일 이름 끝의 세대 표식(-g2). /assets/* 는 1년 immutable 캐시라서, 배포 중에 HTML 이
        // 같은 이름으로 한 번 캐시되면 방문자 브라우저가 1년 동안 그 HTML 을 JS 로 쓰게 된다
        // (2026-12-07 vendor-editor·pages-admin-analytics-data 에서 실제로 발생).
        // 그런 일이 다시 생기면 표식을 올려 모든 파일 이름을 바꾼다.
        entryFileNames: 'assets/[name]-[hash]-g2.js',
        chunkFileNames: 'assets/[name]-[hash]-g2.js',
        assetFileNames: 'assets/[name]-[hash]-g2[extname]',
        // manualChunks 는 쓰지 않는다. 화면은 App.tsx 에서 lazy() 로 불러오므로 Rollup 이 화면별로 나눈다.
        // 이름을 지정해 나누면 그 묶음이 React 같은 공통 모듈까지 끌고 가서 묶음끼리 서로를 불러오게 되고,
        // 초기화 순서에 따라 첫 화면이 "Cannot read properties of undefined (reading 'useState')" 로 멈춘다
        // (2026-12-26 관리자 화면을 지우는 변경에서 E2E 가 잡음).
      },
      // Tree-shaking optimization
      treeshake: {
        moduleSideEffects: 'no-external',
        propertyReadSideEffects: false,
        unknownGlobalSideEffects: false,
      },
    },
  },
}));
