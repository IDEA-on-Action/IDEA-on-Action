/**
 * 실시간 WebSocket 라우터
 * Phase 6: Durable Objects 연동
 *
 * 연결에는 로그인(세션 토큰)이 필요하다. 브라우저의 WebSocket 은 Authorization 헤더를 실을 수 없어서
 * 토큰을 서브프로토콜로 받는다: `new WebSocket(url, ['ioa-auth', token])`.
 * 토큰을 주소에 넣지 않는 것은 주소가 접속 기록에 남기 때문이다.
 *
 * 방마다 들어갈 수 있는 사람이 다르다(roomAccess). 방에 들어간 사람은 서로에게 메시지를 보낼 수 있으므로
 * 여럿이 쓰는 방은 관리자만 들어간다.
 */

import { Context, Hono } from 'hono';
import { AppType, AuthContext } from '../../types';
import { authenticateSession } from '../../middleware/auth';

const websocket = new Hono<AppType>();

export const AUTH_PROTOCOL = 'ioa-auth';

/** `Sec-WebSocket-Protocol: ioa-auth, <토큰>` 에서 토큰을 꺼낸다. */
function tokenFromProtocol(header: string | undefined): string | null {
  if (!header) return null;
  const parts = header.split(',').map((part) => part.trim());
  return parts[0] === AUTH_PROTOCOL && parts[1] ? parts[1] : null;
}

/** 서브프로토콜이나 Authorization 헤더의 세션 토큰으로 사용자를 확인한다. */
async function authenticate(c: Context<AppType>): Promise<{ auth: AuthContext | null; viaProtocol: boolean }> {
  const fromProtocol = tokenFromProtocol(c.req.header('Sec-WebSocket-Protocol'));
  if (fromProtocol) {
    return { auth: await authenticateSession(c, fromProtocol), viaProtocol: true };
  }

  const header = c.req.header('Authorization');
  if (header?.startsWith('Bearer ')) {
    return { auth: await authenticateSession(c, header.slice(7)), viaProtocol: false };
  }

  return { auth: null, viaProtocol: false };
}

/**
 * 방에 들어갈 수 있는지 판정한다. 통과하면 null, 아니면 응답 상태 코드.
 * - notifications-<사용자 ID>: 본인만
 * - audit-logs-<사용자 ID>: 본인이면서 관리자
 * - 그 밖의 방(dashboard, event-stream, service-status-* 등): 관리자만
 */
export function roomAccess(roomId: string, auth: AuthContext | null): null | 401 | 403 {
  if (!auth?.userId) return 401;

  if (roomId.startsWith('notifications-')) {
    return roomId === `notifications-${auth.userId}` ? null : 403;
  }
  if (roomId.startsWith('audit-logs-')) {
    return auth.isAdmin && roomId === `audit-logs-${auth.userId}` ? null : 403;
  }
  return auth.isAdmin ? null : 403;
}

function denied(c: Context<AppType>, status: 401 | 403) {
  return status === 401
    ? c.json({ error: '인증이 필요합니다' }, 401)
    : c.json({ error: '이 방에 들어갈 권한이 없습니다' }, 403);
}

// GET /realtime/status - 서비스 상태 확인
// 고정 경로는 /:roomId 보다 먼저 등록한다. 뒤에 두면 방 이름으로 잡힌다.
websocket.get('/status', async (c) => {
  return c.json({
    available: true,
    message: 'Realtime 서비스가 활성화되어 있습니다'
  });
});

// GET /realtime/rooms - 모든 룸 목록 (관리자용)
websocket.get('/rooms', async (c) => {
  const auth = c.get('auth');
  if (!auth?.isAdmin) {
    return c.json({ error: '관리자 권한이 필요합니다' }, 403);
  }

  // Note: Durable Objects는 모든 인스턴스를 직접 열거하는 API가 없음
  // KV에 활성 룸 목록을 저장하는 방식으로 구현 가능
  const kv = c.env.SESSIONS;

  try {
    const roomsData = await kv.get<string[]>('active_rooms', 'json');
    const rooms = roomsData || [];

    return c.json({ rooms });
  } catch {
    return c.json({ rooms: [] });
  }
});

