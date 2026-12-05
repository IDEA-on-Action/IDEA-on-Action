// 출처: scout-console `src/worker/api.ts` (홈페이지 이전, IOA-DES-006). 경로 접두는 handler.ts 가 `/api` 로 바꿔서 넘긴다.
// /api/* 처리 (Design Ref: §4.1 · §4.2 · §6 · §7).
// 콘솔 Worker 는 상태를 두지 않는다. 인증 → Origin 확인 → 경로·입력 검증 → 워커 계약 확인 → RPC 위임만 한다(§1.1, §9.2).
// 비가역 가드(쓰기 스위치·채널 정책·기준값 대조·CAS)는 전부 워커 한 곳에 있다. 여기서는 형식만 보고 판정을 되풀이하지 않는다.

import { API_VERSION, STAGE_KEYS } from "./contract";
import type { Actor, ConsoleApiSurface, CountsQuery, Lane, ListFilter, Result, Stage, StageEntry, StageKey } from "./contract";
import { verifyAccess } from "./access";
import type { AccessDeps, AccessEnv } from "./access";

export type MethodName = keyof ConsoleApiSurface;

/**
 * 콘솔이 부르는 ConsoleApi 표면. 계약 타입(ConsoleApiSurface)과 같은 인자지만 구 워커(메서드 없음)를
 * 표현할 수 있게 전부 선택 속성으로 둔다(G9). 반환값은 검증 전이라 unknown 이다.
 */
export type ScoutBinding = {
  [K in MethodName]?: (...args: Parameters<ConsoleApiSurface[K]>) => Promise<unknown>;
};

export interface ApiEnv extends AccessEnv {
  SCOUT: ScoutBinding;
}

export interface ApiDeps extends AccessDeps {
  randomUUID: () => string;
}

const STAGES: readonly Stage[] = [
  "result",
  "applied",
  "submitting",
  "submit_unknown",
  "approved_open",
  "approved_closed",
  "draft",
  "collected",
];
const LANES: readonly Lane[] = ["L1", "L2", "L3", "L4", "L5", "L6", "L7", "L8"];
/** gid 는 위시켓 원 번호이거나 "{channel}:{rawId}" 다(워커 channels/id.ts) */
const GID_RE = /^[A-Za-z0-9][A-Za-z0-9:_-]{0,79}$/;
/** 워커 sha256Hex 는 16진 소문자 64자다 */
const SHA_RE = /^[0-9a-f]{64}$/;
const LIMIT_MAX = 200;
/** 워커 recordStages 상한(stages.ts MAX_ENTRIES)과 note 저장 길이(500자) */
const STAGES_MAX = 50;
const NOTE_MAX = 500;
/** 형식 검사용 상한. 초안 길이의 업무 한도(20,000자, too_long)는 워커가 판정하고 문구를 돌려준다 */
const BODY_HARD_MAX = 200_000;
/** 시각 문자열(ISO 또는 D1 'YYYY-MM-DD HH:MM:SS'). 값은 해석하지 않고 그대로 넘긴다 */
const AT_MAX = 40;

const SECURITY_HEADERS: Record<string, string> = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
  "referrer-policy": "no-referrer",
};

/** 오류 응답은 코드와 reqId 만 싣는다. Design Ref: §6.1 - 403·503·502 본문에 건 데이터가 없어야 한다 */
function errorResponse(status: number, error: string, reqId?: string): Response {
  const body: Record<string, string> = { error };
  if (reqId) body.reqId = reqId;
  return new Response(JSON.stringify(body), { status, headers: SECURITY_HEADERS });
}

function okResponse(result: unknown, reqId: string): Response {
  return new Response(JSON.stringify(result), { status: 200, headers: { ...SECURITY_HEADERS, "x-req-id": reqId } });
}

/** Design Ref: §6.2 - api_version 이 없으면 계약을 모르는 응답이다. 성공으로 다루지 않는다 */
function hasApiVersion(v: unknown): v is Result<unknown> {
  return !!v && typeof v === "object" && (v as { api_version?: unknown }).api_version === API_VERSION;
}

class WorkerUnavailable extends Error {}

/** Design Ref: G9 · §6 - RPC 가 던지면(바인딩 오류·구 워커의 없는 메서드) 502 worker_unavailable */
async function callRpc<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch {
    throw new WorkerUnavailable("rpc threw");
  }
}

