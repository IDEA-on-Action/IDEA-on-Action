// 수주 건 대장 API (IOA-DES-006 2절 5번, 4절).
// 경로: /admin/outsourcing/api/engagements. 자료는 홈페이지 D1(`idea-on-action-db`)의 `outsourcing_engagements` 표에 둔다.
// scout-worker 를 부르지 않는다. 인증은 중계 API 와 같이 Cloudflare Access 토큰을 직접 검증한다.
// 응답은 중계 API 와 같은 형식(api_version, outcome)을 써서 화면이 한 가지 방식으로 읽는다.

import { API_VERSION } from "./contract";
import { verifyAccess } from "./access";
import type { AccessDeps, AccessEnv } from "./access";
import { checkEngagement } from "./engagement-rules";
import type { Engagement, EngagementInput } from "./engagement-rules";

/** D1 가운데 이 파일이 쓰는 부분 */
export interface D1Stmt {
  bind(...values: unknown[]): D1Stmt;
  all<T = unknown>(): Promise<{ results: T[] }>;
  first<T = unknown>(): Promise<T | null>;
  run(): Promise<{ meta: { changes: number } }>;
}
export interface D1Like {
  prepare(sql: string): D1Stmt;
}

export interface EngagementsEnv extends AccessEnv {
  /** Pages 프로젝트 설정의 D1 바인딩(idea-on-action-db). 없으면 503 으로 닫는다 */
  DB?: D1Like;
  /** 값을 넣으면 그 이메일만 대장을 쓴다. 비우면 Access 정책을 통과한 계정이 쓴다 */
  OUTSOURCING_OWNER_EMAIL?: string;
}

export interface EngagementsDeps extends AccessDeps {
  randomUUID: () => string;
}

export const ENGAGEMENTS_PATH = "/engagements";
const LIST_MAX = 500;
const ID_RE = /^[A-Za-z0-9-]{1,64}$/;

const HEADERS: Record<string, string> = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
  "referrer-policy": "no-referrer",
};

function errorResponse(status: number, error: string, reqId?: string): Response {
  const body: Record<string, string> = { error };
  if (reqId) body.reqId = reqId;
  return new Response(JSON.stringify(body), { status, headers: HEADERS });
}

function result(body: Record<string, unknown>, reqId: string): Response {
  return new Response(JSON.stringify({ api_version: API_VERSION, ...body }), { status: 200, headers: { ...HEADERS, "x-req-id": reqId } });
}

const rejected = (reason: string, message: string, reqId: string) => result({ outcome: "rejected", reason, message }, reqId);

function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  return !!origin && origin === new URL(req.url).origin;
}

const COLUMNS: readonly (keyof EngagementInput)[] = [
  "source",
  "scout_gid",
  "title_internal",
  "posted_on",
  "contract_from",
  "contract_to",
  "delivery_status",
  "consent_status",
  "consent_on",
  "consent_doc_no",
  "ops_offer_status",
  "ops_offer_on",
  "ops_offer_route",
  "case_slug",
  "note",
];

async function gidTaken(db: D1Like, gid: string | null, exceptId?: string): Promise<boolean> {
  if (!gid) return false;
  const row = await db.prepare("SELECT id FROM outsourcing_engagements WHERE scout_gid = ?").bind(gid).first<{ id: string }>();
  return !!row && row.id !== exceptId;
}

