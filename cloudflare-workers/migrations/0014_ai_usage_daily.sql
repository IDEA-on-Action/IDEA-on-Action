-- =============================================================================
-- 0014: AI 호출 하루 횟수 (ai_usage_daily)
-- 사용자별 하루 AI 호출 수를 원자적으로 센다. KV 는 읽기와 쓰기 사이에 다른 요청이
-- 끼어들 수 있어 동시 요청으로 하루 한도를 넘길 수 있었다(2026-12-02 보안 검토).
-- day 는 KST 날짜(YYYY-MM-DD). 오래된 행은 지워도 동작에 영향이 없다.
-- 적용은 사람이 실행한다:
--   npx wrangler d1 migrations apply idea-on-action-db --remote
-- =============================================================================

CREATE TABLE IF NOT EXISTS ai_usage_daily (
  user_id TEXT NOT NULL,
  day TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, day)
);
