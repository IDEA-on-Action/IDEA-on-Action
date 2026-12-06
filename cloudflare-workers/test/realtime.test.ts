import { describe, expect, it } from 'vitest';
import { Hono } from 'hono';
import websocket, { AUTH_PROTOCOL, roomAccess } from '../src/handlers/realtime/websocket';
import { authMiddleware } from '../src/middleware/auth';
import { corsMiddleware } from '../src/middleware/cors';
import type { AppType } from '../src/types';
import { createFakeDb, createState } from './helpers/fake-d1';
import { JWT_SECRET, clientToken, token } from './helpers/token';

const admins = [{ user_id: 'u-admin', role: 'admin', is_super_admin: 0 }];

/** 방(Durable Object) 대역. 넘겨받은 요청을 기록하고 200 을 돌려준다(Node 는 101 응답을 만들 수 없다). */
function createRooms() {
  const seen: Array<{ room: string; url: URL; headers: Headers }> = [];
  const namespace = {
    idFromName: (name: string) => name,
    get: (room: string) => ({
      async fetch(request: Request) {
        seen.push({ room, url: new URL(request.url), headers: request.headers });
        return new Response(JSON.stringify({ joined: room }), { status: 200 });
      },
    }),
  };
  return { namespace, seen };
}

function setup(env: Record<string, unknown> = {}) {
  const rooms = createRooms();
  const app = new Hono<AppType>();
  app.use('*', corsMiddleware);
  app.use('*', authMiddleware);
  app.route('/realtime', websocket);
  const bindings = { DB: createFakeDb(createState({ admins })), JWT_SECRET, REALTIME_ROOM: rooms.namespace, ...env };
  const request = (path: string, init: RequestInit = {}) => app.request(path, init, bindings as never);
  return { request, seen: rooms.seen };
}

const upgrade = (protocol?: string): Record<string, string> => ({
  Upgrade: 'websocket',
  ...(protocol ? { 'Sec-WebSocket-Protocol': protocol } : {}),
});

describe('roomAccess', () => {
  const user = { userId: 'u-a', isAdmin: false, permissions: [] };
  const admin = { userId: 'u-admin', isAdmin: true, permissions: [] };

  it.each([
    ['notifications-u-a', user, null],
    ['notifications-u-b', user, 403],
    ['notifications-u-a', admin, 403],
    ['notifications-u-a-x', user, 403],
    ['audit-logs-u-admin', admin, null],
    ['audit-logs-u-a', user, 403],
    ['audit-logs-u-a', admin, 403],
    ['dashboard', user, 403],
    ['dashboard', admin, null],
    ['event-stream', user, 403],
    ['service-status-all', admin, null],
    ['dashboard', null, 401],
    ['notifications-null', { userId: null, isAdmin: false, permissions: [] }, 401],
  ])('%s', (room, auth, expected) => {
    expect(roomAccess(room, auth)).toBe(expected);
  });
});

describe('GET /realtime/:roomId (WebSocket 연결)', () => {
  it('업그레이드 요청이 아니면 426 이다', async () => {
    const { request } = setup();
    expect((await request('/realtime/dashboard')).status).toBe(426);
  });

  it('토큰이 없으면 401 이고 방에 닿지 않는다', async () => {
    const { request, seen } = setup();
    const res = await request('/realtime/notifications-u-a?userId=u-a', { headers: upgrade() });
    expect(res.status).toBe(401);
    expect(seen).toHaveLength(0);
  });

  it('서브프로토콜의 토큰으로 내 알림 방에 들어간다', async () => {
    const { request, seen } = setup();
    const res = await request('/realtime/notifications-u-a', { headers: upgrade(`${AUTH_PROTOCOL}, ${await token('u-a')}`) });
    expect(res.status).toBe(200);
    expect(seen).toHaveLength(1);
    expect(seen[0].room).toBe('notifications-u-a');
    expect(seen[0].url.searchParams.get('userId')).toBe('u-a');
  });

  it('방으로 넘기는 요청에는 토큰이 없고 프로토콜 이름만 남는다', async () => {
    const { request, seen } = setup();
    const jwt = await token('u-a');
    await request('/realtime/notifications-u-a', { headers: upgrade(`${AUTH_PROTOCOL}, ${jwt}`) });
    expect(seen[0].headers.get('Sec-WebSocket-Protocol')).toBe(AUTH_PROTOCOL);
    expect(seen[0].headers.get('Authorization')).toBeNull();
    expect(seen[0].url.toString()).not.toContain(jwt);
  });

  it('주소에 실린 userId 는 쓰지 않는다', async () => {
    const { request, seen } = setup();
    await request('/realtime/notifications-u-a?userId=u-b&x=1', { headers: upgrade(`${AUTH_PROTOCOL}, ${await token('u-a')}`) });
    expect(seen[0].url.searchParams.getAll('userId')).toEqual(['u-a']);
    expect(seen[0].url.searchParams.has('x')).toBe(false);
  });

  it('남의 알림 방에는 들어갈 수 없다', async () => {
    const { request, seen } = setup();
    const res = await request('/realtime/notifications-u-b?userId=u-b', { headers: upgrade(`${AUTH_PROTOCOL}, ${await token('u-a')}`) });
    expect(res.status).toBe(403);
    expect(seen).toHaveLength(0);
  });

  it('여럿이 쓰는 방은 관리자만 들어간다', async () => {
    const { request, seen } = setup();
    expect((await request('/realtime/dashboard', { headers: upgrade(`${AUTH_PROTOCOL}, ${await token('u-a')}`) })).status).toBe(403);
    expect((await request('/realtime/dashboard', { headers: upgrade(`${AUTH_PROTOCOL}, ${await token('u-admin')}`) })).status).toBe(200);
    expect(seen.map((s) => s.room)).toEqual(['dashboard']);
  });

  it('외부 클라이언트용 토큰으로는 연결할 수 없다', async () => {
    const { request, seen } = setup();
    const res = await request('/realtime/notifications-u-a', { headers: upgrade(`${AUTH_PROTOCOL}, ${await clientToken('u-a')}`) });
    expect(res.status).toBe(401);
    expect(seen).toHaveLength(0);
  });

  it('리프레시 토큰이나 깨진 토큰으로는 연결할 수 없다', async () => {
    const { request } = setup();
    const refresh = await token('u-a', { type: 'refresh' });
    expect((await request('/realtime/notifications-u-a', { headers: upgrade(`${AUTH_PROTOCOL}, ${refresh}`) })).status).toBe(401);
    expect((await request('/realtime/notifications-u-a', { headers: upgrade(`${AUTH_PROTOCOL}, abc`) })).status).toBe(401);
    expect((await request('/realtime/notifications-u-a', { headers: upgrade(await token('u-a')) })).status).toBe(401);
  });

  it('Authorization 헤더의 세션 토큰도 받는다(브라우저가 아닌 클라이언트)', async () => {
    const { request, seen } = setup();
    const res = await request('/realtime/notifications-u-a', {
      headers: { ...upgrade(), Authorization: `Bearer ${await token('u-a')}` },
    });
    expect(res.status).toBe(200);
    expect(seen[0].headers.get('Sec-WebSocket-Protocol')).toBeNull();
    expect(seen[0].headers.get('Authorization')).toBeNull();
  });
});

