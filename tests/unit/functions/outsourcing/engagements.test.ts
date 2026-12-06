// 수주 건 대장 API 시험. D1 은 node:sqlite 로 대신하고 실제 마이그레이션 파일을 적용한다.

import { test as vitestTest, beforeEach } from "vitest";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { createHandler } from "../../../../functions/_shared/outsourcing/handler";
import type { Env } from "../../../../functions/_shared/outsourcing/handler";
import { _resetJwksCache } from "../../../../functions/_shared/outsourcing/access";
import type { D1Like, D1Stmt } from "../../../../functions/_shared/outsourcing/engagements";
import { AUD, KID, NOW_MS, OWNER, TEAM, baseClaims, jwksFetch, makeKeyPair, signJwt } from "./_jwt";

// vite 가 `node:sqlite` 를 풀지 못하므로 require 로 읽는다. Node 22.5 미만에는 이 모듈이 없어 시험을 건너뛴다
type Sqlite = typeof import("node:sqlite");
let DatabaseSync: Sqlite["DatabaseSync"] | null = null;
try {
  DatabaseSync = (createRequire(import.meta.url)("node:sqlite") as Sqlite).DatabaseSync;
} catch {
  DatabaseSync = null;
}
const test = DatabaseSync ? vitestTest : vitestTest.skip;
const MIGRATION = readFileSync("cloudflare-workers/migrations/0015_outsourcing_engagements.sql", "utf8");

function fakeD1(): D1Like & { sqls: string[] } {
  const db = new DatabaseSync!(":memory:");
  db.exec(MIGRATION);
  const sqls: string[] = [];
  const stmt = (sql: string, values: unknown[]): D1Stmt => ({
    bind: (...v: unknown[]) => stmt(sql, v),
    all: async <T>() => ({ results: db.prepare(sql).all(...(values as never[])).map((r) => ({ ...r })) as T[] }),
    first: async <T>() => {
      const r = db.prepare(sql).get(...(values as never[]));
      return (r ? { ...r } : null) as T | null;
    },
    run: async () => ({ meta: { changes: Number(db.prepare(sql).run(...(values as never[])).changes) } }),
  });
  return {
    sqls,
    prepare(sql: string) {
      sqls.push(sql);
      return stmt(sql, []);
    },
  };
}

const main = await makeKeyPair();
const TOKEN = await signJwt(main.privateKey, baseClaims());
const HOST = "https://www.ideaonaction.ai";
const BASE = "/admin/outsourcing/api/engagements";

beforeEach(() => _resetJwksCache());

let seq = 0;
let clock = NOW_MS;
function handler() {
  const ff = jwksFetch([{ kid: KID, jwk: main.publicJwk }]);
  return createHandler({ fetch: ff.fetch, now: () => (clock += 1000), randomUUID: () => `id-${++seq}` });
}
const env = (db?: D1Like, extra: Partial<Env> = {}): Env => ({ ACCESS_TEAM_DOMAIN: TEAM, ACCESS_AUD: AUD, DB: db, ...extra });

function req(path: string, method = "GET", body?: unknown, headers: Record<string, string> = {}): Request {
  const h: Record<string, string> = { "cf-access-jwt-assertion": TOKEN, ...headers };
  if (method !== "GET") {
    h.origin ??= HOST;
    h["content-type"] = "application/json";
  }
  return new Request(HOST + path, { method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) });
}

const valid = {
  source: "wishket",
  scout_gid: "159311",
  title_internal: "문서 검색 A",
  posted_on: "2026-10-01",
  contract_from: "2026-11-01",
  contract_to: "2027-01-31",
  delivery_status: "in_progress",
  consent_status: "none",
  ops_offer_status: "none",
};

type Body = { api_version?: number; outcome?: string; reason?: string; error?: string; data?: { items?: Record<string, unknown>[]; item?: Record<string, unknown> } };
const json = async (res: Response) => (await res.json()) as Body;

test("토큰이 없으면 D1 을 부르지 않고 403 으로 닫는다", async () => {
  const db = fakeD1();
  const res = await handler().fetch(new Request(HOST + BASE), env(db));
  assert.equal(res.status, 403);
  assert.equal(db.sqls.length, 0);
});

test("D1 바인딩이 없으면 503 engagements_db_missing 이고 SCOUT 바인딩은 필요하지 않다", async () => {
  const res = await handler().fetch(req(BASE), env(undefined));
  assert.equal(res.status, 503);
  assert.equal((await json(res)).error, "engagements_db_missing");
});

