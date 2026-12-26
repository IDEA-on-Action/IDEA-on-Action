# 시스템 정리 점검 결과와 요구사항

> 저장소 전체를 점검해 정리 대상을 뽑고, 무엇을 얼마나 줄일지 요구사항으로 정한 문서

**작성일**: 2026-12-25
**상태**: 완료 (설계대로 0~6단계 실행 끝, 2026-12-26)
**우선순위**: P2
**설계 문서**: [plan/system-cleanup/implementation-strategy.md](../../plan/system-cleanup/implementation-strategy.md)

---

## 1. 결론

저장소에는 지금 쓰이는 코드보다 과거 구조의 흔적이 더 많이 남아 있습니다. Supabase와 Vercel을 쓰던 때의 문서·테스트·설정, 닫은 기능(구독 결제, 팀, AI 채팅)의 잔재, 어디에서도 실행하지 않는 E2E 테스트가 대부분입니다.

먼저 처리할 것은 공개 저장소에 노출된 계정 정보입니다. 이 저장소는 공개(PUBLIC) 상태입니다. 운영 DB에 살아 있는 테스트 계정의 비밀번호로 보이는 값이 테스트 파일에 적혀 있습니다. 나머지 정리는 위험이 낮은 것부터 여섯 단계로 나눠 진행합니다.

## 2. 점검 방법

2026-12-25에 main(`5fe1f52`)을 대상으로 측정했습니다. 코드는 고치지 않았습니다.

| 축 | 방법 |
|---|---|
| 규모 | `git ls-files` 기준 폴더별 파일 수와 줄 수 |
| 미사용 코드·의존성 | knip 5(읽기 전용). Workers와 mcp-server는 knip이 진입점을 몰라 전부 미사용으로 보고하므로, 진입점부터 import를 따라가는 방식으로 따로 계산 |
| 타입 오류 | `scripts/guards/type-baseline.json` 의 파일별 건수 |
| API 사용 여부 | Workers 진입점에 등록된 경로별로 `src/`·`functions/` 의 참조 파일 수를 집계 (문자열 검색이라 근삿값) |
| 테스트 | CI 워크플로가 실행하는 명령, 폴더별 spec 수와 마지막 변경일 |
| 문서 | 폴더별 파일 수, 2026-11-01 이후 변경 파일 수, 색인 문서의 상대 링크 존재 여부 |
| 노출 정보 | 추적 파일 전체의 비밀값 패턴 검색, env 파일 3종의 이력, 문서에 적힌 계정의 운영 DB 존재 여부 |

측정하지 못한 것도 있습니다. env 파일 이외 파일의 과거 커밋 전체는 비밀값 검사를 하지 않았고, 테스트 파일에 적힌 비밀번호가 운영 계정의 실제 비밀번호와 같은지도 확인하지 않았습니다(로그인을 시도하지 않음).

## 3. 점검 결과

### 3.1 규모

추적 파일은 1,126개입니다.

| 영역 | 파일 수 | 비고 |
|---|---:|---|
| `src/` | 355 | components 24,338줄, pages 16,393줄, hooks 11,345줄, types 8,761줄 |
| `tests/` | 167 | E2E spec 70개, 단위 테스트 78개 파일(19,466줄) |
| `docs/` | 152 | guides 96, archive 31 |
| `cloudflare-workers/` | 110 | 소스 67개, 핸들러 15,925줄 |
| `spec/` `plan/` `tasks/` | 144 | 56 + 45 + 43 |
| `scripts/` | 43 | |
| `mcp-server/` | 32 | 2025-12-28 이후 변경 없음 |
| 루트 | 31 | 설정 파일 위주 |

### 3.2 공개 저장소에 노출된 정보

| 항목 | 상태 | 판단 |
|---|---|---|
| `tests/e2e/sandbox/oauth.spec.ts` 의 테스트 계정과 비밀번호 | 그 계정이 운영 DB에 활성 상태로 있음(관리자 권한 없음, 마지막 로그인 2025-12-27) | 비밀번호 일치 여부는 미확인. 일치한다고 가정하고 조치해야 함 |
| `docs/payments/test-account-info.md` 의 심사용 계정과 비밀번호 | 그 계정은 운영 DB에 없음 | 지금은 쓸 수 없는 값. 파일은 삭제 대상 |
| 그 밖에 비밀번호 리터럴이 있는 파일 12개 | 문서 7, 테스트 4, 스크립트 1. 나머지 계정 22개는 운영 DB에 없음 | 삭제하거나 환경 변수로 바꿀 대상 |
| 루트 `.env` 가 git에 추적됨 | 키는 `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` 두 개. 공개용(anon) 키이고 그 Supabase 호스트는 DNS에서 해석되지 않음 | 유출 조치는 필요 없음. 추적 해제 대상 |
| `.env.example`, 문서의 API 키 형태 값 | 전부 자리표시자 | 조치 없음 |