async function checkContract(scout: ScoutBinding): Promise<{ api_version: number; methods: string[] }> {
  if (typeof scout.contractVersion !== "function") throw new WorkerUnavailable("contractVersion missing");
  const cv = await callRpc(() => scout.contractVersion!());
  if (!hasApiVersion(cv)) throw new WorkerUnavailable("api_version missing");
  const methods = (cv as { methods?: unknown }).methods;
  return { api_version: API_VERSION, methods: Array.isArray(methods) ? methods.filter((m): m is string => typeof m === "string") : [] };
}

// ---------- 입력 검증(형식만). 실패하면 null → 400, 워커를 부르지 않는다 ----------

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const isAt = (v: unknown): v is string => typeof v === "string" && v.length > 0 && v.length <= AT_MAX;
const isWon = (v: unknown): v is number => typeof v === "number" && Number.isSafeInteger(v) && v > 0;

function parseListFilter(q: URLSearchParams): ListFilter | null {
  const view = q.get("view") ?? "action";
  if (view !== "action" && view !== "board") return null;
  const filter: ListFilter = { view };
  const channel = q.get("channel");
  if (channel) {
    if (!/^[a-z]{1,20}$/.test(channel)) return null;
    filter.channel = channel;
  }
  const grade = q.get("grade");
  if (grade) {
    if (grade.length > 20) return null;
    filter.grade = grade;
  }
  const minScore = q.get("minScore");
  if (minScore) {
    const n = Number(minScore);
    if (!Number.isFinite(n)) return null;
    filter.minScore = n;
  }
  const stage = q.get("stage");
  if (stage) {
    if (!(STAGES as readonly string[]).includes(stage)) return null;
    filter.stage = stage as Stage;
  }
  const lane = q.get("lane");
  if (lane) {
    if (!(LANES as readonly string[]).includes(lane)) return null;
    filter.lane = lane as Lane;
  }
  const cursor = q.get("cursor");
  if (cursor) {
    if (cursor.length > 200) return null;
    filter.cursor = cursor;
  }
  const limit = q.get("limit");
  if (limit) {
    const n = Number(limit);
    if (!Number.isInteger(n) || n < 1) return null;
    filter.limit = Math.min(n, LIMIT_MAX);
  }
  return filter;
}

function parseCountsQuery(q: URLSearchParams): CountsQuery | null {
  const period = q.get("period");
  if (period !== "week" && period !== "month") return null;
  const out: CountsQuery = { period };
  const channel = q.get("channel");
  if (channel) {
    if (!/^[a-z]{1,20}$/.test(channel)) return null;
    out.channel = channel;
  }
  // from·to 는 D1 applied_at 과 문자열 비교된다. 날짜 또는 'YYYY-MM-DD HH:MM:SS' 만 받는다
  for (const k of ["from", "to"] as const) {
    const v = q.get(k);
    if (v) {
      if (!/^\d{4}-\d{2}-\d{2}( \d{2}:\d{2}:\d{2})?$/.test(v)) return null;
      out[k] = v;
    }
  }
  return out;
}

/** Design Ref: §4.2 recordStages - entries 1~50. 본문에서는 이 칸들만 골라 새 객체를 만든다(다른 필드는 버린다) */
function parseStages(body: unknown): StageEntry[] | null {
  if (!isObj(body) || !Array.isArray(body.entries)) return null;
  const list = body.entries;
  if (list.length < 1 || list.length > STAGES_MAX) return null;
  const out: StageEntry[] = [];
  for (const e of list) {
    if (!isObj(e)) return null;
    if (typeof e.gid !== "string" || !GID_RE.test(e.gid)) return null;
    if (typeof e.stage !== "string" || !(STAGE_KEYS as readonly string[]).includes(e.stage)) return null;
    const entry: StageEntry = { gid: e.gid, stage: e.stage as StageKey };
    if (e.observedAt !== undefined) {
      if (!isAt(e.observedAt)) return null;
      entry.observedAt = e.observedAt;
    }
    if (e.note !== undefined) {
      if (typeof e.note !== "string" || e.note.length > NOTE_MAX) return null;
      entry.note = e.note;
    }
    out.push(entry);
  }
  return out;
}

/** Origin 이 요청 호스트와 같은가. Origin 이 없으면 거부한다(Design Ref: §7 - POST/PUT Origin 일치) */
function sameOrigin(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  return origin === new URL(req.url).origin;
}

async function readJson(req: Request): Promise<{ ok: true; body: unknown } | { ok: false }> {
  try {
    const text = await req.text();
    return { ok: true, body: text === "" ? undefined : JSON.parse(text) };
  } catch {
    return { ok: false };
  }
}

// ---------- 경로 표 ----------

