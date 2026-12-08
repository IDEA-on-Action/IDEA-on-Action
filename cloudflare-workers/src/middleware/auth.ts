/**
 * JWT 인증 미들웨어
 * Supabase Auth → Workers JWT 검증
 */

import { Context, Next } from 'hono';
import * as jose from 'jose';
import { AppType, AuthContext } from '../types';
import { lookupAdmin } from '../lib/admin-role';

// Re-export AuthContext for other modules
export type { AuthContext } from '../types';

type Verified = { auth: AuthContext; session: boolean };

/**
 * 자사 로그인이 낸 세션 토큰인지 본다.
 *
 * OAuth 서버(/oauth/token)가 외부 클라이언트에 내주는 액세스 토큰과 ID 토큰도 같은 비밀값으로
 * 서명하고 sub 에 사용자 ID 를 넣는다. 그 토큰에는 aud(클라이언트 ID)가 붙으므로 그것으로 가른다.
 * 허용 목록 방식이다: 발급자가 맞고, aud·client_id 가 없고, type 이 없거나 access 일 때만 세션이다.
 */
function isSessionToken(payload: jose.JWTPayload): boolean {
  return (
    payload.iss === 'idea-on-action' &&
    payload.aud === undefined &&
    payload.client_id === undefined &&
    (payload.type === undefined || payload.type === 'access')
  );
}

/**
 * JWT 토큰 검증 및 사용자 정보 추출
 */
async function verifyToken(token: string, secret: string): Promise<Verified | null> {
  try {
    const secretKey = new TextEncoder().encode(secret);
    const { payload } = await jose.jwtVerify(token, secretKey);

    // 리프레시 토큰은 /auth/refresh 본문으로만 쓴다. API 인증에는 받지 않는다.
    if (payload.type === 'refresh') {
      return null;
    }

    return {
      auth: {
        userId: payload.sub || null,
        isAdmin: (payload.role === 'admin') || (payload.is_admin === true),
        permissions: (payload.permissions as string[]) || [],
      },
      session: isSessionToken(payload),
    };
  } catch (error) {
    console.error('JWT 검증 실패:', error);
    return null;
  }
}

// 한 요청 안에서 전역 미들웨어와 requireAuth 가 같은 토큰을 두 번 풀지 않게 한다
const resolved = new WeakMap<Request, { token: string; verified: Verified | null }>();

/**
 * 토큰을 검증하고 관리자 여부를 채운다.
 *
 * 로그인 토큰에는 역할이 없으므로 관리자 여부는 D1 `admins` 표에서 읽는다.
 * 자사 로그인이 낸 세션 토큰에만 적용한다.
 * 조회가 실패하면 관리자가 아닌 것으로 둔다(권한을 넓히는 쪽으로 실패하지 않는다).
 */
async function resolveToken(c: Context<AppType>, token: string): Promise<Verified | null> {
  const cached = resolved.get(c.req.raw);
  if (cached && cached.token === token) {
    return cached.verified;
  }

  const verified = await verifyToken(token, c.env.JWT_SECRET);
  const auth = verified?.auth ?? null;

  // 관리자 판정은 세션 토큰에만 한다. 외부 클라이언트용 토큰은 관리자 권한을 얻지 못한다.
  if (auth?.userId && verified?.session && !auth.isAdmin && c.env.DB) {
    try {
      auth.isAdmin = (await lookupAdmin(c.env.DB, auth.userId)).isAdmin;
    } catch (error) {
      console.error('관리자 조회 실패:', error);
    }
  }

  resolved.set(c.req.raw, { token, verified });
  return verified;
}

/**
 * authMiddleware 와 requireAuth 가 쓰는 판정. 자사 로그인이 낸 세션 토큰만 받는다.
 *
 * 외부 클라이언트용 토큰(aud 가 붙은 액세스·ID 토큰)을 받으면 그 앱이 허용받은 scope 와 무관하게
 * 사용자 대신 주문·2단계 인증·연결 해제 같은 경로를 부를 수 있었다(2026-12-08 운영 실측: 앱 토큰으로
 * POST /oauth/revoke/all 이 200). 앱용 경로가 필요해지면 scope 를 확인하는 별도 미들웨어로 연다.
 */
async function resolveAuth(c: Context<AppType>, token: string): Promise<AuthContext | null> {
  const verified = await resolveToken(c, token);
  return verified?.session ? verified.auth : null;
}

/**
 * 세션 토큰만 받는 인증. 자사 로그인이 낸 토큰이 아니면 null 이다.
 * Authorization 헤더를 쓸 수 없는 곳(WebSocket 연결)에서 토큰을 직접 넘겨 쓴다.
 */
export async function authenticateSession(c: Context<AppType>, token: string): Promise<AuthContext | null> {
  const verified = await resolveToken(c, token);
  return verified?.session && verified.auth.userId ? verified.auth : null;
}

/**
 * 인증 미들웨어 (선택적 - 토큰 없어도 통과)
 */
export async function authMiddleware(c: Context<AppType>, next: Next) {
  const authHeader = c.req.header('Authorization');

  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.slice(7);
    const auth = await resolveAuth(c, token);

    if (auth) {
      c.set('auth', auth);
    }
  }

  await next();
}

/**
 * 인증 필수 미들웨어
 */
export async function requireAuth(c: Context<AppType>, next: Next) {
  const authHeader = c.req.header('Authorization');

  if (!authHeader?.startsWith('Bearer ')) {
    return c.json({ error: '인증이 필요합니다.', success: false }, 401);
  }

  const token = authHeader.slice(7);
  const auth = await resolveAuth(c, token);

  if (!auth || !auth.userId) {
    return c.json({ error: '유효하지 않은 토큰입니다.', success: false }, 401);
  }

  c.set('auth', auth);
  await next();
}

/**
 * 관리자 권한 필수 미들웨어
 */
export async function requireAdmin(c: Context<AppType>, next: Next) {
  const auth = c.get('auth') as AuthContext | undefined;

  if (!auth?.isAdmin) {
    return c.json({ error: '관리자 권한이 필요합니다.', success: false }, 403);
  }

  await next();
}

/**
 * 특정 권한 필수 미들웨어 생성
 */
export function requirePermission(permission: string) {
  return async (c: Context<AppType>, next: Next) => {
    const auth = c.get('auth') as AuthContext | undefined;

    if (!auth) {
      return c.json({ error: '인증이 필요합니다.', success: false }, 401);
    }

    // 관리자는 모든 권한 허용
    if (auth.isAdmin) {
      await next();
      return;
    }

    // 와일드카드 권한 체크 (예: "blog:*")
    const hasPermission = auth.permissions.some(p => {
      if (p === '*') return true;
      if (p === permission) return true;
      if (p.endsWith(':*')) {
        const prefix = p.slice(0, -1);
        return permission.startsWith(prefix);
      }
      return false;
    });

    if (!hasPermission) {
      return c.json({ error: '권한이 없습니다.', success: false }, 403);
    }

    await next();
  };
}

// Aliases for backward compatibility
export const optionalAuthMiddleware = authMiddleware;
export const adminOnlyMiddleware = requireAdmin;
