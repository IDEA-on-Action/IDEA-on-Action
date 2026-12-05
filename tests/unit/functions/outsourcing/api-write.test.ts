// ②·③ 경로 시험 (Design Ref: §4.1 · §4.2 · §6 · §7 · §8.2 #4·#8, G4 · G9).
// 경로마다 같은 네 축을 본다: 위임(인자 그대로) · 형식 오류 400(워커 미호출) · Origin 403 · 구 워커 502.

import { test, beforeEach } from "vitest";
import assert from "node:assert/strict";
import { createHandler } from "./_handler";
import type { Env } from "./_handler";
import { _resetJwksCache } from "../../../../functions/_shared/outsourcing/access";
import type { ScoutBinding } from "../../../../functions/_shared/outsourcing/api";
import { AUD, KID, NOW_MS, OWNER, TEAM, baseClaims, jwksFetch, makeKeyPair, signJwt } from "./_jwt";
import { ALL_METHODS, fakeScout } from "./_scout";
import type { Call } from "./_scout";

const main = await makeKeyPair();
const TOKEN = await signJwt(main.privateKey, baseClaims());
const HOST = "https://console.ideaonaction.ai";
const SHA = "a".repeat(64);
const SEEN = "2026-10-31 23:10:05";

beforeEach(() => _resetJwksCache());

let seq = 0;
function handler() {
  const ff = jwksFetch([{ kid: KID, jwk: main.publicJwk }]);
  return createHandler({ fetch: ff.fetch, now: () => NOW_MS, randomUUID: () => `req-${++seq}` });
}
function envWith(scout: ScoutBinding): Env {
  return { ACCESS_TEAM_DOMAIN: TEAM, ACCESS_AUD: AUD, SCOUT: scout, ASSETS: { fetch: async () => new Response("") } };
}
function send(method: string, path: string, body?: unknown, headers: Record<string, string> = {}): Request {
  const h: Record<string, string> = { "cf-access-jwt-assertion": TOKEN, ...headers };
  if (method !== "GET" && !("origin" in headers)) h.origin = HOST;
  return new Request(HOST + path, {
    method,
    headers: h,
    body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
  });
}
const callsOf = (calls: Call[], m: string) => calls.filter((c) => c.method === m);
const nonCv = (calls: Call[]) => calls.filter((c) => c.method !== "contractVersion");

/** 경로별 정상 요청 · 기대 위임 · 형식 오류 본문 */
interface Case {
  name: string;
  rpc: (typeof ALL_METHODS)[number];
  method: "GET" | "POST" | "PUT";
  path: string;
  body?: unknown;
  /** RPC 에 넘어가야 할 actor 뒤 인자 */
  expectArgs: unknown[];
  bad: { path?: string; body?: unknown; why: string }[];
}

