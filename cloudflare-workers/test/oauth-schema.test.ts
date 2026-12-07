import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Hono } from 'hono';
import { decodeJwt } from 'jose';
import authorize from '../src/handlers/oauth/authorize';
import token from '../src/handlers/oauth/token';
import revoke from '../src/handlers/oauth/revoke';
import { authMiddleware } from '../src/middleware/auth';
import { hashRefreshToken } from '../src/lib/oauth-token-hash';
import type { AppType } from '../src/types';
import schema from './fixtures/prod-schema.json';
import { createRealDb } from './helpers/real-d1';
import { JWT_SECRET, bearer } from './helpers/token';

/**
 * OAuth 인가 코드·토큰 발급·갱신·폐기를 운영 표 구조 그대로 돌려 본다.
 * authorization_codes.nonce(마이그레이션 0016)는 운영에 적용돼 스냅샷에 들어 있다.
 * oauth_consents 는 마이그레이션 0017 로 생기므로 그 파일까지 적용한 DB 를 쓴다.
 */
const CONSENTS_MIGRATION = readFileSync(join(__dirname, '..', 'migrations', '0017_oauth_consents.sql'), 'utf-8')
  .split('\n')
  .filter((line) => !line.startsWith('--'))
  .join('\n')
  .trim();

const REDIRECT = 'https://find.example/auth/callback';
const VERIFIER = 'verifier-0123456789-0123456789-0123456789-abcdef';
let CHALLENGE = '';

let db: D1Database;
let dispose: () => Promise<void>;

beforeAll(async () => {
  ({ db, dispose } = await createRealDb([...schema.objects.map((o) => o.sql), CONSENTS_MIGRATION]));
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(VERIFIER)));
  CHALLENGE = btoa(String.fromCharCode(...digest)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}, 60_000);

afterAll(async () => {
  await dispose();
});

beforeEach(async () => {
  await db.batch([
    db.prepare('DELETE FROM oauth_consents'),
    db.prepare('DELETE FROM oauth_refresh_tokens'),
    db.prepare('DELETE FROM authorization_codes'),
    db.prepare('DELETE FROM oauth_clients'),
    db.prepare('DELETE FROM users'),
    db.prepare("INSERT INTO users (id, email, display_name) VALUES ('u-a', 'a@example.com', '사용자A')"),
    db.prepare(`INSERT INTO oauth_clients (id, client_id, client_secret_hash, client_name, redirect_uris, allowed_scopes, require_pkce, is_active)
      VALUES ('c1', 'find_client', 'x', 'Minu Find', '["${REDIRECT}"]', '["openid", "profile", "subscription:read"]', 1, 1)`),
  ]);
});

const FRONTEND_URL = 'https://www.example.test';
const env = () => ({ DB: db, JWT_SECRET, FRONTEND_URL, CACHE: { put: async () => undefined } }) as never;

function app() {
  const a = new Hono<AppType>();
  a.use('*', authMiddleware);
  a.route('/oauth/authorize', authorize);
  a.route('/oauth/token', token);
  a.route('/oauth/revoke', revoke);
  return a;
}

async function post(path: string, body: unknown, user?: string) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json', ...(user ? await bearer(user) : {}) };
  return app().request(path, { method: 'POST', headers, body: JSON.stringify(body) }, env());
}

/** 사용자가 동의해서 인가 코드를 받는다. */
async function getCode(extra: Record<string, unknown> = {}) {
  const res = await post('/oauth/authorize', {
    client_id: 'find_client', redirect_uri: REDIRECT, scope: 'openid profile', state: 's1',
    code_challenge: CHALLENGE, code_challenge_method: 'S256', nonce: 'n-123', consent: true, ...extra,
  }, 'u-a');
  expect(res.status).toBe(200);
  return new URL(((await res.json()) as { redirect: string }).redirect).searchParams.get('code')!;
}

const exchange = (code: string, verifier = VERIFIER) =>
  post('/oauth/token', { grant_type: 'authorization_code', code, redirect_uri: REDIRECT, client_id: 'find_client', code_verifier: verifier });

type Tokens = { access_token: string; refresh_token: string; id_token?: string; scope: string };

