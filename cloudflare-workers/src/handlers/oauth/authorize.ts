/**
 * OAuth 2.0 인가 엔드포인트
 * Wave 3: 고위험 함수 - RFC 6749 + PKCE
 */

import { Hono } from 'hono';
import { AppType } from '../../types';
import { authMiddleware, requireAuth, type AuthContext } from '../../middleware/auth';
import { SignJWT } from 'jose';

const authorize = new Hono<AppType>();

// OAuth 클라이언트 타입
interface OAuthClient {
  id: string;
  client_id: string;
  client_secret_hash: string;
  client_name: string;
  description: string | null;
  redirect_uris: string;
  allowed_scopes: string;
  require_pkce: number;
  is_active: number;
}

interface AuthorizeParams {
  response_type: string;
  client_id: string;
  redirect_uri: string;
  scope?: string;
  state?: string;
  code_challenge?: string;
  code_challenge_method?: string;
  nonce?: string;
}

// Base64URL 인코딩
function base64UrlEncode(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');
}

// 인가 코드 생성
async function generateAuthorizationCode(): Promise<string> {
  const buffer = new Uint8Array(32);
  crypto.getRandomValues(buffer);
  return base64UrlEncode(buffer.buffer as ArrayBuffer);
}

// 클라이언트 검증
async function validateClient(
  db: D1Database,
  clientId: string,
  redirectUri: string
): Promise<{ valid: boolean; client?: OAuthClient; error?: string }> {
  const client = await db
    .prepare('SELECT * FROM oauth_clients WHERE client_id = ? AND is_active = 1')
    .bind(clientId)
    .first<OAuthClient>();

  if (!client) {
    return { valid: false, error: 'invalid_client' };
  }

  // redirect_uri 검증
  const allowedUris = JSON.parse(client.redirect_uris as string) as string[];
  if (!allowedUris.includes(redirectUri)) {
    return { valid: false, error: 'invalid_redirect_uri' };
  }

  return { valid: true, client };
}

// 스코프 검증
function validateScopes(
  requestedScopes: string[],
  allowedScopes: string[]
): { valid: boolean; scopes: string[] } {
  const validScopes = requestedScopes.filter(s => allowedScopes.includes(s));

  // 최소한 하나의 유효한 스코프가 있어야 함
  if (validScopes.length === 0 && requestedScopes.length > 0) {
    return { valid: false, scopes: [] };
  }

  // 기본 스코프 추가
  if (!validScopes.includes('openid')) {
    validScopes.unshift('openid');
  }

  return { valid: true, scopes: validScopes };
}

// GET /oauth/authorize - 인가 페이지 리다이렉트
// 요청을 검증한 뒤 웹사이트의 동의 화면으로 보낸다. 로그인 확인·동의 기억·코드 발급은 동의 화면이
// POST /oauth/authorize 로 한다. 브라우저 이동에는 Authorization 헤더가 없어 여기서는 사용자를 알 수 없다.
authorize.get('/', async (c) => {
  const db = c.env.DB;
  const query = c.req.query() as unknown as AuthorizeParams;

  const {
    response_type,
    client_id,
    redirect_uri,
    scope = 'openid profile',
    code_challenge,
    code_challenge_method = 'S256',
  } = query;

  // 필수 파라미터 검증
  if (!response_type || !client_id || !redirect_uri) {
    return c.json({
      error: 'invalid_request',
      error_description: 'response_type, client_id, redirect_uri는 필수입니다',
    }, 400);
  }

  // response_type 검증
  if (response_type !== 'code') {
    return c.json({
      error: 'unsupported_response_type',
      error_description: 'code만 지원됩니다',
    }, 400);
  }

  // 클라이언트 검증
  const clientValidation = await validateClient(db, client_id, redirect_uri);
  if (!clientValidation.valid) {
    return c.json({
      error: clientValidation.error,
      error_description: '유효하지 않은 클라이언트 또는 redirect_uri입니다',
    }, 400);
  }

  const client = clientValidation.client!;

  // PKCE 검증 (필수인 경우)
  if (client.require_pkce === 1 && !code_challenge) {
    return c.json({
      error: 'invalid_request',
      error_description: 'PKCE code_challenge가 필요합니다',
    }, 400);
  }

  if (code_challenge && code_challenge_method !== 'S256') {
    return c.json({
      error: 'invalid_request',
      error_description: 'S256 code_challenge_method만 지원됩니다',
    }, 400);
  }

  // 스코프 검증
  const requestedScopes = scope.split(' ').filter(Boolean);
  const allowedScopes = JSON.parse(client.allowed_scopes) as string[];
  const scopeValidation = validateScopes(requestedScopes, allowedScopes);

  if (!scopeValidation.valid) {
    return c.json({
      error: 'invalid_scope',
      error_description: '유효하지 않은 스코프입니다',
    }, 400);
  }

  // 동의 화면으로 보낸다. 원래 요청의 쿼리를 그대로 넘긴다(동의 화면이 같은 값으로 POST 한다)
  const consentUrl = new URL('/oauth/consent', c.env.FRONTEND_URL || 'https://www.ideaonaction.ai');
  consentUrl.search = new URL(c.req.url).search;
  return c.redirect(consentUrl.toString());
});

// 사용자가 이 클라이언트에 이미 동의한 스코프. 요청 스코프를 모두 덮으면 동의 화면을 건너뛸 수 있다
async function rememberedConsent(db: D1Database, userId: string, clientId: string, scopes: string[]): Promise<boolean> {
  const row = await db
    .prepare('SELECT scope FROM oauth_consents WHERE user_id = ? AND client_id = ?')
    .bind(userId, clientId)
    .first<{ scope: string }>();
  if (!row) return false;
  const granted = row.scope.split(' ').filter(Boolean);
  return scopes.every((s) => granted.includes(s));
}

