# Changelog

> IDEA on Action 프로젝트 변경 로그

모든 주요 변경 사항이 이 파일에 문서화됩니다.

형식은 [Keep a Changelog](https://keepachangelog.com/ko/1.0.0/)를 기반으로 하며,
버전 관리는 [Semantic Versioning](https://semver.org/lang/ko/)을 따릅니다.

---

## [Unreleased]

> v3.3.0 이후 2026-12-06 ~ 12-26 작업분입니다. 문서만 바꾼 PR(#64, #91, #97, #103)은 적지 않았습니다.

### Added
- 저장소 글(`content/posts`)로 블로그·홈 최근 소식·RSS·사이트맵을 운영하고 공개일에 맞춰 엶. `/direction`(비전과 진행 방향), `/links`(채널 안내), `/s/<게시물 ID>`(SNS 연결 주소) 추가. 자동 공개는 기술 동향·개발 소식만 허용 (#111)
- 회사 소개 페이지에 대표 소개 추가 (#71)
- 관리자 외주 지원 쓰기 기능(초안 수정, 승인, 확정, 결과 기록, #56)과 외주 수주 건 대장(계약, 사례 공개 동의, 운영 제안, #58) 추가
- 서버 기능이 없는 관리자 화면에 "준비 중" 표시 (#84)
- 외부 앱 로그인(OAuth)에 동의 화면 추가. 한 번 허용한 범위는 기억함 (#99)
- 관리자 확인 경로 `/api/v1/admins/me` 추가 (#65)
- Workers 쿼리를 운영 DB 표 구조와 대조하는 테스트와 표 구조 복사본 갱신 명령 추가 (#72, #74, #96, #100)
- CI: 단위 테스트(#60)와 Workers 테스트(#67) 실행 추가
- `npm run deploy:worker` 가 배포 뒤 Cloudflare 의 cron 예약을 `wrangler.toml` 과 대조함 (#98)
- CI: 화면 E2E 테스트(Playwright) 8개 실행 추가. 운영 API 를 부르지 않는 빌드로 돌림 (#122)
- CI: 쓰이지 않는 파일·의존성·깨진 import 검사(knip)와 현행 문서의 링크 검사 추가 (#146)

### Changed
- AI API 기본 모델을 `claude-sonnet-5-6` 으로 올림. 이전 기본 모델 `claude-sonnet-5-5` 는 허용 목록에 남겨, 그 이름을 지정한 요청은 그대로 처리 (#109)
- 홈페이지 공유 제목·설명·이미지를 개편 방향에 맞춤 (#59)
- AI 운영 파트너 소개 페이지의 문의 답변 기한을 영업일 기준 1일로 바꿈 (#106)
- 저장소 지침 정본을 `AGENTS.md` 로 옮기고 `CLAUDE.md` 는 가져오기만 둠 (#105)
- CI 는 같은 브랜치의 실행을 순서대로 하나씩 돌려 배포 순서가 뒤바뀌지 않게 함 (#86). `actions/checkout` 을 v5 로 올림
- 바이너리 파일을 Git LFS 로 관리 (#108)
- 빌드의 수동 번들 분할(manualChunks) 제거 (#123)
- Workers 진입점의 경로마다 호출 주체를 주석으로 명시 (#132)
- 끝난 작업의 `spec/`·`plan/`·`tasks/` 문서, 토스 심사 자료, Minu 연동 가이드를 `docs/archive/` 로 옮김 (#144). 문서 색인과 문서 관리 규칙을 지금 구조와 D1 기준으로 다시 씀 (#145)

### Removed
- 어디에서도 쓰이지 않는 코드 제거. #47 에서 화면에서 뺀 AI 채팅 위젯과 채팅 훅도 이때 지움 (#57)
- Vercel 배포 설정과 현행 문서의 Vercel 내용 제거 (#62)
- 팀 API(#92), 구독 결제 경로와 구독 cron(#93)을 닫음
- 시스템 정리(2026-12-26): 쓰이지 않는 루트 파일·옛 마이그레이션·`mcp-server/`(#116), 진입점에서 닿지 않는 Workers 소스 5개(#117), 부르는 곳이 없는 스크립트 11개(#118) 제거
- 쓰이지 않는 의존성 35개 제거 (#119, #120, #126)
- 실행되지 않던 E2E spec 62개 제거 (#121)
- 서버 기능이 없는 관리자 화면 14개(#129), 동작하지 않던 2단계 인증 화면 2개(#134), 쓰이지 않는 export 와 훅(#125, #127, #130, #133) 제거
- 호출 주체가 없는 Workers 경로 11개와 핸들러 제거: 슬랙·메일·뉴스레터 알림, 웹훅 전송, 주간 리캡, 프로필 동기화, RAG 검색, 2단계 인증, 사용자·세션·로드맵 API (#136). `/ai` 옛 주소와 `/api/v1/subscriptions` 는 등록만 해제 (#138)
- 지금 없는 코드를 설명하는 문서 74개 제거 (#128, #143)

### Fixed
- AI 응답이 길이 상한(thinking 포함)에 걸려 텍스트 없이 끝나면 빈 답변 대신 오류로 알림. `/chat`·`/vision` 은 502, 두 스트림 경로는 `error` 이벤트로 보내고 `code` 는 `output_truncated` (#110)
- AI 사용 기록(`claude_usage_logs.status_code`)에 클라이언트가 실제로 받은 상태 코드를 남김. 빈 응답은 502(스트림은 200)로 기록됨. 이전에는 실패를 모두 500 으로 적음 (#112)
- 운영 DB 와 열 이름이 달라 실패하던 Workers 쿼리 수정: 역할·알림(#69), 9건(#72), 블로그·서비스·공지 쓰기(#73), 주문(#74), 장바구니·MCP(#92), 주문 결제·Minu 웹훅(#93), OAuth 토큰(#94)
- 로그인해도 항상 401 이던 블로그·서비스·공지 쓰기 경로(#73)와 주문 API(#74) 수정
- 관리자 API 403 과 알림함 404 (#66), 항상 500 이던 결제 이력 조회 (#87), 화면이 서버에 없는 주소로 부르던 결제·RAG 경로 (#83) 수정
- 실시간(WebSocket) 연결이 500 으로 실패하던 문제 수정 (#68)
- 오류 화면으로 바뀌던 관리자 화면 수정: 3곳(#79), 포트폴리오(#80, 조회 전용으로 복구). 블로그 카테고리 목록 조회 복구 (#85, 조회 전용)
- 관리자 대시보드: 통계가 비던 문제(#79)와 조회 실패를 0 으로 보이던 문제(#82) 수정, 매출을 완료 주문 기준으로 주문 전체에서 계산 (#88)
- 주문 관리 화면이 주문을 불러오지 않던 문제(#75) 수정, 주문 상태 선택지를 운영 표가 받는 값으로 맞춤 (#76)
- 최고 관리자는 역할 배정이 없어도 사이드바 전체 메뉴를 보게 함 (#89). 관리자 서비스 목록이 0건이던 문제(#78)와 없는 속성을 읽던 화면 코드 5곳(#77) 수정
- 한글 이름이 깨져 보이던 문제 (#78), 관리자 확인 요청 실패를 권한 없음으로 처리하던 문제 (#81) 수정. 화면 파일을 못 불러오면 자동으로 새로고침함 (#81)
- 없는 `/assets` 파일이 HTML 로 1년 캐시되던 문제를 404 로 바꿈 (#102). 빌드 파일 이름에 세대 표식을 붙여 이미 오염된 캐시를 피함 (#101)
- 단위 테스트가 실행 순서에 따라 실패하던 문제 (#60), 사이드바 테스트의 모의 설정이 다음 테스트로 새던 문제 (#90) 수정

### Security
- 블로그 본문 서버 렌더링의 XSS 수정 (#61)
- 실시간(WebSocket) 연결에 로그인 인증 추가 (#68)
- MCP 상태 동기화가 토큰 서명을 확인하게 함 (#95)
- OAuth 갱신 토큰을 해시로 저장 (#94)
- 외부 앱 토큰을 로그인 세션 토큰으로 받지 않음 (#104)
- 공개 저장소의 테스트 코드와 문서에 적혀 있던 비밀번호를 지우고 환경 변수로만 받게 함. `.env` 를 추적에서 뺌 (#113)
- CI 가 PR 과 push 범위의 커밋을 gitleaks 로 검사해 비밀값이 새로 올라오는 것을 막음 (#114)
- D1 모니터링 경로(`/monitoring/d1`)를 관리자 전용으로 바꿈. 이전에는 로그인 없이 운영 DB 의 표 이름과 행 수를 볼 수 있었음 (#135)
- 인증 없이 열려 있던 슬랙·메일 알림 경로와 RAG 검색 경로를 제거 (#136)

---

## [3.3.0] - 2026-12-05

> v3.2.2(`8f9e0c7`, 2026-01-04) 이후 2026-11-15 ~ 12-05 작업분입니다.

### Added
- 제품 문의 양식, API, 저장, 관리 화면 추가 (#41). 수신자와 개인정보 안내 값 확정 (#42)
- K-FDE Studio(현 FDE Platform) 소개 페이지 추가 (#39)
- AI 운영 파트너 서비스 소개 페이지 추가 (`/services/ai-operating-partner`, #46)
- 공개 블로그를 자체 글 관리 기능으로 전환 (#48). 글 주소 서버 처리, RSS, 요청 시 사이트맵 추가 (#49, Cloudflare Pages Functions 첫 도입)
- ARDP 소개 페이지 추가 (#50)
- 관리자 외주 지원 화면: scout 중계 API(`/admin/outsourcing/api`, #54)와 읽기 전용 화면 네 개(`/admin/outsourcing`, #55)
- 수행 사례 페이지 추가 (회사 사례와 대표 경력 구분, #37)
- CI: TypeScript 타입 오류 기준선(`scripts/guards/type-baseline.json`)을 두고 파일별 증가만 차단. 기준선을 올리는 커밋에는 `Type-Baseline-Increase:` 사유 줄이 필요
- CI: `cloudflare-workers/` 변경 시 수동 배포 필요 경고, 운영 Workers 배포본과 main 비교 단계
- `npm run deploy:worker`: 미커밋 변경·origin/main 불일치·미적용 마이그레이션을 막고, 배포 커밋을 `DEPLOY_COMMIT` 변수로 기록
- 비로그인 방문자에게 AI 채팅 로그인 안내 표시
- 다국어 주소 체계: 한국어는 기존 주소 그대로, 영어는 `/en` 접두 아래에 제공. 언어 전환 메뉴가 같은 화면의 다른 언어 주소로 이동. 번역을 마친 경로(`src/lib/locale.ts` 의 `TRANSLATED_PATHS`)에만 hreflang 과 사이트맵 대체 주소를 내보내고, 번역 전 영어 주소는 noindex
- 영어 화면: 홈, 서비스, FDE Platform 소개, 수행 사례(30건), 문의와 공통 머리말·꼬리말. 화면 문구는 한국어 원문을 키로 `src/locales/en/site.json` 에서 찾고(`useSiteText`), 긴 본문은 `fde-platform.en.ts`·`case-studies.en.ts` 에 둠. 서비스 카드·프로젝트·블로그처럼 API 가 내려 주는 내용은 영어 화면에서도 한국어로 보임
- 사이트맵에 수행 사례 목록과 사례별 주소 추가

### Changed
- K-FDE Studio 를 FDE Platform 으로 명칭 변경 (#43)
- 메뉴와 홈을 FDE Platform·AI 운영 파트너 두 축으로 개편 (#47), FDE Platform 페이지 개편 (#50)
- 개인정보처리방침과 이용약관 개정: 회원 가입, 결제, 구독, 뉴스레터, Minu 관련 조항 삭제 (#50)
- 디자인 시스템 규칙을 공개 화면에 적용 (기본 버튼 그라디언트, 큰 버튼은 첫 화면에만 등, #52)
- 구형 Claude 모델 ID 를 Claude 5.5 계열로 교체

### Removed
- WordPress.com 블로그 연동 (#48)
- 화면 언어를 브라우저 설정이 아니라 주소로 정하도록 변경. `<html lang>` 기본값을 `en` 에서 `ko` 로 수정
- canonical 을 화면별 자기 주소로 변경 (종전에는 `index.html` 의 고정 태그 때문에 모든 화면에 홈 주소 canonical 이 함께 남았음)
- AI 채팅 지침의 기술 스택을 Cloudflare Workers·D1·R2·Pages 로 고치고 FDE Platform 소개 추가

### Fixed
- 기본 버튼이 흰 바탕에 흰 글자로 보이던 문제 (`bg-primary` 가 브랜드 색을 덮어씀, #38)
- FDE Platform 공유 이미지가 CDN 캐시에 남은 빈 응답으로 보이던 문제: 이미지 주소에 `?v=2` 추가 (#53)
- AI 채팅이 404 를 내던 문제: Workers 에 `/api/v1/ai` 경로 연결
- PWA 설치 배너가 모바일에서 AI 채팅 버튼과 겹치던 문제

### Security
- AI 호출 비용 상한 (마이그레이션 0014)
  - 허용 모델 밖의 요청은 기본 모델로 바꿈
  - 응답 길이는 2048 토큰으로 제한
  - 사용자별 하루 50회 제한을 D1 원자적 카운터로 강제

---

## [3.2.2] - 2026-01-04 🔄 GitHub Releases 자동 동기화

### ✨ 신규 기능

- **GitHub Releases 자동 동기화 시스템**
  - `/api/v1/changelog-entries` API 엔드포인트 생성
  - `syncGitHubReleases` 함수 분리 (Cron에서 직접 호출)
  - 매시간 Cron 트리거 추가 (`0 * * * *`)
  - StoriesHub 변경사항 섹션 `useChangelog` 훅으로 변경
  - D1 데이터베이스 초기 설정 (projects, changelog_entries)

### 📝 문서

- **배포 방식 문서화**
  - CLAUDE.md에 배포 섹션 추가
  - Cloudflare Pages 자동 배포 명시
  - Vercel 사용 금지 경고 추가

---

## [3.2.1] - 2026-01-01 🔧 대규모 @deprecated Re-export 마이그레이션

### 🔧 리팩토링

- **@deprecated Re-export 대규모 마이그레이션**
  - Hooks re-export 20개 삭제 (108 → 88개)
  - Types re-export 20개 삭제 (51 → 31개)
  - 300개+ 파일 import 경로 직접 경로로 변경
  - useAuth (137 사용처), useToast (23 사용처) 마이그레이션
  - central-hub.types, cms.types, skills.types 등 고사용 타입 마이그레이션

- **Types 폴더 도메인별 재구성** (56개 파일)
  - 8개 하위 폴더: `ai/`, `auth/`, `cms/`, `documents/`, `services/`, `subscription/`, `integrations/`, `shared/`
  - 하위 호환성 re-export 파일 생성 (35개)

- **Hooks 폴더 도메인별 재구성** (106개 파일)
  - 15개 하위 폴더: `ai/`, `auth/`, `analytics/`, `cms/`, `content/`, `documents/`, `integrations/`, `media/`, `newsletter/`, `payments/`, `projects/`, `realtime/`, `services/`, `subscription/`, `teams/`
  - `src/hooks/index.ts` barrel export (178줄)
  - 하위 호환성 re-export 파일 생성 (86개)
  - 서브폴더 내 상대 경로 import → 절대 경로 수정 (45개 파일)

- **AlertCenter 컴포넌트 분리** (1,057줄 → 8개 파일)
  - `src/components/central-hub/alert-center/` 폴더 구조화
  - `types.ts`, `utils.ts`, `AlertCenterSkeleton.tsx`
  - `IssueAlertItem.tsx`, `EventAlertItem.tsx`, `AlertItem.tsx`
  - `AlertGroupComponent.tsx`, `index.tsx`

- **TODO 코드 정리**
  - `isXlsxLoaded()`, `isDocxLoaded()`, `isPptxLoaded()` 함수 구현
  - AIChatWidget 대화 저장 TODO → `@see BL-AI-002` 레퍼런스
  - useMCPPermission 권한 구분 TODO → `@see BL-005` 레퍼런스
  - pdf/generate.ts DOCX→PDF TODO → `@limitation` 문서화

### 📝 문서

- Re-export 파일에 `@deprecated` 주석으로 새 경로 안내

---

## [3.2.0] - 2025-12-31 📊 D1 모니터링 대시보드

### ✨ 신규 기능

- **D1 성능 모니터링 대시보드** (Phase 13)
  - 개요 탭: 테이블 목록, 행 수, 데이터베이스 상태
  - 성능 탭: 쿼리 통계, 시계열 차트, 슬로우 쿼리 목록
  - 쿼리 탭: 읽기 전용 SQL 실행 및 결과 표시
  - Recharts 동적 import로 번들 최적화
  - KV 기반 24시간 시계열 데이터 저장
  - 슬로우 쿼리 (100ms+) 자동 추적

### 🔧 리팩토링

- **A2UI Form 훅 분리**: Fast Refresh 경고 해결
  - `useA2UIForm.ts` 파일 분리
  - `A2UIFormContext.tsx`는 Provider/Context만 유지

### 🔒 보안

- **npm audit 취약점 수정**: 3 high → 0
  - qs, body-parser, express 업데이트

### 🧪 테스트

- **useConversationManager 테스트 수정**
  - URL 인코딩 (`%3A`) 반영

---

## [3.1.0] - 2025-12-31 🤖 A2UI 시스템 완성

### ✨ 신규 기능

- **A2UI (Agent-to-UI) 시스템**
  - Phase 1: 코어 렌더러 구현
  - Phase 2: 사이드 패널 구현
  - 25+ 컴포넌트 카탈로그
  - 스트리밍 UI: StreamingText, StreamingIndicator
- **AI 채팅 위젯 A2UI 통합**
  - Feature Flag: VITE_FEATURE_TOOL_USE

### 🧪 테스트

- A2UI 유닛 테스트 71개
- useMinuSSO 훅 유닛 테스트 20개

---

## [3.0.1] - 2025-12-30 🚀 성능 및 접근성 개선

### ♿ 접근성 (Accessibility)

- **Lighthouse 접근성 100% 달성**
- 15개 UI 컴포넌트에 aria-hidden, aria-label 추가
- 한글 스크린리더 텍스트 적용
- dialog, select, pagination, sheet, accordion 등 개선

### ⚡ 성능 (Performance)

- **폰트 비동기 로드**: Pretendard, JetBrains Mono preload + onload
  - 렌더 차단 2147ms → 0ms
- **이미지 WebP 변환**: 로고 파일 68KB 절약
  - logo-full: 76KB → 51KB (32% 감소)
  - logo-symbol: 29KB → 14KB (53% 감소)
  - logo-grayscale: 68KB → 40KB (42% 감소)

### 🧪 테스트

- **Minu SSO E2E 테스트**: 27개 테스트 케이스 추가
  - PKCE OAuth 플로우
  - 토큰 갱신/로그아웃
  - 세션 관리, 에러 처리
  - 구독 통합 테스트

### 🔒 보안

- **npm audit 취약점 수정**: 6개 → 4개
  - esbuild 0.25.0 override 적용

---

## [3.0.0] - 2025-12-29 🎉 Cloudflare 전환 완료

### 🚀 Major Release: Cloudflare 인프라 전환 완료

**Supabase → Cloudflare 완전 마이그레이션 완료!**

v2.40.x 시리즈를 통해 진행된 Cloudflare Workers 전환 작업이 완료되어 v3.0.0 메이저 버전을 릴리스합니다.

#### 🏗️ 인프라 변경 요약

| 항목 | Before (v2.x) | After (v3.0) |
|------|---------------|--------------|
| **Backend** | Supabase Edge Functions | Cloudflare Workers (Hono) |
| **Database** | Supabase PostgreSQL | Cloudflare D1 (SQLite) |
| **Storage** | Supabase Storage | Cloudflare R2 |
| **Cache** | - | Cloudflare KV |
| **Realtime** | Supabase Realtime | Durable Objects |
| **Vector DB** | - | Cloudflare Vectorize |
| **Hosting** | Vercel | Cloudflare Pages |

#### 📊 마이그레이션 성과

| 항목 | 수치 |
|------|------|
| Workers API 핸들러 | 31개 |
| D1 테이블 | 80개 |
| 삭제된 Supabase 코드 | 480+ 파일, 120,000+ 줄 |
| Worker 크기 | 562.63 KiB (gzip 101.78 KiB) |

#### ✅ 완료된 마이그레이션 Phase

| Phase | 내용 | 핸들러 |
|-------|------|--------|
| 1-2 | 기본 API, Users, Sessions, Teams | 8개 |
| 3 | OAuth 2.0, 토스페이먼츠 결제 | 5개 |
| 4 | RAG 검색, R2 스토리지 | 2개 |
| 5-6 | Auth, Realtime WebSocket | 2개 |
| 7 | MCP Auth/Events/Router/Sync | 4개 |
| 8 | Minu SSO OAuth/Token/Webhook | 3개 |
| 9 | Cron 정기결제 처리 | 1개 |
| 10 | Profile Sync | 1개 |
| 11 | Claude AI Chat/Vision | 1개 |
| 12 | Webhook/Newsletter/GitHub/Recap | 4개 |

#### 🎯 주요 이점

- **성능 향상**: Edge 네트워크 기반 글로벌 저지연
- **비용 절감**: 서버리스 아키텍처로 운영 비용 최적화
- **확장성**: Cloudflare 글로벌 인프라 활용
- **통합 관리**: 단일 플랫폼에서 모든 인프라 관리

#### 📦 정리된 레거시

| 버전 | 작업 내용 | 파일 수 |
|------|----------|---------|
| v2.40.5 | Edge Function 코드 제거 | 5개 |
| v2.40.6 | 테스트 파일 마이그레이션 | 44개 |
| v2.40.7 | 스크립트/마이그레이션 삭제 | 250개 |
| v2.40.8 | 문서 파일 삭제 | 175개 |
| v2.40.9 | npm scripts 정리 | 11개 |

**Supabase 프로젝트 삭제 완료** ✅

---

## [2.40.9] - 2025-12-29 (Supabase 마이그레이션 완전 정리)

### 🧹 Phase 9: 최종 정리 및 검증

Supabase 마이그레이션 완료 후 orphaned scripts 제거 및 최종 검증.

#### 제거된 npm scripts (11개)

| 스크립트 | 사유 |
|---------|------|
| `generate:screenshots` | scripts/testing 폴더 삭제됨 |
| `check:rls` | scripts/db 폴더 삭제됨 |
| `fix:rls` | scripts/db 폴더 삭제됨 |
| `migrate:r2` | scripts/migrate-to-r2.ts 삭제됨 |
| `migrate:r2:dry` | scripts/migrate-to-r2.ts 삭제됨 |
| `migrate:d1:extract` | scripts/migrate-to-d1.ts 삭제됨 |
| `migrate:d1:execute` | scripts/d1-execute.ts 삭제됨 |
| `migrate:d1:all` | scripts/d1-execute.ts 삭제됨 |
| `migrate:supabase-to-d1` | scripts/migrate-supabase-to-d1.ts 삭제됨 |
| `migrate:supabase-to-d1:dry` | scripts/migrate-supabase-to-d1.ts 삭제됨 |
| `migrate:supabase-to-d1:table` | scripts/migrate-supabase-to-d1.ts 삭제됨 |

#### 최종 검증 결과

| 검증 항목 | 결과 |
|----------|------|
| `@supabase/supabase-js` import | 0개 ✅ |
| `supabase.(from\|rpc\|auth\|storage)(` 호출 | 0개 ✅ |
| `/functions/v1/` URL | 0개 ✅ |
| 빌드 | 성공 ✅ |
| 린트 | 0 에러 ✅ |
| 테스트 (샘플 82개) | 통과 ✅ |

---

## [2.40.0] ~ [2.40.8]

v2.40.x 시리즈의 상세 변경 내역은 v3.0.0 섹션에 통합되었습니다.

---

## [2.38.0] ~ [2.36.0]

12월 중순 버전 상세 내역은 [2025년 12월 초 아카이브](../archive/changelog-2025-december-early.md)를 참조하세요.

---

## 📁 이전 버전 아카이브

이전 버전의 변경 내역은 아카이브로 이동되었습니다.

- **[2025년 12월 초 아카이브](../archive/changelog-2025-december-early.md)** - v2.24.0 ~ v2.35.0
- **[2025년 11월 아카이브](../archive/changelog-2025-november.md)** - v2.0.0 ~ v2.23.0

---

## Version Format

```text
MAJOR.MINOR.PATCH

MAJOR: Phase 완료, Breaking Changes (2.0.0, 3.0.0...)
MINOR: 주요 기능 추가 (1.1.0, 1.2.0...)
PATCH: 버그 수정, 문서 업데이트 (1.0.1, 1.0.2...)
```

---

## Related Documents

- [Roadmap](./roadmap.md) - 프로젝트 로드맵
- [CLAUDE.md](../../CLAUDE.md) - 프로젝트 메인 문서