const CASES: Case[] = [
  {
    name: "결과 기록",
    rpc: "recordStages",
    method: "POST",
    path: "/api/stages",
    body: { entries: [{ gid: "159311", stage: "viewed" }, { gid: "159285", stage: "meeting", observedAt: "2026-10-30T01:00:00Z", note: "전화 옴" }] },
    expectArgs: [[{ gid: "159311", stage: "viewed" }, { gid: "159285", stage: "meeting", observedAt: "2026-10-30T01:00:00Z", note: "전화 옴" }]],
    bad: [
      { body: { entries: [] }, why: "빈 배열" },
      { body: { entries: Array.from({ length: 51 }, () => ({ gid: "1", stage: "viewed" })) }, why: "51건" },
      { body: { entries: [{ gid: "1", stage: "won" }] }, why: "모르는 단계" },
      { body: { entries: [{ gid: "../x", stage: "viewed" }] }, why: "gid 형식" },
      { body: { entries: [{ gid: "1", stage: "viewed", note: "x".repeat(501) }] }, why: "note 501자" },
      { body: { entries: [{ gid: "1", stage: "viewed", observedAt: 12 }] }, why: "observedAt 숫자" },
      { body: "{not json", why: "JSON 아님" },
    ],
  },
  {
    name: "건수 표",
    rpc: "stageCounts",
    method: "GET",
    path: "/api/counts?period=month&channel=wishket",
    expectArgs: [{ period: "month", channel: "wishket" }],
    bad: [
      { path: "/api/counts", why: "period 없음" },
      { path: "/api/counts?period=year", why: "period 값" },
      { path: "/api/counts?period=week&channel=WISH%20KET", why: "channel 형식" },
      { path: "/api/counts?period=week&from=yesterday", why: "from 형식" },
    ],
  },
  {
    name: "통합 이력",
    rpc: "audit",
    method: "GET",
    path: "/api/items/159311/audit",
    expectArgs: ["159311"],
    bad: [{ path: "/api/items/%E0%A4%A/audit", why: "깨진 퍼센트 인코딩" }],
  },
  {
    name: "초안 저장",
    rpc: "saveDraft",
    method: "PUT",
    path: "/api/items/159311/draft",
    body: { body: "새 초안", baseHash: SHA },
    expectArgs: ["159311", "새 초안", SHA],
    bad: [
      { body: { body: 1, baseHash: SHA }, why: "body 숫자" },
      { body: { body: "x", baseHash: "abc" }, why: "baseHash 형식" },
      { body: { body: "x" }, why: "baseHash 없음" },
    ],
  },
  {
    name: "재생성",
    rpc: "regenerate",
    method: "POST",
    path: "/api/items/159311/regenerate",
    expectArgs: ["159311"],
    bad: [{ path: "/api/items/-bad/regenerate", why: "gid 첫 글자" }],
  },
  {
    name: "금액",
    rpc: "setAmount",
    method: "POST",
    path: "/api/items/159311/amount",
    body: { won: 3000000 },
    expectArgs: ["159311", 3000000],
    bad: [
      { body: { won: "3000000" }, why: "문자열" },
      { body: { won: 1.5 }, why: "소수" },
      { body: { won: 0 }, why: "0" },
      { body: {}, why: "없음" },
    ],
  },
  {
    name: "승인(미승인 건)",
    rpc: "approve",
    method: "POST",
    path: "/api/items/159311/approve",
    body: { baseDraftSha: SHA, seenApprovedAt: null },
    expectArgs: ["159311", { baseDraftSha: SHA, seenApprovedAt: null }],
    bad: [
      { body: { baseDraftSha: SHA }, why: "seenApprovedAt 칸 없음" },
      { body: { baseDraftSha: "zz", seenApprovedAt: null }, why: "sha 형식" },
      { body: { baseDraftSha: SHA, seenApprovedAt: 5 }, why: "seenApprovedAt 숫자" },
      { body: { baseDraftSha: SHA, seenApprovedAt: null, won: -1 }, why: "won 음수" },
    ],
  },
  {
    name: "확정",
    rpc: "confirm",
    method: "POST",
    path: "/api/items/159311/confirm",
    body: { seenApprovedAt: SEEN },
    expectArgs: ["159311", { seenApprovedAt: SEEN }],
    bad: [
      { body: {}, why: "없음" },
      { body: { seenApprovedAt: null }, why: "null" },
      { body: { seenApprovedAt: "" }, why: "빈 문자열" },
    ],
  },
  {
    name: "취소",
    rpc: "cancel",
    method: "POST",
    path: "/api/items/159311/cancel",
    body: { seenApprovedAt: SEEN },
    expectArgs: ["159311", { seenApprovedAt: SEEN }],
    bad: [{ body: { seenApprovedAt: null }, why: "null" }],
  },
];

for (const c of CASES) {
  test(`${c.name}: ${c.method} ${c.path.split("?")[0]} → ${c.rpc} 위임, actor 는 JWT`, async () => {
    const { scout, calls } = fakeScout();
    const res = await handler().fetch(send(c.method, c.path, c.body), envWith(scout));
    assert.equal(res.status, 200);
    assert.deepEqual(nonCv(calls).map((x) => x.method), [c.rpc]);
    const [actor, ...rest] = callsOf(calls, c.rpc)[0]!.args as [Record<string, unknown>, ...unknown[]];
    assert.equal(actor.email, OWNER);
    assert.deepEqual(Object.keys(actor).sort(), ["email", "reqId"]);
    assert.deepEqual(rest, c.expectArgs);
  });

  for (const b of c.bad) {
    test(`${c.name}: 형식 오류(${b.why}) → 400, 워커 미호출`, async () => {
      const { scout, calls } = fakeScout();
      const res = await handler().fetch(send(c.method, b.path ?? c.path, b.body ?? c.body), envWith(scout));
      assert.equal(res.status, 400);
      assert.equal(calls.length, 0);
    });
  }

  if (c.method !== "GET") {
    test(`${c.name}: Origin 불일치 → 403, 워커 미호출`, async () => {
      const { scout, calls } = fakeScout();
      const res = await handler().fetch(send(c.method, c.path, c.body, { origin: "https://evil.example.com" }), envWith(scout));
      assert.equal(res.status, 403);
      assert.equal(calls.length, 0);
    });
  }

  test(`${c.name}: 구 워커(methods 에 ${c.rpc} 없음) → 502, 메서드 미호출`, async () => {
    const { scout, calls } = fakeScout({
      contractVersion: async () => ({ api_version: 1, methods: ALL_METHODS.filter((m) => m !== c.rpc) }),
    });
    const res = await handler().fetch(send(c.method, c.path, c.body), envWith(scout));
    assert.equal(res.status, 502);
    assert.match(await res.text(), /worker_unavailable/);
    assert.equal(callsOf(calls, c.rpc).length, 0);
  });

  test(`${c.name}: 바인딩에 메서드가 없으면(목록은 알려도) 502`, async () => {
    const { scout } = fakeScout({ [c.rpc]: undefined } as Partial<Record<keyof ScoutBinding, unknown>>);
    const res = await handler().fetch(send(c.method, c.path, c.body), envWith(scout));
    assert.equal(res.status, 502);
  });
}

