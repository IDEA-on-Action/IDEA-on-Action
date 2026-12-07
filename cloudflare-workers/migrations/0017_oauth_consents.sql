-- =============================================================================
-- 0017: OAuth 동의 기억 (oauth_consents)
-- 사용자가 외부 앱(OAuth 클라이언트)에 동의한 스코프를 기억한다. 다음 인가 요청의 스코프가
-- 이 안에 있으면 웹사이트 동의 화면(/oauth/consent)이 묻지 않고 바로 앱으로 돌려보낸다.
-- 사용자가 POST /oauth/revoke/all 로 토큰을 모두 폐기하면 해당 동의도 지운다.
-- 적용은 사람이 실행한다. Workers 를 배포하기 전에 먼저 적용한다:
--   (cloudflare-workers 에서) npx wrangler d1 migrations apply idea-on-action-db --remote
-- 적용 뒤 운영 표 구조 복사본을 갱신한다: (저장소 루트에서) npm run schema:snapshot
-- =============================================================================

CREATE TABLE IF NOT EXISTS oauth_consents (
  user_id TEXT NOT NULL,
  client_id TEXT NOT NULL,
  scope TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, client_id),
  FOREIGN KEY (client_id) REFERENCES oauth_clients(client_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
