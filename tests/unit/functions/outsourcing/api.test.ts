// /api/* 위임·오류 시험 (Design Ref: §4.2 · §6 · §7 · §8.2 #4·#8, G9).

import { test, beforeEach } from "vitest";
import assert from "node:assert/strict";
import { createHandler } from "./_handler";
import type { Env } from "./_handler";
import { _resetJwksCache } from "../../../../functions/_shared/outsourcing/access";
import type { ScoutBinding } from "../../../../functions/_shared/outsourcing/api";
import { AUD, KID, NOW_MS, OWNER, TEAM, baseClaims, jwksFetch, makeKeyPair, signJwt } from "./_jwt";
import { SECRET_TITLE, fakeScout } from "./_scout";
import type { Call } from "./_scout";

const main = await makeKeyPair();
const TOKEN = await signJwt(main.privateKey, baseClaims());
const HOST = "https://console.ideaonaction.ai";

beforeEach(() => _resetJwksCache());

let uuidSeq = 0;
function handler() {
  const ff = jwksFetch([{ kid: KID, jwk: main.publicJwk }]);
  return createHandler({ fetch: ff.fetch, now: () => NOW_MS, randomUUID: () => `req-${++uuidSeq}` });
}

function envWith(scout: ScoutBinding, assetCalls: string[] = []): Env {
  return {
    ACCESS_TEAM_DOMAIN: TEAM,
    ACCESS_AUD: AUD,
    SCOUT: scout,
    ASSETS: {
      fetch: async (req: Request) => {
        assetCalls.push(new URL(req.url).pathname);
        return new Response("<!doctype html><div id=app></div>", { headers: { "content-type": "text/html" } });
      },
    },
  };
}

function req(path: string, init: RequestInit & { headers?: Record<string, string> } = {}): Request {
  return new Request(HOST + path, {
    ...init,
    headers: { "cf-access-jwt-assertion": TOKEN, ...(init.headers ?? {}) },
  });
}

function methodCalls(calls: Call[], m: string): Call[] {
  return calls.filter((c) => c.method === m);
}

test("GET /api/items: contractVersion 확인 뒤 listItems 에 필터를 넘긴다", async () => {
  const { scout, calls } = fakeScout();
  const res = await handler().fetch(req("/api/items?view=board&channel=kmong&grade=A&minScore=70&stage=draft&lane=L5&limit=999&cursor=abc"), envWith(scout));
  assert.equal(res.status, 200);
  const body = (await res.json()) as { api_version: number; data: { items: { title: string }[] } };
  assert.equal(body.api_version, 1);
  assert.equal(body.data.items[0]!.title, SECRET_TITLE);
  assert.deepEqual(calls.map((c) => c.method), ["contractVersion", "listItems"]);
  const [actor, filter] = methodCalls(calls, "listItems")[0]!.args as [Record<string, unknown>, Record<string, unknown>];
  assert.equal(actor.email, OWNER);
  assert.match(String(actor.reqId), /^req-\d+$/);
  assert.deepEqual(filter, { view: "board", channel: "kmong", grade: "A", minScore: 70, stage: "draft", lane: "L5", cursor: "abc", limit: 200 });
});

test("view 가 이상하면 400 이고 워커를 부르지 않는다", async () => {
  const { scout, calls } = fakeScout();
  const res = await handler().fetch(req("/api/items?view=all"), envWith(scout));
  assert.equal(res.status, 400);
  assert.equal(calls.length, 0);
});

test("GET /api/items/:gid → getItem(gid). 크몽 gid(콜론)도 받는다", async () => {
  const { scout, calls } = fakeScout();
  const res = await handler().fetch(req("/api/items/kmong%3A12345"), envWith(scout));
  assert.equal(res.status, 200);
  assert.equal(methodCalls(calls, "getItem")[0]!.args[1], "kmong:12345");
});

test("구 워커(contractVersion 없음) → 502 worker_unavailable, 다른 메서드도 안 부른다", async () => {
  const { scout, calls } = fakeScout({ contractVersion: undefined });
  const res = await handler().fetch(req("/api/items?view=action"), envWith(scout));
  assert.equal(res.status, 502);
  const text = await res.text();
  assert.match(text, /worker_unavailable/);
  assert.ok(!text.includes(SECRET_TITLE));
  assert.equal(methodCalls(calls, "listItems").length, 0);
});

test("Workers RPC 스텁처럼 없는 메서드 호출이 throw 해도 502", async () => {
  const { scout } = fakeScout({
    contractVersion: async () => {
      throw new TypeError("The RPC receiver does not implement the method \"contractVersion\".");
    },
  });
  const res = await handler().fetch(req("/api/items"), envWith(scout));
  assert.equal(res.status, 502);
});

test("contractVersion 이 api_version 을 안 주면 502", async () => {
  const { scout, calls } = fakeScout({ contractVersion: async () => ({ methods: ["listItems"] }) });
  const res = await handler().fetch(req("/api/items"), envWith(scout));
  assert.equal(res.status, 502);
  assert.match(await res.text(), /worker_unavailable/);
  assert.equal(methodCalls(calls, "listItems").length, 0);
});

test("메서드 결과에 api_version 이 없으면 502(건 데이터를 넘기지 않는다)", async () => {
  const { scout } = fakeScout({ listItems: async () => ({ outcome: "ok", data: { items: [{ title: SECRET_TITLE }] } }) });
  const res = await handler().fetch(req("/api/items"), envWith(scout));
  assert.equal(res.status, 502);
  assert.ok(!(await res.text()).includes(SECRET_TITLE));
});