test("승인: seenApprovedAt 문자열과 won 을 그대로 넘긴다(가공 없음)", async () => {
  const { scout, calls } = fakeScout();
  const body = { baseDraftSha: SHA, seenApprovedAt: SEEN, won: 2500000 };
  const res = await handler().fetch(send("POST", "/api/items/159311/approve", body), envWith(scout));
  assert.equal(res.status, 200);
  assert.deepEqual(callsOf(calls, "approve")[0]!.args[2], body);
});

test("승인: 본문·헤더의 email·actor·reqId 는 무시되고 opts 에도 섞이지 않는다", async () => {
  const { scout, calls } = fakeScout();
  const body = {
    baseDraftSha: SHA,
    seenApprovedAt: null,
    email: "attacker@example.com",
    actor: { email: "attacker@example.com", reqId: "forged" },
    reqId: "forged",
    forceLocal: true,
  };
  await handler().fetch(send("POST", "/api/items/159311/approve", body, { "x-actor": "attacker@example.com" }), envWith(scout));
  const [actor, , opts] = callsOf(calls, "approve")[0]!.args as [Record<string, unknown>, string, Record<string, unknown>];
  assert.equal(actor.email, OWNER);
  assert.notEqual(actor.reqId, "forged");
  assert.deepEqual(Object.keys(opts).sort(), ["baseDraftSha", "seenApprovedAt"]);
});

test("결과 기록: 항목의 여분 필드(source·actor)는 넘기지 않는다", async () => {
  const { scout, calls } = fakeScout();
  await handler().fetch(
    send("POST", "/api/stages", { entries: [{ gid: "159311", stage: "done", source: "auto", actor: "attacker@example.com" }], email: "attacker@example.com" }),
    envWith(scout),
  );
  const [actor, entries] = callsOf(calls, "recordStages")[0]!.args as [Record<string, unknown>, unknown];
  assert.equal(actor.email, OWNER);
  assert.deepEqual(entries, [{ gid: "159311", stage: "done" }]);
});

test("업무 거절·unknown 은 200 으로 본문 그대로", async () => {
  const row = { approved_at: SEEN, confirmed_at: null, prepared_at: null, submit_attempted_at: null, applied: 0, route: "remote", remote_status: null, remote_instance_id: null };
  for (const r of [
    { api_version: 1, outcome: "rejected", reason: "stale_view", gid: "159311", row, message: "화면을 연 뒤 승인 상태가 바뀌었습니다." },
    { api_version: 1, outcome: "unknown", reason: "exception", gid: "159311", row, messages: ["승인을 기록했습니다."] },
  ]) {
    const { scout } = fakeScout({ approve: async () => r });
    const res = await handler().fetch(send("POST", "/api/items/159311/approve", { baseDraftSha: SHA, seenApprovedAt: SEEN }), envWith(scout));
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), r);
  }
});

test("health 는 워커가 알린 methods 를 그대로 돌려준다(화면의 쓰기 버튼 판정 근거)", async () => {
  const { scout } = fakeScout({ contractVersion: async () => ({ api_version: 1, methods: ["contractVersion", "listItems", 7] }) });
  const res = await handler().fetch(send("GET", "/api/health"), envWith(scout));
  assert.deepEqual(await res.json(), { api_version: 1, methods: ["contractVersion", "listItems"] });
});

test("쓰기 경로에 GET → 405, 워커 미호출", async () => {
  const { scout, calls } = fakeScout();
  const res = await handler().fetch(send("GET", "/api/items/159311/approve"), envWith(scout));
  assert.equal(res.status, 405);
  assert.equal(res.headers.get("allow"), "POST");
  assert.equal(calls.length, 0);
});

test("초안 저장에 POST → 405(PUT 만)", async () => {
  const { scout, calls } = fakeScout();
  const res = await handler().fetch(send("POST", "/api/items/159311/draft", { body: "x", baseHash: SHA }), envWith(scout));
  assert.equal(res.status, 405);
  assert.equal(calls.length, 0);
});
