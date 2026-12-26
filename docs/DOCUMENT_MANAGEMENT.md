# 문서와 DB 마이그레이션 관리 규칙

문서를 어디에 두고 언제 옮기거나 지우는지, D1 마이그레이션 파일을 어떻게 다루는지 정한 문서입니다.

## 1. 문서 위치

| 위치 | 두는 문서 |
|---|---|
| 저장소 루트 | `AGENTS.md`, `CLAUDE.md`, `README.md`, `constitution.md`, `project-todo.md` 다섯 개만 둡니다. |
| `spec/`, `plan/` | 진행 중인 작업의 명세와 설계를 작업 이름 폴더에 둡니다. |
| `docs/guides/` | 지금 시스템의 설정과 운영 방법을 설명하는 가이드를 둡니다. |
| `docs/project/` | 로드맵, 변경 로그, 버전 기록을 둡니다. |
| `docs/troubleshooting/` | 버그 수정 기록을 둡니다. |
| `docs/archive/` | 끝난 작업의 명세·계획·작업 문서와 과거 기록을 둡니다. |

문서 목록은 [INDEX.md](INDEX.md) 에 있습니다. 문서를 더하거나 옮기면 그 목록도 함께 고칩니다.

## 2. 원칙

1. **정보는 한 곳에만 적습니다.** 같은 내용이 필요한 다른 문서에서는 링크로 가리킵니다.
2. **현행 폴더에는 지금 시스템을 설명하는 문서만 둡니다.** 문서가 설명하는 코드나 설정이 저장소에서 사라지면 그 문서도 같은 PR 에서 지우거나 `docs/archive/` 로 옮깁니다.
3. **끝난 작업의 `spec/`, `plan/` 폴더는 `docs/archive/` 로 옮깁니다.** 옮긴 문서는 고치지 않습니다.
4. **다시 쓸 일이 없는 문서는 지웁니다.** 지운 파일의 목록은 PR 본문에 남깁니다. 내용은 git 이력에서 되살릴 수 있습니다.
5. **링크는 상대 경로로 적습니다.** 현행 문서의 상대 링크가 깨지면 CI 의 문서 링크 검사(`npm run check:doc-links`)가 실패합니다. `docs/archive/` 는 검사 대상이 아닙니다.

## 3. 파일 이름

- 문서 파일 이름은 kebab-case 로 짓습니다(예: `deployment-guide.md`).
- 날짜가 들어가는 기록은 이름 끝에 `YYYY-MM-DD` 를 붙입니다.
- 날짜와 시각은 KST 기준으로 적습니다.

## 4. 문서 생명주기

| 상황 | 처리 |
|---|---|
| 새 작업을 시작합니다 | `spec/<작업>/`, `plan/<작업>/` 에 명세와 설계를 만듭니다. |
| 작업이 끝났습니다 | 폴더를 `docs/archive/spec/`, `docs/archive/plan/` 으로 옮깁니다. |
| `project-todo.md` 의 완료 내역이 쌓였습니다 | `docs/archive/completed-todos-<버전 범위>.md` 로 옮깁니다. |
| `docs/project/changelog.md` 가 1,000줄을 넘었습니다 | 이전 버전을 `docs/archive/changelog-YYYY-MM.md` 로 옮깁니다. |
| 가이드가 설명하는 코드를 지웠습니다 | 가이드를 지우거나 `docs/archive/` 로 옮깁니다. |

## 5. D1 마이그레이션

데이터베이스는 Cloudflare D1(SQLite)입니다.

- 마이그레이션 파일은 `cloudflare-workers/migrations/` 에 둡니다. 이름은 `NNNN_설명.sql` 형식이고 번호는 이어서 붙입니다(예: `0017_oauth_consents.sql`).
- 운영 DB 에는 `cd cloudflare-workers && npx wrangler d1 migrations apply <DB 이름> --remote` 로 적용합니다. 적용하지 않은 마이그레이션이 있으면 `npm run deploy:worker` 가 배포를 멈춥니다.
- `wrangler d1 execute --command` 로 직접 적용한 변경은 적용 기록에 남지 않습니다. 급하게 직접 적용했다면 같은 내용을 마이그레이션 파일로 만들고 기록을 맞춥니다.
- 운영 DB 의 표 구조는 마이그레이션 파일과 다를 수 있습니다. 쿼리를 쓸 때는 운영 표 구조의 복사본(`cloudflare-workers/test/fixtures/prod-schema.json`)을 기준으로 삼고, 복사본은 `npm run schema:snapshot` 으로 갱신합니다.
- 표를 지우거나 열을 지우는 변경은 되돌릴 수 없으므로 사람이 판단해서 직접 실행합니다.

## 6. 문서를 고친 뒤 확인할 것

- [ ] [INDEX.md](INDEX.md) 에 새 문서를 올렸거나 옮긴 경로를 고쳤습니다.
- [ ] `npm run check:doc-links` 가 통과합니다.
- [ ] 비밀값(키, 토큰, 비밀번호)과 운영 계정 정보를 적지 않았습니다.
