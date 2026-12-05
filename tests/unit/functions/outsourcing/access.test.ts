// Access JWT 검증 시험 (Design Ref: §7 · §6.1 · §8.1 「인증 음성 대조군」 · §8.2 #1·#2).
// 양성 대조군 1건이 통과해야 음성 시험의 403/503 이 「검증이 일한 결과」 라고 말할 수 있다.
// 모든 음성 응답은 본문에 가짜 건 데이터(SECRET_TITLE)가 없고 SCOUT 를 한 번도 부르지 않았는지 함께 본다.

import { test, beforeEach } from "vitest";
import assert from "node:assert/strict";
import { createHandler } from "./_handler";
import type { Env } from "./_handler";
import { _resetJwksCache } from "../../../../functions/_shared/outsourcing/access";
import { AUD, KID, NOW_MS, OWNER, TEAM, baseClaims, jwksFetch, makeKeyPair, signJwt } from "./_jwt";
import type { KeyPair } from "./_jwt";
import { SECRET_TITLE, fakeScout } from "./_scout";

const main: KeyPair = await makeKeyPair();
const attacker: KeyPair = await makeKeyPair();

beforeEach(() => _resetJwksCache());

interface Run {
  status: number;
  text: string;
  scoutCalls: number;
  jwksCalls: number;
}

async function run(opts: { token?: string | null; env?: Partial<Env> } = {}): Promise<Run> {
  const { scout, calls } = fakeScout();
  const ff = jwksFetch([{ kid: KID, jwk: main.publicJwk }]);
  const h = createHandler({ fetch: ff.fetch, now: () => NOW_MS, randomUUID: () => "req-fixed" });
  const env: Env = {
    ACCESS_TEAM_DOMAIN: TEAM,
    ACCESS_AUD: AUD,
    SCOUT: scout,
    ASSETS: { fetch: async () => new Response("asset") },
    ...opts.env,
  };
  const headers: Record<string, string> = {};
  if (opts.token) headers["cf-access-jwt-assertion"] = opts.token;
  const res = await h.fetch(new Request("https://console.ideaonaction.ai/api/items?view=action", { headers }), env);
  return { status: res.status, text: await res.text(), scoutCalls: calls.length, jwksCalls: ff.calls.length };
}

function assertNoLeak(r: Run) {
  assert.ok(!r.text.includes(SECRET_TITLE), "음성 응답 본문에 건 데이터가 섞였다");
  assert.equal(r.scoutCalls, 0, "인증 실패인데 SCOUT 를 불렀다");
}

test("양성 대조군: 올바른 토큰은 통과하고 건 데이터가 온다", async () => {
  const r = await run({ token: await signJwt(main.privateKey, baseClaims()) });
  assert.equal(r.status, 200);
  assert.ok(r.text.includes(SECRET_TITLE), "양성 대조군이 데이터를 못 받으면 음성 시험의 0 이 무의미하다");
  assert.ok(r.scoutCalls >= 2);
});

test("aud 가 문자열 하나여도 통과한다(배열·문자열 둘 다 Access 형식)", async () => {
  const r = await run({ token: await signJwt(main.privateKey, baseClaims({ aud: AUD })) });
  assert.equal(r.status, 200);
});

test("헤더 없음 → 403, 데이터 없음", async () => {
  const r = await run({ token: null });
  assert.equal(r.status, 403);
  assert.match(r.text, /missing_token/);
  assertNoLeak(r);
});

test("서명 위조(다른 키로 서명, 같은 kid) → 403", async () => {
  const r = await run({ token: await signJwt(attacker.privateKey, baseClaims()) });
  assert.equal(r.status, 403);
  assert.match(r.text, /invalid_token/);
  assertNoLeak(r);
});

test("본문 변조(서명은 원래 것) → 403", async () => {
  const good = await signJwt(main.privateKey, baseClaims());
  const [h, , s] = good.split(".");
  const forgedPayload = Buffer.from(JSON.stringify(baseClaims({ email: "attacker@example.com" }))).toString("base64url");
  const r = await run({ token: `${h}.${forgedPayload}.${s}` });
  assert.equal(r.status, 403);
  assertNoLeak(r);
});

test("aud 불일치 → 403", async () => {
  const r = await run({ token: await signJwt(main.privateKey, baseClaims({ aud: ["other-app-aud"] })) });
  assert.equal(r.status, 403);
  assertNoLeak(r);
});

test("iss 불일치 → 403", async () => {
  const r = await run({ token: await signJwt(main.privateKey, baseClaims({ iss: "https://evil.cloudflareaccess.com" })) });
  assert.equal(r.status, 403);
  assertNoLeak(r);
});