test("listItems RPC 가 throw 하면 502", async () => {
  const { scout } = fakeScout({
    listItems: async () => {
      throw new Error("binding broken");
    },
  });
  const res = await handler().fetch(req("/api/items"), envWith(scout));
  assert.equal(res.status, 502);
});

test("업무 거절(rejected)은 200 + outcome 그대로", async () => {
  const { scout } = fakeScout({ listItems: async () => ({ api_version: 1, outcome: "rejected", reason: "forbidden" }) });
  const res = await handler().fetch(req("/api/items"), envWith(scout));
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { api_version: 1, outcome: "rejected", reason: "forbidden" });
});

test("GET /api/health → contractVersion 결과", async () => {
  const { scout } = fakeScout();
  const res = await handler().fetch(req("/api/health"), envWith(scout));
  assert.equal(res.status, 200);
  const body = (await res.json()) as { api_version: number; methods: string[] };
  assert.equal(body.api_version, 1);
  assert.ok(body.methods.includes("listItems"));
});

test("POST /api/usage: Origin 일치하면 recordUsage(via)", async () => {
  const { scout, calls } = fakeScout();
  const res = await handler().fetch(
    req("/api/usage", { method: "POST", headers: { origin: HOST, "content-type": "application/json" }, body: JSON.stringify({ via: "link" }) }),
    envWith(scout),
  );
  assert.equal(res.status, 200);
  const [actor, via] = methodCalls(calls, "recordUsage")[0]!.args as [Record<string, unknown>, string];
  assert.equal(via, "link");
  assert.equal(actor.via, "link");
  assert.equal(actor.email, OWNER);
});

test("POST Origin 불일치 → 403, 워커를 부르지 않는다", async () => {
  const { scout, calls } = fakeScout();
  const res = await handler().fetch(
    req("/api/usage", { method: "POST", headers: { origin: "https://evil.example.com" }, body: JSON.stringify({ via: "link" }) }),
    envWith(scout),
  );
  assert.equal(res.status, 403);
  assert.match(await res.text(), /origin_mismatch/);
  assert.equal(calls.length, 0);
});

test("POST Origin 없음 → 403", async () => {
  const { scout, calls } = fakeScout();
  const res = await handler().fetch(req("/api/usage", { method: "POST", body: JSON.stringify({ via: "link" }) }), envWith(scout));
  assert.equal(res.status, 403);
  assert.equal(calls.length, 0);
});

test("via 가 이상하면 400", async () => {
  const { scout, calls } = fakeScout();
  const res = await handler().fetch(
    req("/api/usage", { method: "POST", headers: { origin: HOST }, body: JSON.stringify({ via: "telegram" }) }),
    envWith(scout),
  );
  assert.equal(res.status, 400);
  assert.equal(calls.length, 0);
});

test("브라우저가 보낸 x-actor 헤더와 본문 email·actor 는 무시된다", async () => {
  const { scout, calls } = fakeScout();
  const h = handler();
  await h.fetch(req("/api/items", { headers: { "x-actor": "attacker@example.com", "cf-access-authenticated-user-email": "attacker@example.com" } }), envWith(scout));
  await h.fetch(
    req("/api/usage", {
      method: "POST",
      headers: { origin: HOST, "x-actor": "attacker@example.com" },
      body: JSON.stringify({ via: "direct", email: "attacker@example.com", actor: { email: "attacker@example.com", reqId: "forged" } }),
    }),
    envWith(scout),
  );
  const listActor = methodCalls(calls, "listItems")[0]!.args[0] as Record<string, unknown>;
  const usageActor = methodCalls(calls, "recordUsage")[0]!.args[0] as Record<string, unknown>;
  for (const a of [listActor, usageActor]) {
    assert.equal(a.email, OWNER);
    assert.notEqual(a.reqId, "forged");
    assert.deepEqual(Object.keys(a).sort(), a === usageActor ? ["email", "reqId", "via"] : ["email", "reqId"]);
  }
});

test("GET 이 아닌 메서드로 /api/items → 405(같은 Origin)", async () => {
  const { scout, calls } = fakeScout();
  const res = await handler().fetch(req("/api/items", { method: "POST", headers: { origin: HOST }, body: "{}" }), envWith(scout));
  assert.equal(res.status, 405);
  assert.equal(calls.length, 0);
});

test("모르는 /api 경로 → 404, 워커를 부르지 않는다", async () => {
  const { scout, calls } = fakeScout();
  const res = await handler().fetch(req("/api/items/159311/submit"), envWith(scout));
  assert.equal(res.status, 404);
  assert.equal(calls.length, 0);
});

test("접두 경로 밖의 요청은 404 로 닫고 SCOUT 를 부르지 않는다", async () => {
  const { scout, calls } = fakeScout();
  const h = handler();
  for (const p of ["/", "/admin/outsourcing", "/admin/outsourcing/apiary", "/admin/outsourcing-api/items"]) {
    const res = await h.fetch(new Request(HOST + p), envWith(scout));
    assert.equal(res.status, 404);
    assert.ok(!(await res.text()).includes(SECRET_TITLE));
  }
  assert.equal(calls.length, 0);
});

test("SCOUT 연결 설정이 없으면 503 으로 닫는다", async () => {
  const res = await handler().fetch(req("/api/items"), { ACCESS_TEAM_DOMAIN: TEAM, ACCESS_AUD: AUD });
  assert.equal(res.status, 503);
  assert.equal(res.headers.get("cache-control"), "no-store");
});

test("API 응답은 no-store", async () => {
  const { scout } = fakeScout();
  const res = await handler().fetch(req("/api/items"), envWith(scout));
  assert.equal(res.headers.get("cache-control"), "no-store");
});