### 3.3 과거 인프라의 흔적 (Supabase, Vercel)

- archive를 뺀 문서 가운데 Supabase를 언급하는 파일이 171개, Edge Function 91개, RLS 114개, Vercel 40개입니다.
- `src/` 에 Supabase를 언급하는 파일이 52개 남아 있습니다(hooks 28, components 8, lib 6, types 4, pages 4 등). Supabase를 import 하거나 호출하는 파일은 0개라서, 남은 것은 주석과 이름입니다.
- `docs/DOCUMENT_MANAGEMENT.md` 자체가 `supabase/migrations/` 를 공식 마이그레이션 위치로 적고 있습니다.
- 루트 `d1-migrations/`(7개)는 Workers의 `cloudflare-workers/migrations/`(17개)와 별개로 남아 있고, 어느 wrangler 설정도 가리키지 않습니다.
- `scripts/deploy/generate-rss.ts` 는 설치돼 있지 않은 `@supabase/supabase-js` 를 import 합니다.

### 3.4 쓰이지 않는 코드

| 대상 | 수치 | 비고 |
|---|---|---|
| Workers 미도달 소스 | 5개, 1,462줄 | `middleware/rls-guard.ts`(852줄), `realtime/room.ts`(322줄), `handlers/api/health.ts`(175줄), `lib/mcp/error-codes.ts`, `middleware/index.ts` |
| mcp-server 미도달 소스 | 3개, 82줄 | 폴더별 `index.ts` |
| `scripts/` 중 어디에서도 부르지 않는 파일 | 12개 안팎 | `fix-test-imports.cjs`, `fix-all-test-imports.cjs`, `generate-api-docs.ts`, `generate-payment-ppt.ts`, `capture-payment-flow.ts`, `gh_project_import.sh`, `analytics/` 3개, `deploy/` 2개 등 |
| `src/` 미사용 파일 | 2개 | `App.css`, `components/ai/PromptTemplateSelector.tsx` |
| 미사용 export와 type | 706건 | `src/types` 323, `src/components` 122, `src/lib` 107, `src/hooks` 93 |
| 깨진 import | 9건 | 없는 타입 파일을 가리킴(`@/types/audit.types`, `@/types/cms-lab.types`, `./skills.types` 등) |
| 미사용 의존성 | 운영 23개, 개발 5개 | 토스 SDK 3종, `openai`, `resend`, `react-email`, `jose`, `otpauth`, `qrcode`, `docx`, `pdf-lib`, `@dnd-kit` 3종, `@octokit/rest`, `@giscus/react` 등 |
| 루트 잔재 | 6종 | `bun.lockb`(2025-10-12 이후 변경 없음, npm과 이중), `repomix.config.json`, `stagewise.json`, `.snapshots/`, `.agent/`, `playwright.config.sandbox.ts` |

`functions/` 의 파일 두 개도 knip이 미사용으로 보고했습니다. 다만 Pages Functions는 파일 위치가 곧 경로라서 오탐입니다.

### 3.5 테스트

- CI는 단위 테스트와 Workers 테스트만 실행합니다. **E2E spec 70개는 어디에서도 실행되지 않습니다.**
- E2E 폴더 15개 중 11개가 2025년에 마지막으로 바뀌었습니다. `subscription`, `billing`, `minu`, `ai` 처럼 지금 화면이 없는 기능을 대상으로 하는 폴더가 포함돼 있고, Supabase 주소를 가로채는 spec이 11개입니다.
- 건너뛰는 테스트가 단위 테스트에 22건(12개 파일), E2E에 22건(12개 파일) 있습니다.

### 3.6 화면 코드