test("OUTSOURCING_OWNER_EMAIL 이 있으면 그 이메일만 쓴다", async () => {
  const db = fakeD1();
  const no = await handler().fetch(req(BASE), env(db, { OUTSOURCING_OWNER_EMAIL: "someone-else@example.com" }));
  assert.equal(no.status, 403);
  assert.equal(db.sqls.length, 0);
  const yes = await handler().fetch(req(BASE), env(db, { OUTSOURCING_OWNER_EMAIL: OWNER.toUpperCase() }));
  assert.equal(yes.status, 200);
});

test("등록한 건이 목록에 나오고 번호와 시각은 서버가 정한다", async () => {
  const db = fakeD1();
  const h = handler();
  const made = await json(await h.fetch(req(BASE, "POST", { ...valid, id: "client-id", created_at: "1999-01-01" }), env(db)));
  assert.equal(made.outcome, "ok");
  assert.match(String(made.data!.item!.id), /^id-\d+$/);
  assert.notEqual(made.data!.item!.created_at, "1999-01-01");
  const list = await json(await h.fetch(req(BASE), env(db)));
  assert.equal(list.api_version, 1);
  assert.equal(list.data!.items!.length, 1);
  assert.equal(list.data!.items![0]!.title_internal, "문서 검색 A");
});

test("Origin 이 다르면 쓰지 않는다", async () => {
  const db = fakeD1();
  const res = await handler().fetch(req(BASE, "POST", valid, { origin: "https://evil.example" }), env(db));
  assert.equal(res.status, 403);
  assert.equal((await json(res)).error, "origin_mismatch");
  assert.equal(db.sqls.length, 0);
});

test("같은 지원 건을 두 번 등록하면 거절한다", async () => {
  const db = fakeD1();
  const h = handler();
  await h.fetch(req(BASE, "POST", valid), env(db));
  const again = await json(await h.fetch(req(BASE, "POST", valid), env(db)));
  assert.equal(again.outcome, "rejected");
  assert.equal(again.reason, "duplicate_gid");
});

test("서면 동의가 없는 건에 수행 사례 주소를 연결하면 거절하고 저장하지 않는다", async () => {
  const db = fakeD1();
  const h = handler();
  const res = await json(await h.fetch(req(BASE, "POST", { ...valid, consent_status: "requested", case_slug: "document-analysis-ai-assistant" }), env(db)));
  assert.equal(res.outcome, "rejected");
  assert.equal(res.reason, "case_needs_consent");
  assert.equal((await json(await h.fetch(req(BASE), env(db)))).data!.items!.length, 0);
});

test("수정은 화면이 읽은 시각이 같을 때만 반영하고, 다르면 stale 로 거절한다", async () => {
  const db = fakeD1();
  const h = handler();
  const made = (await json(await h.fetch(req(BASE, "POST", valid), env(db)))).data!.item!;
  const path = `${BASE}/${made.id}`;
  const ok = await json(await h.fetch(req(path, "PUT", { ...valid, delivery_status: "delivered", baseUpdatedAt: made.updated_at }), env(db)));
  assert.equal(ok.outcome, "ok");
  assert.equal(ok.data!.item!.delivery_status, "delivered");
  assert.notEqual(ok.data!.item!.updated_at, made.updated_at);
  const stale = await json(await h.fetch(req(path, "PUT", { ...valid, delivery_status: "accepted", baseUpdatedAt: made.updated_at }), env(db)));
  assert.equal(stale.outcome, "rejected");
  assert.equal(stale.reason, "stale");
  const missing = await h.fetch(req(`${BASE}/none`, "PUT", { ...valid, scout_gid: null, baseUpdatedAt: "x" }), env(db));
  assert.equal(missing.status, 404);
});

test("지원하지 않는 메서드는 405, 표가 없으면 500 이고 본문에 건 자료가 없다", async () => {
  const db = fakeD1();
  const del = await handler().fetch(req(`${BASE}/id-1`, "DELETE", {}), env(db));
  assert.equal(del.status, 405);
  const broken: D1Like = { prepare: () => { throw new Error("no such table: outsourcing_engagements"); } };
  const res = await handler().fetch(req(BASE), env(broken));
  assert.equal(res.status, 500);
  assert.deepEqual(Object.keys(await json(res)).sort(), ["error", "reqId"]);
});