describe('인가 코드 교환', () => {
  it('PKCE 로 받은 코드를 토큰으로 바꾸고, ID 토큰에 nonce 를 넣고, 갱신 토큰은 해시로만 저장한다', async () => {
    const res = await exchange(await getCode());
    expect(res.status).toBe(200);
    const body = (await res.json()) as Tokens;
    expect(decodeJwt(body.id_token!)).toMatchObject({ sub: 'u-a', nonce: 'n-123', name: '사용자A' });

    const stored = await db.prepare('SELECT token_hash FROM oauth_refresh_tokens').all<{ token_hash: string }>();
    expect(stored.results).toEqual([{ token_hash: await hashRefreshToken(body.refresh_token) }]);
    expect(stored.results[0].token_hash).not.toBe(body.refresh_token);
  });

  it('같은 코드는 한 번만 쓸 수 있고, 틀린 verifier 는 거절한다', async () => {
    const code = await getCode();
    expect((await exchange(code, 'wrong-verifier')).status).toBe(400);
    expect((await exchange(code)).status).toBe(200);
    expect((await exchange(code)).status).toBe(400);
  });

  it('만료된 코드는 같은 날이어도 거절한다', async () => {
    const code = await getCode();
    // 저장 형식(ISO, T 구분)으로 1분 전 만료를 적는다. 문자열 비교였다면 그날 자정(UTC)까지 통과했다
    const past = new Date(Date.now() - 60_000).toISOString();
    await db.prepare('UPDATE authorization_codes SET expires_at = ? WHERE code = ?').bind(past, code).run();
    expect((await exchange(code)).status).toBe(400);
  });

  it('PKCE 없이 발급된 코드는 받지 않는다', async () => {
    await db.prepare(`INSERT INTO authorization_codes (id, code, client_id, user_id, redirect_uri, scope, expires_at)
      VALUES ('ac-x', 'no-pkce', 'find_client', 'u-a', ?, 'openid', ?)`).bind(REDIRECT, new Date(Date.now() + 600_000).toISOString()).run();
    const res = await post('/oauth/token', { grant_type: 'authorization_code', code: 'no-pkce', redirect_uri: REDIRECT, client_id: 'find_client', client_secret: 'anything' });
    expect(res.status).toBe(400);
    expect(((await res.json()) as { error: string }).error).toBe('invalid_client');
  });
});

describe('동의 처리', () => {
  it('PKCE 필수 클라이언트는 code_challenge 없이 코드를 받을 수 없고, 허용되지 않은 스코프도 거절한다', async () => {
    const base = { client_id: 'find_client', redirect_uri: REDIRECT, scope: 'openid', consent: true };
    expect((await post('/oauth/authorize', base, 'u-a')).status).toBe(400);
    expect((await post('/oauth/authorize', { ...base, code_challenge: CHALLENGE, code_challenge_method: 'plain' }, 'u-a')).status).toBe(400);
    expect((await post('/oauth/authorize', { ...base, code_challenge: CHALLENGE, scope: 'admin' }, 'u-a')).status).toBe(400);
  });

  it('동의를 거부해도 등록되지 않은 주소로는 돌려보내지 않는다', async () => {
    const res = await post('/oauth/authorize', { client_id: 'find_client', redirect_uri: 'https://evil.example/cb', scope: 'openid', consent: false }, 'u-a');
    expect(res.status).toBe(400);
  });
});