test("만료 → 403", async () => {
  const nowSec = Math.floor(NOW_MS / 1000);
  const r = await run({ token: await signJwt(main.privateKey, baseClaims({ exp: nowSec - 1 })) });
  assert.equal(r.status, 403);
  assertNoLeak(r);
});

test("nbf 가 미래 → 403", async () => {
  const nowSec = Math.floor(NOW_MS / 1000);
  const r = await run({ token: await signJwt(main.privateKey, baseClaims({ nbf: nowSec + 600 })) });
  assert.equal(r.status, 403);
  assertNoLeak(r);
});

test("모르는 kid(정상 키로 서명했지만 kid 가 JWKS 에 없음) → 403", async () => {
  const token = await signJwt(main.privateKey, baseClaims(), { alg: "RS256", kid: "kid-unknown", typ: "JWT" });
  const r = await run({ token });
  assert.equal(r.status, 403);
  assertNoLeak(r);
});

test("alg=none 토큰 → 403", async () => {
  const good = await signJwt(main.privateKey, baseClaims());
  const [, p] = good.split(".");
  const h = Buffer.from(JSON.stringify({ alg: "none", kid: KID })).toString("base64url");
  const r = await run({ token: `${h}.${p}.` });
  assert.equal(r.status, 403);
  assertNoLeak(r);
});

test("email 없는 토큰(서비스 토큰) → 403", async () => {
  const claims = baseClaims();
  delete claims.email;
  const r = await run({ token: await signJwt(main.privateKey, claims) });
  assert.equal(r.status, 403);
  assertNoLeak(r);
});

test("ACCESS_TEAM_DOMAIN 비움 → 503, JWKS 도 안 부른다", async () => {
  const r = await run({ token: await signJwt(main.privateKey, baseClaims()), env: { ACCESS_TEAM_DOMAIN: "" } });
  assert.equal(r.status, 503);
  assert.match(r.text, /access_not_configured/);
  assert.equal(r.jwksCalls, 0);
  assertNoLeak(r);
});

test("ACCESS_AUD 비움 → 503, JWKS 도 안 부른다", async () => {
  const r = await run({ token: await signJwt(main.privateKey, baseClaims()), env: { ACCESS_AUD: "" } });
  assert.equal(r.status, 503);
  assert.match(r.text, /access_not_configured/);
  assert.equal(r.jwksCalls, 0);
  assertNoLeak(r);
});

test("ACCESS_TEAM_DOMAIN 이 https:// 와 끝 / 를 달고 있어도 같은 팀으로 본다", async () => {
  const r = await run({ token: await signJwt(main.privateKey, baseClaims()), env: { ACCESS_TEAM_DOMAIN: `https://${TEAM}/` } });
  assert.equal(r.status, 200);
});

test("JWKS 는 kid 캐시로 한 번만 받는다", async () => {
  const { scout } = fakeScout();
  const ff = jwksFetch([{ kid: KID, jwk: main.publicJwk }]);
  const h = createHandler({ fetch: ff.fetch, now: () => NOW_MS, randomUUID: () => "r" });
  const env: Env = { ACCESS_TEAM_DOMAIN: TEAM, ACCESS_AUD: AUD, SCOUT: scout, ASSETS: { fetch: async () => new Response("") } };
  const token = await signJwt(main.privateKey, baseClaims());
  for (let i = 0; i < 3; i++) {
    const res = await h.fetch(new Request("https://console.ideaonaction.ai/api/health", { headers: { "cf-access-jwt-assertion": token } }), env);
    assert.equal(res.status, 200);
  }
  assert.equal(ff.calls.length, 1);
});

test("actor email 은 JWT 의 값이다", async () => {
  const { scout, calls } = fakeScout();
  const ff = jwksFetch([{ kid: KID, jwk: main.publicJwk }]);
  const h = createHandler({ fetch: ff.fetch, now: () => NOW_MS, randomUUID: () => "r" });
  const env: Env = { ACCESS_TEAM_DOMAIN: TEAM, ACCESS_AUD: AUD, SCOUT: scout, ASSETS: { fetch: async () => new Response("") } };
  const token = await signJwt(main.privateKey, baseClaims());
  await h.fetch(new Request("https://console.ideaonaction.ai/api/items", { headers: { "cf-access-jwt-assertion": token } }), env);
  const list = calls.find((c) => c.method === "listItems");
  assert.equal((list?.args[0] as { email: string }).email, OWNER);
});