- 타입 오류 기준선은 86개 파일 207건입니다. 관리자 영역이 89건(`src/pages/admin` 56, `src/components/admin` 33)으로 가장 많고, 그다음이 블로그 편집 15, AI 프롬프트 템플릿 26(`PromptTemplateSelector` 14, `usePromptTemplates` 12)입니다.
- 관리자 화면 파일 46개 중 서버 기능이 없어 "준비 중"으로 막아 둔 화면이 있습니다(#84).
- AI 프롬프트 템플릿은 화면에서 쓰이지 않습니다. AI 채팅 화면은 2026-12-05(#47)에 빠졌습니다.

### 3.7 Workers API

- 진입점에 경로 48개가 등록돼 있고, 그중 17개는 화면 코드에서 참조하는 파일이 없습니다.
  - 외부에서 부르는 것이 정상인 경로: `/cron/*` 2개, `/webhooks`, `/minu/*` 3개, `/mcp/*` 4개, `/oauth/token`, `/oauth/revoke`
  - 쓰는 곳을 확인해야 하는 경로: `/api/v1/changelog-entries`, `/auth/2fa`, `/notifications/email`, `/notifications/newsletter`, `/notifications/slack`
- `/api/v1/ai`, `/ai` 는 호출하는 화면이 없습니다. 2026-12-25 직접 호출로 동작은 확인했습니다.
- 닫은 구독 결제 핸들러(`handlers/payments/subscription`)가 진입점에 계속 등록돼 있습니다.
- `mcp-server/` 는 Supabase를 전제로 한 코드가 10개 파일에 남아 있고 1년 가까이 변경이 없습니다.

### 3.8 문서

| 폴더 | 파일 수 | 2026-11-01 이후 변경 |
|---|---:|---:|
| `docs/guides/` | 96 | 17 |
| `spec/` | 56 | 4 |
| `plan/` | 45 | 3 |
| `tasks/` | 43 | 0 |
| `docs/archive/` | 31 | 0 |
| `docs/api/` | 9 | 0 |

- 색인 문서의 상대 링크가 깨져 있습니다. `docs/README.md` 34개 중 12개, `docs/INDEX.md` 33개 중 6개, `README.md` 12개 중 3개입니다.
- 토스 결제 심사 자료가 `docs/payments/` 와 `docs/guides/toss-payments/` 에 나뉘어 있고, 같은 pptx·pdf가 양쪽에 들어 있습니다(합계 약 12MB, LFS 대상).
- `project-todo.md` 는 318줄 대부분이 2025년 완료 내역입니다.

## 4. 요구사항

| ID | 요구사항 | 완료 기준 |
|---|---|---|
| SC-1 | 공개 저장소에 계정 비밀번호가 남지 않는다 | 비밀번호 리터럴 검색 0건, 노출된 운영 계정의 비밀번호 변경 또는 비활성화, 이력 전체 비밀값 검사 1회 수행 |
| SC-2 | 쓰이지 않는 파일과 설정이 없다 | 3.4의 미도달·미호출 파일과 루트 잔재 0건, `.env` 추적 해제 |
| SC-3 | 설치된 의존성은 모두 쓰인다 | knip 미사용 의존성 0건(오탐은 설정에 사유와 함께 등록), 빌드와 테스트 통과 |
| SC-4 | 남아 있는 테스트는 모두 실행된다 | E2E는 현행 화면 대상만 남기고 CI에서 실행, 건너뛰는 테스트는 사유가 있는 것만 남김 |
| SC-5 | 화면 코드에 깨진 참조가 없다 | 깨진 import 0건, 타입 오류 기준선 207건에서 100건 이하, 미사용 export 706건에서 200건 이하 |
| SC-6 | Workers에는 쓰이는 경로만 등록돼 있다 | 닫은 핸들러 등록 해제, 쓰는 곳이 없는 경로는 삭제하거나 용도를 주석으로 명시 |
| SC-7 | 문서는 지금 시스템을 설명한다 | 현행 문서에 Supabase·Vercel 전제 서술 0건, 색인 링크 깨짐 0건, 과거 문서는 archive로 이동 |
| SC-8 | 정리 상태가 유지된다 | knip과 링크 검사를 CI에 넣어 새 미사용 코드와 깨진 링크를 차단 |

## 5. 범위 밖

- 기능 추가와 화면 개편
- 큰 핸들러를 나누는 구조 변경(`handlers/ai/claude.ts` 919줄 등). 정리로 줄어든 뒤에 따로 판단합니다.
- 결제·구독·OAuth 동작 변경. 이 영역은 파일을 지우는 것도 방향을 먼저 확인한 뒤에 합니다.
- git 이력에서 값을 지우는 작업(이력 재작성과 강제 push). 되돌릴 수 없는 작업이라 필요하면 사람이 직접 합니다.