/** 검증을 통과한 호출. method 는 RPC 이름, invoke 는 actor 를 받아 워커를 부른다 */
interface Call {
  method: MethodName;
  invoke: (scout: ScoutBinding, actor: Actor) => Promise<unknown> | undefined;
}

type Parsed = Call | "bad_request" | "health";

interface RouteDef {
  /** 허용 HTTP 메서드 */
  http: "GET" | "POST" | "PUT";
  match: RegExp;
  parse: (m: RegExpExecArray, url: URL, body: unknown) => Parsed;
}

/** 경로의 gid 조각을 풀고 형식을 본다 */
function gidOf(raw: string): string | null {
  try {
    const g = decodeURIComponent(raw);
    return GID_RE.test(g) ? g : null;
  } catch {
    return null;
  }
}

function withGid(m: RegExpExecArray, f: (gid: string) => Parsed): Parsed {
  const gid = gidOf(m[1]!);
  return gid === null ? "bad_request" : f(gid);
}

const ROUTES: RouteDef[] = [
  { http: "GET", match: /^\/api\/health$/, parse: () => "health" },
  {
    http: "GET",
    match: /^\/api\/items$/,
    parse: (_m, url) => {
      const f = parseListFilter(url.searchParams);
      return f ? { method: "listItems", invoke: (s, a) => s.listItems?.(a, f) } : "bad_request";
    },
  },
  {
    http: "POST",
    match: /^\/api\/usage$/,
    parse: (_m, _u, body) => {
      // Design Ref: §7 - 본문에서는 via 만 읽는다. email·actor 같은 필드가 있어도 버린다
      const via = isObj(body) ? body.via : undefined;
      if (via !== "link" && via !== "direct") return "bad_request";
      return { method: "recordUsage", invoke: (s, a) => s.recordUsage?.({ ...a, via }, via) };
    },
  },
  {
    http: "POST",
    match: /^\/api\/stages$/,
    parse: (_m, _u, body) => {
      const entries = parseStages(body);
      return entries ? { method: "recordStages", invoke: (s, a) => s.recordStages?.(a, entries) } : "bad_request";
    },
  },
  {
    http: "GET",
    match: /^\/api\/counts$/,
    parse: (_m, url) => {
      const q = parseCountsQuery(url.searchParams);
      return q ? { method: "stageCounts", invoke: (s, a) => s.stageCounts?.(a, q) } : "bad_request";
    },
  },
  {
    http: "GET",
    match: /^\/api\/items\/([^/]+)$/,
    parse: (m) => withGid(m, (gid) => ({ method: "getItem", invoke: (s, a) => s.getItem?.(a, gid) })),
  },
  {
    http: "GET",
    match: /^\/api\/items\/([^/]+)\/audit$/,
    parse: (m) => withGid(m, (gid) => ({ method: "audit", invoke: (s, a) => s.audit?.(a, gid) })),
  },
  {
    http: "PUT",
    match: /^\/api\/items\/([^/]+)\/draft$/,
    parse: (m, _u, body) =>
      withGid(m, (gid) => {
        if (!isObj(body) || typeof body.body !== "string" || body.body.length > BODY_HARD_MAX) return "bad_request";
        if (typeof body.baseHash !== "string" || !SHA_RE.test(body.baseHash)) return "bad_request";
        const text = body.body;
        const baseHash = body.baseHash;
        return { method: "saveDraft", invoke: (s, a) => s.saveDraft?.(a, gid, text, baseHash) };
      }),
  },
  {
    http: "POST",
    match: /^\/api\/items\/([^/]+)\/regenerate$/,
    parse: (m) => withGid(m, (gid) => ({ method: "regenerate", invoke: (s, a) => s.regenerate?.(a, gid) })),
  },
  {
    http: "POST",
    match: /^\/api\/items\/([^/]+)\/amount$/,
    parse: (m, _u, body) =>
      withGid(m, (gid) => {
        if (!isObj(body) || !isWon(body.won)) return "bad_request";
        const won = body.won;
        return { method: "setAmount", invoke: (s, a) => s.setAmount?.(a, gid, won) };
      }),
  },
  {
    http: "POST",
    match: /^\/api\/items\/([^/]+)\/approve$/,
    parse: (m, _u, body) =>
      withGid(m, (gid) => {
        if (!isObj(body)) return "bad_request";
        if (typeof body.baseDraftSha !== "string" || !SHA_RE.test(body.baseDraftSha)) return "bad_request";
        // Design Ref: G4 - seenApprovedAt 은 화면이 본 approved_at 이다. 미승인이면 null 이고, 칸 자체가 빠지면 400 이다
        //   (빠진 것을 null 로 채우면 「미승인을 보고 승인했다」 로 위장된다)
        if (!("seenApprovedAt" in body)) return "bad_request";
        const seen = body.seenApprovedAt;
        if (seen !== null && !isAt(seen)) return "bad_request";
        if (body.won !== undefined && !isWon(body.won)) return "bad_request";
        const opts: { baseDraftSha: string; seenApprovedAt: string | null; won?: number } = {
          baseDraftSha: body.baseDraftSha,
          seenApprovedAt: seen,
        };
        if (body.won !== undefined) opts.won = body.won;
        return { method: "approve", invoke: (s, a) => s.approve?.(a, gid, opts) };
      }),
  },
  {
    http: "POST",
    match: /^\/api\/items\/([^/]+)\/(confirm|cancel)$/,
    parse: (m, _u, body) =>
      withGid(m, (gid) => {
        if (!isObj(body) || !isAt(body.seenApprovedAt)) return "bad_request";
        const opts = { seenApprovedAt: body.seenApprovedAt };
        return m[2] === "confirm"
          ? { method: "confirm", invoke: (s, a) => s.confirm?.(a, gid, opts) }
          : { method: "cancel", invoke: (s, a) => s.cancel?.(a, gid, opts) };
      }),
  },
];

