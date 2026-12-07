import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import router from '../src/handlers/mcp/router';
import sync from '../src/handlers/mcp/sync';
import { generateJWT } from '../src/lib/mcp/jwt';
import schema from './fixtures/prod-schema.json';
import { createRealDb } from './helpers/real-d1';

/** MCP 이벤트 전달과 상태 동기화가 운영 표 구조에서 실제로 쓰이는지 본다. */
const MCP_JWT_SECRET = 'mcp-test-secret';
let db: D1Database;
let dispose: () => Promise<void>;

beforeAll(async () => {
  ({ db, dispose } = await createRealDb(schema.objects.map((o) => o.sql)));
}, 60_000);

afterAll(async () => {
  await dispose();
});

beforeEach(async () => {
  await db.batch([
    db.prepare('DELETE FROM service_events'),
    db.prepare('DELETE FROM service_health'),
    db.prepare('DELETE FROM service_states'),
  ]);
});

const store = new Map<string, string>();
const cache = {
  get: async (key: string) => store.get(key) ?? null,
  put: async (key: string, value: string) => void store.set(key, value),
  delete: async (key: string) => void store.delete(key),
};
const env = () => ({ DB: db, CACHE: cache, MCP_JWT_SECRET }) as never;

async function auth() {
  const { token } = await generateJWT('minu-find', 'minu-find-client', ['events:write'], MCP_JWT_SECRET);
  return `Bearer ${token}`;
}

async function dispatch(body: unknown, idempotencyKey?: string) {
  const headers: Record<string, string> = { Authorization: await auth(), 'Content-Type': 'application/json' };
  if (idempotencyKey) headers['x-idempotency-key'] = idempotencyKey;
  return router.request('/dispatch', { method: 'POST', headers, body: JSON.stringify(body) }, env());
}

describe('MCP 이벤트 전달', () => {
  it('규칙에 걸리지 않은 이벤트는 service_events 에 남고, 같은 멱등성 키는 한 번만 기록된다', async () => {
    const event = { event_type: 'custom.something', source_service: 'minu-find', target_service: 'minu-build', payload: { a: 1 }, priority: 'high' };

    const first = await dispatch(event, 'key-1');
    expect(first.status).toBe(202);
    const { dispatch_id } = (await first.json()) as { dispatch_id: string };

    const again = await dispatch(event, 'key-1');
    expect(again.status).toBe(200);
    expect(((await again.json()) as { dispatch_id: string }).dispatch_id).toBe(dispatch_id);

    const rows = await db.prepare('SELECT id, service_id, event_type, payload FROM service_events').all<{ id: string; service_id: string; event_type: string; payload: string }>();
    expect(rows.results).toHaveLength(1);
    expect(rows.results[0]).toMatchObject({ id: dispatch_id, service_id: 'minu-find', event_type: 'custom.something' });
    expect(JSON.parse(rows.results[0].payload)._meta).toEqual({ target_service: 'minu-build', priority: 'high', idempotency_key: 'key-1' });
  });
});

describe('MCP 상태 동기화', () => {
  it('health 상태는 service_health 에 기록되고 버전은 metrics 안에 들어간다', async () => {
    const res = await sync.request('/state', {
      method: 'POST',
      headers: { Authorization: await auth(), 'Content-Type': 'application/json' },
      body: JSON.stringify({ service_id: 'minu-find', state_type: 'health', state: { status: 'degraded', metrics: { cpu: 80 }, version: '2.1.0' } }),
    }, env());
    expect(res.status).toBeLessThan(300);

    const row = await db.prepare('SELECT status, metrics FROM service_health WHERE service_id = ?').bind('minu-find').first<{ status: string; metrics: string }>();
    expect(row?.status).toBe('degraded');
    expect(JSON.parse(row!.metrics)).toEqual({ cpu: 80, version: '2.1.0' });
  });

  /** 서명 없이 내용만 그럴듯하게 적은 토큰. 예전 검사는 이것을 통과시켰다. */
  function forgedToken() {
    const b64 = (o: unknown) => btoa(JSON.stringify(o)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
    const now = Math.floor(Date.now() / 1000);
    const payload = { iss: 'mcp-auth', sub: 'minu-find', aud: 'central-hub', iat: now, exp: now + 3600, scope: ['events:write'] };
    return `Bearer ${b64({ alg: 'HS256', typ: 'JWT' })}.${b64(payload)}.forged-signature`;
  }

  const routes: Array<[string, string, string?]> = [
    ['POST', '/state', JSON.stringify({ service_id: 'minu-find', state_type: 'health', state: { status: 'unhealthy' } })],
    ['GET', '/state/minu-find'],
    ['GET', '/state'],
    ['POST', '/invalidate', JSON.stringify({ service_id: 'minu-find' })],
  ];
  const call = (method: string, path: string, authorization: string, body?: string, e = env()) =>
    sync.request(path, { method, headers: { Authorization: authorization, 'Content-Type': 'application/json' }, body }, e);

  it('서명을 위조했거나 다른 비밀값으로 서명한 토큰은 4개 경로 모두에서 거절한다', async () => {
    const otherSecret = `Bearer ${(await generateJWT('minu-find', 'minu-find-client', ['events:write'], 'other-secret')).token}`;
    for (const [method, path, body] of routes) {
      expect((await call(method, path, forgedToken(), body)).status, `${method} ${path} 위조`).toBe(401);
      expect((await call(method, path, otherSecret, body)).status, `${method} ${path} 다른 비밀값`).toBe(401);
    }
    expect(await db.prepare('SELECT COUNT(*) AS n FROM service_health').first<{ n: number }>()).toEqual({ n: 0 });
  });

  it('정상 토큰은 4개 경로 모두 통과하고, 서버에 비밀값이 없으면 모두 거절한다', async () => {
    for (const [method, path, body] of routes) {
      expect((await call(method, path, await auth(), body)).status, `${method} ${path}`).not.toBe(401);
    }
    const noSecret = { DB: db, CACHE: cache } as never;
    for (const [method, path, body] of routes) {
      expect((await call(method, path, await auth(), body, noSecret)).status, `${method} ${path} 비밀값 없음`).toBe(401);
    }
  });
});
