-- =============================================================================
-- 0016: authorization_codes 에 nonce 열 추가 (이슈 #70)
-- OpenID Connect 의 nonce 를 인가 코드와 함께 저장했다가 ID 토큰에 그대로 넣는다.
-- 운영 표에 이 열이 없어 인가 코드 저장(/oauth/authorize)이 항상 실패했다.
-- 기존 행에는 영향이 없다(NULL 로 채워진다).
-- 적용은 사람이 실행한다. Workers 를 배포하기 전에 먼저 적용한다:
--   (cloudflare-workers 에서) npx wrangler d1 migrations apply idea-on-action-db --remote
-- 적용 뒤 운영 표 구조 복사본을 갱신한다: (저장소 루트에서) npm run schema:snapshot
-- =============================================================================

ALTER TABLE authorization_codes ADD COLUMN nonce TEXT;