export async function handleApi(req: Request, env: ApiEnv, deps: ApiDeps): Promise<Response> {
  const url = new URL(req.url);
  const method = req.method.toUpperCase();

  // 1. 인증. 이 단계 전에는 바인딩을 한 번도 부르지 않는다
  const auth = await verifyAccess(req, env, deps);
  if (!auth.ok) return errorResponse(auth.status, auth.code);

  // 2. 상태를 바꾸는 메서드는 Origin 일치가 먼저다(CSRF)
  const mutating = method !== "GET" && method !== "HEAD";
  if (mutating && !sameOrigin(req)) return errorResponse(403, "origin_mismatch");

  const reqId = deps.randomUUID();
  // Design Ref: §7 - actor 는 JWT 의 email 과 서버가 만든 reqId 로만 짓는다. 브라우저 헤더(x-actor 등)·본문은 읽지 않는다
  const actor: Actor = { email: auth.email, reqId };

  // 3. 경로 매칭. 매칭되지 않으면 워커를 부르지 않는다
  const path = url.pathname.replace(/\/+$/, "") || "/";
  let found: { def: RouteDef; m: RegExpExecArray } | null = null;
  const allowed: string[] = [];
  for (const def of ROUTES) {
    const m = def.match.exec(path);
    if (!m) continue;
    allowed.push(def.http);
    if (def.http === method || (def.http === "GET" && method === "HEAD")) {
      found = { def, m };
      break;
    }
  }
  if (!found) {
    if (allowed.length === 0) return errorResponse(404, "not_found", reqId);
    const res = errorResponse(405, "method_not_allowed", reqId);
    res.headers.set("allow", [...new Set(allowed)].join(", "));
    return res;
  }

  // 4. 입력 검증(워커 호출 전)
  let body: unknown = undefined;
  if (mutating) {
    const r = await readJson(req);
    if (!r.ok) return errorResponse(400, "bad_request", reqId);
    body = r.body;
  }
  const parsed = found.def.parse(found.m, url, body);
  if (parsed === "bad_request") return errorResponse(400, "bad_request", reqId);

  const scout = env.SCOUT;
  try {
    // 5. Design Ref: G9 - 계약 버전을 먼저 확인한다. 구 워커·api_version 누락이면 502
    const cv = await checkContract(scout);
    if (parsed === "health") return okResponse(cv, reqId);

    // 6. 워커가 그 메서드를 알리지 않으면(구 워커) 부르지 않는다. 쓰기 버튼 비활성의 근거와 같은 목록이다
    if (!cv.methods.includes(parsed.method) || typeof scout[parsed.method] !== "function") {
      throw new WorkerUnavailable(`method ${parsed.method} not advertised`);
    }
    const result = await callRpc(async () => parsed.invoke(scout, actor));
    if (!hasApiVersion(result)) throw new WorkerUnavailable("api_version missing");
    // Design Ref: §6.2 - 업무 거절(rejected)·unknown 도 200 으로 그대로 넘긴다. HTTP 상태는 인증·바인딩 실패에만 쓴다
    return okResponse(result, reqId);
  } catch (e) {
    if (e instanceof WorkerUnavailable) return errorResponse(502, "worker_unavailable", reqId);
    return errorResponse(500, "internal_error", reqId);
  }
}