describe('고정 경로와 조회 경로', () => {
  it('/realtime/status 는 방 이름으로 잡히지 않는다', async () => {
    const { request } = setup();
    const res = await request('/realtime/status');
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ available: true });
  });

  it('/realtime/rooms 는 관리자만 본다', async () => {
    const { request } = setup({ SESSIONS: { get: async () => ['dashboard'] } });
    expect((await request('/realtime/rooms')).status).toBe(403);
    const res = await request('/realtime/rooms', { headers: { Authorization: `Bearer ${await token('u-admin')}` } });
    expect(await res.json()).toEqual({ rooms: ['dashboard'] });
  });

  it('presence 와 stats 는 그 방에 들어갈 수 있는 사람만 본다', async () => {
    const { request } = setup();
    const mine = { Authorization: `Bearer ${await token('u-a')}` };
    expect((await request('/realtime/notifications-u-b/presence')).status).toBe(401);
    expect((await request('/realtime/notifications-u-b/presence', { headers: mine })).status).toBe(403);
    expect((await request('/realtime/notifications-u-a/presence', { headers: mine })).status).toBe(200);
    expect((await request('/realtime/dashboard/stats', { headers: mine })).status).toBe(403);
    expect((await request('/realtime/notifications-u-a/stats', { headers: mine })).status).toBe(200);
  });
});

describe('POST /realtime/:roomId/broadcast', () => {
  const init = (headers: Record<string, string> = {}) => ({
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify({ channel: 'c', payload: { a: 1 } }),
  });

  it('내부 키가 설정되지 않았을 때 키 없이 보내면 거절한다', async () => {
    const { request, seen } = setup();
    expect((await request('/realtime/dashboard/broadcast', init())).status).toBe(403);
    expect(seen).toHaveLength(0);
  });

  it('내부 키가 맞으면 보낸다', async () => {
    const { request, seen } = setup({ INTERNAL_API_KEY: 'k' });
    expect((await request('/realtime/dashboard/broadcast', init({ 'X-API-Key': 'k' }))).status).toBe(200);
    expect((await request('/realtime/dashboard/broadcast', init({ 'X-API-Key': 'x' }))).status).toBe(403);
    expect(seen).toHaveLength(1);
  });

  it('관리자는 키 없이 보낸다', async () => {
    const { request } = setup({ INTERNAL_API_KEY: 'k' });
    const res = await request('/realtime/dashboard/broadcast', init({ Authorization: `Bearer ${await token('u-admin')}` }));
    expect(res.status).toBe(200);
  });
});

describe('CORS 미들웨어와 WebSocket 응답', () => {
  it('webSocket 이 달린 응답의 헤더는 고치지 않는다', async () => {
    const app = new Hono<AppType>();
    app.use('*', corsMiddleware);
    app.get('/ws', () => {
      const res = new Response(null, { status: 200 });
      Object.defineProperty(res, 'webSocket', { value: {} });
      Object.defineProperty(res, 'headers', {
        value: new Proxy(res.headers, {
          get(target, key) {
            if (key === 'set') return () => { throw new TypeError("Can't modify immutable headers."); };
            const v = Reflect.get(target, key);
            return typeof v === 'function' ? v.bind(target) : v;
          },
        }),
      });
      return res;
    });
    app.get('/plain', (c) => c.json({ ok: true }));

    expect((await app.request('/ws', {}, {} as never)).status).toBe(200);
    const plain = await app.request('/plain', { headers: { Origin: 'https://www.ideaonaction.ai' } }, {} as never);
    expect(plain.headers.get('Access-Control-Allow-Origin')).toBe('https://www.ideaonaction.ai');
  });
});
