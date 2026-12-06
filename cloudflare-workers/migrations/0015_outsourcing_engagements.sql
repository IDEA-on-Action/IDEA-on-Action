-- =============================================================================
-- 0015: 외주 수주 건 대장 (outsourcing_engagements)
-- 수주한 뒤의 관리(계약 구간, 납품 상태, 사례 공개 동의, 운영 제안, 수행 사례 연결)를 적는다.
-- 설계: IOA-DES-006 4절. 화면은 /admin/outsourcing/engagements, API 는 Pages Functions 다.
-- 고객사 실명, 담당자 연락처, 계약 금액, 제안서 본문은 이 표에 적지 않는다.
-- 적용은 사람이 실행한다:
--   npx wrangler d1 execute idea-on-action-db --remote --file=migrations/0015_outsourcing_engagements.sql
-- =============================================================================

CREATE TABLE IF NOT EXISTS outsourcing_engagements (
  id TEXT PRIMARY KEY,
  -- 들어온 경로
  source TEXT NOT NULL CHECK (source IN ('wishket', 'kmong', 'direct', 'other')),
  -- scout 건 식별자. 직접 문의처럼 scout 에 없는 건은 비운다
  scout_gid TEXT,
  -- 사내용 건 이름. 고객 실명 대신 코드명을 쓴다
  title_internal TEXT NOT NULL,
  -- 플랫폼에 공고가 등록된 날(YYYY-MM-DD). 직거래 제한 종료일 계산에 쓴다
  posted_on TEXT,
  contract_from TEXT,
  contract_to TEXT,
  -- in_progress: 진행, delivered: 납품, accepted: 검수 완료
  delivery_status TEXT NOT NULL DEFAULT 'in_progress' CHECK (delivery_status IN ('in_progress', 'delivered', 'accepted')),
  -- none: 없음, requested: 요청함, written: 서면으로 받음
  consent_status TEXT NOT NULL DEFAULT 'none' CHECK (consent_status IN ('none', 'requested', 'written')),
  consent_on TEXT,
  consent_doc_no TEXT,
  -- none: 미제안, offered: 제안함, accepted: 수락, declined: 거절
  ops_offer_status TEXT NOT NULL DEFAULT 'none' CHECK (ops_offer_status IN ('none', 'offered', 'accepted', 'declined')),
  ops_offer_on TEXT,
  -- in_platform: 플랫폼 안에서 진행, platform_consent: 플랫폼 사전 동의 받음, direct: 직접 계약
  ops_offer_route TEXT CHECK (ops_offer_route IS NULL OR ops_offer_route IN ('in_platform', 'platform_consent', 'direct')),
  -- 연결한 수행 사례 주소(/cases/{case_slug}). 서면 동의를 받은 건만 적는다
  case_slug TEXT,
  note TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK (case_slug IS NULL OR consent_status = 'written')
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_outsourcing_engagements_gid ON outsourcing_engagements(scout_gid) WHERE scout_gid IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_outsourcing_engagements_created ON outsourcing_engagements(created_at);