/** `path` 는 접두 경로를 뗀 나머지다(`/engagements` 또는 `/engagements/{id}`) */
export async function handleEngagements(req: Request, path: string, env: EngagementsEnv, deps: EngagementsDeps): Promise<Response> {
  const method = req.method.toUpperCase();

  // 1. 인증. 이 단계 전에는 D1 을 부르지 않는다
  const auth = await verifyAccess(req, env, deps);
  if (!auth.ok) return errorResponse(auth.status, auth.code);
  const owner = env.OUTSOURCING_OWNER_EMAIL?.trim().toLowerCase();
  if (owner && auth.email.toLowerCase() !== owner) return errorResponse(403, "not_owner");

  const mutating = method !== "GET" && method !== "HEAD";
  if (mutating && !sameOrigin(req)) return errorResponse(403, "origin_mismatch");

  const reqId = deps.randomUUID();
  const db = env.DB;
  if (!db) return errorResponse(503, "engagements_db_missing", reqId);

  const rest = path.replace(/\/+$/, "").slice(ENGAGEMENTS_PATH.length);
  const id = rest.startsWith("/") ? rest.slice(1) : "";
  if (rest !== "" && (!id || !ID_RE.test(id))) return errorResponse(404, "not_found", reqId);

  const allow = id ? "PUT" : "GET, POST";
  if (!(id ? method === "PUT" : method === "GET" || method === "HEAD" || method === "POST")) {
    const res = errorResponse(405, "method_not_allowed", reqId);
    res.headers.set("allow", allow);
    return res;
  }

  try {
    if (!mutating) {
      const { results } = await db.prepare(`SELECT * FROM outsourcing_engagements ORDER BY created_at DESC, id LIMIT ${LIST_MAX}`).all<Engagement>();
      return result({ outcome: "ok", data: { items: results } }, reqId);
    }

    let body: unknown;
    try {
      body = JSON.parse(await req.text());
    } catch {
      return errorResponse(400, "bad_request", reqId);
    }
    const checked = checkEngagement(body);
    if (!checked.ok) return rejected(checked.reason, checked.message, reqId);
    const v = checked.value;
    const now = new Date(deps.now()).toISOString();

    if (!id) {
      if (await gidTaken(db, v.scout_gid)) return rejected("duplicate_gid", "이 지원 건은 이미 수주 건으로 등록되어 있습니다.", reqId);
      const newId = deps.randomUUID();
      await db
        .prepare(`INSERT INTO outsourcing_engagements (id, ${COLUMNS.join(", ")}, created_at, updated_at) VALUES (?, ${COLUMNS.map(() => "?").join(", ")}, ?, ?)`)
        .bind(newId, ...COLUMNS.map((c) => v[c]), now, now)
        .run();
      const item: Engagement = { id: newId, ...v, created_at: now, updated_at: now };
      return result({ outcome: "ok", data: { item } }, reqId);
    }

    // 수정은 화면이 읽은 시각(baseUpdatedAt)이 지금 값과 같을 때만 반영한다
    const base = (body as { baseUpdatedAt?: unknown }).baseUpdatedAt;
    if (typeof base !== "string" || base.length === 0 || base.length > 40) return errorResponse(400, "bad_request", reqId);
    if (await gidTaken(db, v.scout_gid, id)) return rejected("duplicate_gid", "이 지원 건은 다른 수주 건에 이미 연결되어 있습니다.", reqId);
    const done = await db
      .prepare(`UPDATE outsourcing_engagements SET ${COLUMNS.map((c) => `${c} = ?`).join(", ")}, updated_at = ? WHERE id = ? AND updated_at = ?`)
      .bind(...COLUMNS.map((c) => v[c]), now, id, base)
      .run();
    if (done.meta.changes === 0) {
      const cur = await db.prepare("SELECT id FROM outsourcing_engagements WHERE id = ?").bind(id).first<{ id: string }>();
      if (!cur) return errorResponse(404, "not_found", reqId);
      return rejected("stale", "그 사이 다른 곳에서 이 건이 수정되었습니다. 다시 읽은 뒤 고쳐 주세요.", reqId);
    }
    const item = await db.prepare("SELECT * FROM outsourcing_engagements WHERE id = ?").bind(id).first<Engagement>();
    return result({ outcome: "ok", data: { item } }, reqId);
  } catch {
    // 표가 아직 없거나(마이그레이션 미적용) D1 오류다. 건 자료를 본문에 싣지 않는다
    return errorResponse(500, "engagements_db_error", reqId);
  }
}