// GET /oauth/authorize/info - 동의 화면이 보여 줄 클라이언트 정보와 동의 기억 여부
authorize.get('/info', requireAuth, async (c) => {
  const db = c.env.DB;
  const userId = c.get('auth')?.userId;
  if (!userId) {
    return c.json({ error: 'unauthorized', error_description: '로그인이 필요합니다' }, 401);
  }
  const clientId = c.req.query('client_id');
  const redirectUri = c.req.query('redirect_uri');
  const scope = c.req.query('scope') || 'openid profile';

  if (!clientId || !redirectUri) {
    return c.json({ error: 'invalid_request', error_description: 'client_id, redirect_uri는 필수입니다' }, 400);
  }

  const clientValidation = await validateClient(db, clientId, redirectUri);
  if (!clientValidation.valid) {
    return c.json({ error: clientValidation.error, error_description: '유효하지 않은 클라이언트 또는 redirect_uri입니다' }, 400);
  }
  const client = clientValidation.client!;

  const scopeValidation = validateScopes(scope.split(' ').filter(Boolean), JSON.parse(client.allowed_scopes) as string[]);
  if (!scopeValidation.valid) {
    return c.json({ error: 'invalid_scope', error_description: '유효하지 않은 스코프입니다' }, 400);
  }

  return c.json({
    client: { client_id: client.client_id, name: client.client_name, description: client.description },
    scopes: scopeValidation.scopes,
    remembered: await rememberedConsent(db, userId, client.client_id, scopeValidation.scopes),
  });
});

// POST /oauth/authorize - 동의 처리. 웹사이트의 동의 화면(/oauth/consent)이 부른다
authorize.post('/', authMiddleware, async (c) => {
  const db = c.env.DB;
  const auth = c.get('auth') as AuthContext | undefined;

  if (!auth?.userId) {
    return c.json({
      error: 'unauthorized',
      error_description: '로그인이 필요합니다',
    }, 401);
  }

  const body = await c.req.json<{
    client_id: string;
    redirect_uri: string;
    scope: string;
    state?: string;
    code_challenge?: string;
    code_challenge_method?: string;
    nonce?: string;
    consent: boolean;
  }>();

  // 클라이언트 검증. 동의 거부도 등록된 redirect_uri 로만 돌려보내도록 먼저 확인한다
  const clientValidation = await validateClient(db, body.client_id, body.redirect_uri);
  if (!clientValidation.valid) {
    return c.json({
      error: clientValidation.error,
      error_description: '유효하지 않은 클라이언트입니다',
    }, 400);
  }

  if (!body.consent) {
    const redirectUrl = new URL(body.redirect_uri);
    redirectUrl.searchParams.set('error', 'access_denied');
    redirectUrl.searchParams.set('error_description', '사용자가 동의를 거부했습니다');
    if (body.state) {
      redirectUrl.searchParams.set('state', body.state);
    }
    return c.json({ redirect: redirectUrl.toString() });
  }

  const client = clientValidation.client!;

  // PKCE 검증. GET 과 같은 조건을 적용한다(클라이언트가 PKCE 필수면 code_challenge 가 있어야 하고, S256 만 받는다)
  if (client.require_pkce === 1 && !body.code_challenge) {
    return c.json({
      error: 'invalid_request',
      error_description: 'PKCE code_challenge가 필요합니다',
    }, 400);
  }
  if (body.code_challenge && (body.code_challenge_method || 'S256') !== 'S256') {
    return c.json({
      error: 'invalid_request',
      error_description: 'S256 code_challenge_method만 지원됩니다',
    }, 400);
  }

  // 스코프 검증
  const requestedScopes = (body.scope || '').split(' ').filter(Boolean);
  const allowedScopes = JSON.parse(client.allowed_scopes) as string[];
  const scopeValidation = validateScopes(requestedScopes, allowedScopes);
  if (!scopeValidation.valid) {
    return c.json({
      error: 'invalid_scope',
      error_description: '유효하지 않은 스코프입니다',
    }, 400);
  }

  // 인가 코드 생성
  const code = await generateAuthorizationCode();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  await db
    .prepare(`
      INSERT INTO authorization_codes (
        id, code, client_id, user_id, redirect_uri, scope,
        code_challenge, code_challenge_method, nonce, expires_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .bind(
      crypto.randomUUID(),
      code,
      body.client_id,
      auth.userId,
      body.redirect_uri,
      scopeValidation.scopes.join(' '),
      body.code_challenge || null,
      body.code_challenge ? (body.code_challenge_method || 'S256') : null,
      body.nonce || null,
      expiresAt.toISOString()
    )
    .run();

  // 동의를 기억한다. 이미 동의한 스코프와 합쳐 둔다(다음 요청이 그 안이면 동의 화면을 건너뛴다)
  const previous = await db
    .prepare('SELECT scope FROM oauth_consents WHERE user_id = ? AND client_id = ?')
    .bind(auth.userId, body.client_id)
    .first<{ scope: string }>();
  const merged = Array.from(new Set([...(previous?.scope.split(' ').filter(Boolean) ?? []), ...scopeValidation.scopes]));
  await db
    .prepare(`
      INSERT INTO oauth_consents (user_id, client_id, scope) VALUES (?, ?, ?)
      ON CONFLICT (user_id, client_id) DO UPDATE SET scope = excluded.scope, updated_at = datetime('now')
    `)
    .bind(auth.userId, body.client_id, merged.join(' '))
    .run();

  const redirectUrl = new URL(body.redirect_uri);
  redirectUrl.searchParams.set('code', code);
  if (body.state) {
    redirectUrl.searchParams.set('state', body.state);
  }

  return c.json({ redirect: redirectUrl.toString() });
});

export default authorize;
