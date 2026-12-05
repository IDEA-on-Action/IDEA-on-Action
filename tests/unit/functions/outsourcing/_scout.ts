// 시험 공용: 가짜 SCOUT 바인딩. 응답에 눈에 띄는 가짜 건 데이터(SECRET_TITLE)를 넣어,
// 인증·Origin 실패 응답 본문에 그 문자열이 새지 않는지 본문으로 확인할 수 있게 한다.

import type { Actor, ListFilter } from "../../../../functions/_shared/outsourcing/contract";
import type { ScoutBinding } from "../../../../functions/_shared/outsourcing/api";

export const SECRET_TITLE = "비밀건-제목-7f3a9c";
export const SECRET_GID = "159311";

export const ALL_METHODS = [
  "contractVersion", "recordUsage", "listItems", "getItem",
  "recordStages", "stageCounts", "audit",
  "saveDraft", "regenerate", "setAmount", "approve", "confirm", "cancel",
] as const;

export interface Call {
  method: string;
  args: unknown[];
}

export function fakeItem(over: Record<string, unknown> = {}) {
  return {
    gid: SECRET_GID,
    channel: "wishket",
    title: SECRET_TITLE,
    url: "https://www.wishket.com/project/159311/",
    grade: "A",
    total: 82,
    amount: 3000000,
    stage: "approved_open",
    badge: "confirm_wait",
    lanes: ["L1"],
    deadline: "2026-11-02T09:00:00.000Z",
    result: null,
    applied_at: null,
    seen_at: "2026-10-30 01:00:00",
    writable: true,
    ...over,
  };
}

export function fakeScout(over: Partial<Record<keyof ScoutBinding, unknown>> = {}): { scout: ScoutBinding; calls: Call[] } {
  const calls: Call[] = [];
  const scout: Record<string, unknown> = {
    async contractVersion() {
      calls.push({ method: "contractVersion", args: [] });
      return { api_version: 1, methods: [...ALL_METHODS] };
    },
    async recordUsage(actor: Actor, via: string) {
      calls.push({ method: "recordUsage", args: [actor, via] });
      return { api_version: 1, outcome: "ok" };
    },
    async listItems(actor: Actor, filter: ListFilter) {
      calls.push({ method: "listItems", args: [actor, filter] });
      return {
        api_version: 1,
        outcome: "ok",
        data: {
          items: [fakeItem()],
          nextCursor: null,
          laneCounts: { L1: 1, L2: 0, L3: 0, L4: 0, L5: 0, L6: 0, L7: 0, L8: 0 },
          stageCounts: {
            result: 0,
            applied: 0,
            submitting: 0,
            submit_unknown: 0,
            approved_open: 1,
            approved_closed: 0,
            draft: 0,
            collected: 0,
          },
          now: "2026-11-01T00:00:00.000Z",
        },
      };
    },
    async getItem(actor: Actor, gid: string) {
      calls.push({ method: "getItem", args: [actor, gid] });
      return { api_version: 1, outcome: "ok", data: fakeItem({ gid }) };
    },
    async recordStages(actor: Actor, entries: unknown) {
      calls.push({ method: "recordStages", args: [actor, entries] });
      return { api_version: 1, outcome: "ok", data: { written: 1, rejected: [] } };
    },
    async stageCounts(actor: Actor, q: unknown) {
      calls.push({ method: "stageCounts", args: [actor, q] });
      return { api_version: 1, outcome: "ok", data: { rows: [], conversion: [] } };
    },
    async audit(actor: Actor, gid: string) {
      calls.push({ method: "audit", args: [actor, gid] });
      return { api_version: 1, outcome: "ok", gid, data: [] };
    },
    async saveDraft(actor: Actor, gid: string, body: string, baseHash: string) {
      calls.push({ method: "saveDraft", args: [actor, gid, body, baseHash] });
      return { api_version: 1, outcome: "ok", gid, data: { draft_sha: "0".repeat(64), draft_issues: "" } };
    },
    async regenerate(actor: Actor, gid: string) {
      calls.push({ method: "regenerate", args: [actor, gid] });
      return { api_version: 1, outcome: "accepted", reason: "regen_started", gid };
    },
    async setAmount(actor: Actor, gid: string, won: number) {
      calls.push({ method: "setAmount", args: [actor, gid, won] });
      return { api_version: 1, outcome: "accepted", reason: "amount_set", gid };
    },
    async approve(actor: Actor, gid: string, opts: unknown) {
      calls.push({ method: "approve", args: [actor, gid, opts] });
      return { api_version: 1, outcome: "accepted", reason: "remote_started", gid };
    },
    async confirm(actor: Actor, gid: string, opts: unknown) {
      calls.push({ method: "confirm", args: [actor, gid, opts] });
      return { api_version: 1, outcome: "accepted", reason: "confirm_sent", gid };
    },
    async cancel(actor: Actor, gid: string, opts: unknown) {
      calls.push({ method: "cancel", args: [actor, gid, opts] });
      return { api_version: 1, outcome: "accepted", reason: "cancelled", gid };
    },
  };
  for (const [k, v] of Object.entries(over)) {
    if (v === undefined) delete scout[k];
    else scout[k] = v;
  }
  return { scout: scout as ScoutBinding, calls };
}