describe('토큰 갱신과 폐기', () => {
  async function firstTokens() {
    return (await (await exchange(await getCode())).json()) as Tokens;
  }
  const refresh = (refreshToken: string, scope?: string) =>
    post('/oauth/token', { grant_type: 'refresh_token', refresh_token: refreshToken, client_id: 'find_client', ...(scope ? { scope } : {}) });

  it('갱신하면 새 갱신 토큰을 주고 이전 토큰은 다시 쓸 수 없다', async () => {
    const first = await firstTokens();
    const res = await refresh(first.refresh_token);
    expect(res.status).toBe(200);
    const second = (await res.json()) as Tokens;
    expect(second.refresh_token).not.toBe(first.refresh_token);
    expect((await refresh(first.refresh_token)).status).toBe(400);
    expect((await refresh(second.refresh_token)).status).toBe(200);
  });

  it('처음 허가받지 않은 스코프로는 갱신할 수 없고, 줄이는 것은 된다', async () => {
    const first = await firstTokens();
    expect((await refresh(first.refresh_token, 'openid subscription:read')).status).toBe(400);
    const narrowed = await refresh(first.refresh_token, 'openid');
    expect(narrowed.status).toBe(200);
    expect(((await narrowed.json()) as Tokens).scope).toBe('openid');
  });

  it('폐기한 갱신 토큰은 쓸 수 없고, 세션 목록에서도 빠진다', async () => {
    const first = await firstTokens();
    const sessions = async () => {
      const res = await app().request('/oauth/revoke/sessions', { headers: await bearer('u-a') }, env());
      return ((await res.json()) as { sessions: Array<{ client_name: string }> }).sessions;
    };
    expect(await sessions()).toEqual([expect.objectContaining({ client_name: 'Minu Find' })]);

    expect((await post('/oauth/revoke', { token: first.refresh_token, token_type_hint: 'refresh_token' })).status).toBe(200);
    expect((await refresh(first.refresh_token)).status).toBe(400);
    expect(await sessions()).toEqual([]);
  });
});

describe('동의 화면 흐름', () => {
  const query = () => new URLSearchParams({
    response_type: 'code', client_id: 'find_client', redirect_uri: REDIRECT, scope: 'openid profile',
    state: 's1', code_challenge: CHALLENGE, code_challenge_method: 'S256', nonce: 'n-1',
  });
  const info = async (scope = 'openid profile', user: string | null = 'u-a') =>
    app().request(`/oauth/authorize/info?${new URLSearchParams({ client_id: 'find_client', redirect_uri: REDIRECT, scope })}`,
      { headers: user ? await bearer(user) : {} }, env());

  it('GET /oauth/authorize 는 검증을 통과하면 웹사이트 동의 화면으로 같은 쿼리를 넘기고, 코드를 발급하지 않는다', async () => {
    const res = await app().request(`/oauth/authorize?${query()}`, { headers: await bearer('u-a') }, env());
    expect(res.status).toBe(302);
    const location = new URL(res.headers.get('location')!);
    expect(location.origin + location.pathname).toBe(`${FRONTEND_URL}/oauth/consent`);
    expect(Object.fromEntries(location.searchParams)).toEqual(Object.fromEntries(query()));
    expect(await db.prepare('SELECT COUNT(*) AS n FROM authorization_codes').first()).toEqual({ n: 0 });

    const bad = query(); bad.set('redirect_uri', 'https://evil.example/cb');
    expect((await app().request(`/oauth/authorize?${bad}`, {}, env())).status).toBe(400);
  });

  it('동의 정보 조회는 로그인이 필요하고, 클라이언트 이름과 스코프를 준다', async () => {
    expect((await info('openid profile', null)).status).toBe(401);
    const res = await info('profile admin');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      client: { client_id: 'find_client', name: 'Minu Find', description: null },
      scopes: ['openid', 'profile'],
      remembered: false,
    });
  });

  it('한 번 동의하면 같은 범위 안의 요청은 기억되고, 더 넓은 요청이나 모든 토큰 폐기 뒤에는 다시 묻는다', async () => {
    await getCode();
    expect(((await (await info('openid profile')).json()) as { remembered: boolean }).remembered).toBe(true);
    expect(((await (await info('profile')).json()) as { remembered: boolean }).remembered).toBe(true);
    expect(((await (await info('profile subscription:read')).json()) as { remembered: boolean }).remembered).toBe(false);

    // 더 넓은 범위에 동의하면 이전 동의와 합쳐 기억한다
    await getCode({ scope: 'subscription:read' });
    expect(await db.prepare('SELECT scope FROM oauth_consents WHERE user_id = ?').bind('u-a').first()).toEqual({ scope: 'openid profile subscription:read' });

    const revoked = await app().request('/oauth/revoke/all', { method: 'POST', headers: { ...(await bearer('u-a')), 'Content-Type': 'application/json' }, body: '{}' }, env());
    expect(revoked.status).toBe(200);
    expect(((await (await info('openid profile')).json()) as { remembered: boolean }).remembered).toBe(false);
  });
});
