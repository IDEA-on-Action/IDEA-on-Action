// 외주 지원 화면의 API 호출. scout-console `src/web/api.ts` 에서 옮겼다.
// 주소는 홈페이지 Pages Functions 중계 경로다(functions/admin/outsourcing/api).
// HTTP 상태는 인증·바인딩 실패에만 쓰이고, 업무 거절은 200 + outcome:'rejected' 로 온다.
// api_version 이 없는 응답은 계약을 모르는 응답이라 실패로 본다.

import { API_VERSION } from "./contract";
export const API_BASE = "/admin/outsourcing/api";

import type { AuditEntry, CountsData, CountsQuery, ItemDetail, ListData, ListFilter, RecordStagesData, Result, StageEntry } from "./contract";

export type ApiState<T> =
  | { kind: "ok"; result: Result<T> }
  /** outcome 이 ok 가 아닌 계약 응답(rejected·accepted·deferred·unknown·error). 본문 그대로 화면에 보인다 */
  | { kind: "outcome"; result: Result<T> }
  | { kind: "unavailable" } // 502 worker_unavailable
  | { kind: "auth"; status: number; code: string } // 403·503
  | { kind: "error"; message: string };

export async function call<T>(path: string, init?: RequestInit): Promise<ApiState<T>> {
  let res: Response;
  try {
    res = await fetch(path, { credentials: "same-origin", cache: "no-store", ...init });
  } catch {
    return { kind: "error", message: "서버에 연결하지 못했습니다. 로그인이 만료됐으면 페이지를 새로 열어 다시 로그인해 주세요." };
  }
  if (res.status === 502) return { kind: "unavailable" };
  if (res.status === 403 || res.status === 503) {
    let code = "";
    try {
      code = String(((await res.json()) as { error?: unknown }).error ?? "");
    } catch {
      // Access 가 앞에서 막으면 JSON 이 아닌 로그인 페이지가 올 수 있다
    }
    return { kind: "auth", status: res.status, code };
  }
  if (!res.ok) return { kind: "error", message: `요청이 실패했습니다(HTTP ${res.status}).` };
  let body: unknown;
  try {
    body = await res.json();
  } catch {
    return { kind: "error", message: "응답을 읽지 못했습니다." };
  }
  const r = body as Result<T>;
  if (!r || typeof r !== "object" || r.api_version !== API_VERSION) return { kind: "unavailable" };
  if (r.outcome === "ok") return { kind: "ok", result: r };
  return { kind: "outcome", result: r };
}

export function listItems(f: Omit<ListFilter, "view"> & { view: ListFilter["view"] }): Promise<ApiState<ListData>> {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(f)) {
    if (v !== undefined && v !== null && v !== "") q.set(k, String(v));
  }
  return call<ListData>(`${API_BASE}/items?${q.toString()}`);
}

export function getItem(gid: string): Promise<ApiState<ItemDetail>> {
  return call<ItemDetail>(`${API_BASE}/items/${encodeURIComponent(gid)}`);
}

export function recordUsage(via: "link" | "direct"): Promise<ApiState<undefined>> {
  return call<undefined>(`${API_BASE}/usage`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ via }),
  });
}

export interface Health {
  api_version: number;
  methods: string[];
}

/** health 는 Result 형식이 아니라 contractVersion 결과 그대로다 */
export async function health(): Promise<{ kind: "ok"; health: Health } | { kind: "unavailable" } | { kind: "auth"; status: number } | { kind: "error" }> {
  try {
    const res = await fetch(`${API_BASE}/health`, { credentials: "same-origin", cache: "no-store" });
    if (res.status === 502) return { kind: "unavailable" };
    if (res.status === 403 || res.status === 503) return { kind: "auth", status: res.status };
    if (!res.ok) return { kind: "error" };
    const b = (await res.json()) as Health;
    if (b?.api_version !== API_VERSION || !Array.isArray(b.methods)) return { kind: "unavailable" };
    return { kind: "ok", health: b };
  } catch {
    return { kind: "error" };
  }
}

const itemBase = (gid: string) => `${API_BASE}/items/${encodeURIComponent(gid)}`;

export const getAudit = (gid: string) => call<AuditEntry[]>(`${itemBase(gid)}/audit`);
export const getCounts = (q: CountsQuery) => {
  const p = new URLSearchParams({ period: q.period });
  if (q.channel) p.set("channel", q.channel);
  return call<CountsData>(`${API_BASE}/counts?${p.toString()}`);
};

// 쓰기. 판정(쓰기 스위치, 채널 정책, 기준값 대조)은 scout-worker 가 한다. 화면은 본 값(초안 해시, 승인 시각)을 함께 보낸다.
// 자동 재시도는 하지 않는다. 결과를 알 수 없으면 화면이 그 사실을 보여 주고 사람이 다시 읽는다.
const jsonInit = (method: "POST" | "PUT", body?: unknown): RequestInit => ({
  method,
  headers: { "content-type": "application/json" },
  body: JSON.stringify(body ?? {}),
});

export const recordStages = (entries: StageEntry[]) => call<RecordStagesData>(`${API_BASE}/stages`, jsonInit("POST", { entries }));
export const saveDraft = (gid: string, body: string, baseHash: string) =>
  call<{ draft_sha: string; draft_issues: string }>(`${itemBase(gid)}/draft`, jsonInit("PUT", { body, baseHash }));
export const regenerate = (gid: string) => call<undefined>(`${itemBase(gid)}/regenerate`, jsonInit("POST"));
export const setAmount = (gid: string, won: number) => call<undefined>(`${itemBase(gid)}/amount`, jsonInit("POST", { won }));
export const approve = (gid: string, body: { baseDraftSha: string; seenApprovedAt: string | null; won?: number }) =>
  call<undefined>(`${itemBase(gid)}/approve`, jsonInit("POST", body));
export const confirm = (gid: string, seenApprovedAt: string) => call<undefined>(`${itemBase(gid)}/confirm`, jsonInit("POST", { seenApprovedAt }));
export const cancel = (gid: string, seenApprovedAt: string) => call<undefined>(`${itemBase(gid)}/cancel`, jsonInit("POST", { seenApprovedAt }));