// GET /realtime/:roomId - WebSocket 연결
websocket.get('/:roomId', async (c) => {
  const roomId = c.req.param('roomId');

  // WebSocket 업그레이드 확인
  const upgradeHeader = c.req.header('Upgrade');
  if (!upgradeHeader || upgradeHeader !== 'websocket') {
    return c.json({ error: 'WebSocket 업그레이드가 필요합니다' }, 426);
  }

  const { auth, viaProtocol } = await authenticate(c);
  const status = roomAccess(roomId, auth);
  if (status) {
    return denied(c, status);
  }

  // Durable Object로 요청 전달
  const id = c.env.REALTIME_ROOM.idFromName(roomId);
  const room = c.env.REALTIME_ROOM.get(id);

  // 사용자 ID 는 검증한 토큰의 값만 넘긴다. 주소에 실려 온 userId 는 쓰지 않는다.
  const url = new URL(c.req.url);
  url.search = '';
  url.searchParams.set('userId', auth!.userId!);

  // 토큰은 방으로 넘기지 않는다. 서브프로토콜로 왔으면 이름만 남겨 방이 그대로 돌려주게 한다.
  const headers = new Headers(c.req.raw.headers);
  headers.delete('Authorization');
  if (viaProtocol) {
    headers.set('Sec-WebSocket-Protocol', AUTH_PROTOCOL);
  } else {
    headers.delete('Sec-WebSocket-Protocol');
  }

  return room.fetch(new Request(url.toString(), { headers }));
});

// POST /realtime/:roomId/broadcast - 브로드캐스트 (서버 사이드)
websocket.post('/:roomId/broadcast', async (c) => {
  const roomId = c.req.param('roomId');

  // API Key 또는 관리자 인증 확인
  const apiKey = c.req.header('X-API-Key');
  if (!c.env.INTERNAL_API_KEY || apiKey !== c.env.INTERNAL_API_KEY) {
    const auth = c.get('auth');
    if (!auth?.isAdmin) {
      return c.json({ error: '권한이 없습니다' }, 403);
    }
  }

  const body = await c.req.json<{
    channel: string;
    payload: unknown;
  }>();

  if (!body.channel || !body.payload) {
    return c.json({ error: 'channel과 payload는 필수입니다' }, 400);
  }

  const id = c.env.REALTIME_ROOM.idFromName(roomId);
  const room = c.env.REALTIME_ROOM.get(id);

  const response = await room.fetch(new Request('https://internal/broadcast', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }));

  const result = await response.json();
  return c.json(result, response.ok ? 200 : 500);
});

// GET /realtime/:roomId/presence - Presence 조회 (방에 들어갈 수 있는 사람만)
websocket.get('/:roomId/presence', async (c) => {
  const roomId = c.req.param('roomId');

  const status = roomAccess(roomId, (await authenticate(c)).auth);
  if (status) {
    return denied(c, status);
  }

  const id = c.env.REALTIME_ROOM.idFromName(roomId);
  const room = c.env.REALTIME_ROOM.get(id);

  const response = await room.fetch(new Request('https://internal/presence'));
  const result = await response.json();

  return c.json(result, response.ok ? 200 : 500);
});

// GET /realtime/:roomId/stats - 통계 조회 (방에 들어갈 수 있는 사람만)
websocket.get('/:roomId/stats', async (c) => {
  const roomId = c.req.param('roomId');

  const status = roomAccess(roomId, (await authenticate(c)).auth);
  if (status) {
    return denied(c, status);
  }

  const id = c.env.REALTIME_ROOM.idFromName(roomId);
  const room = c.env.REALTIME_ROOM.get(id);

  const response = await room.fetch(new Request('https://internal/stats'));
  const result = await response.json();

  return c.json(result, response.ok ? 200 : 500);
});

export default websocket;
