import * as jose from 'jose';

export const JWT_SECRET = 'test-secret';

/** 운영 로그인(Google 등)이 내는 것과 같은 모양의 토큰. 역할 정보는 들어 있지 않다. */
export async function token(sub: string, claims: Record<string, unknown> = {}, secret = JWT_SECRET) {
  return new jose.SignJWT({ sub, email: `${sub}@example.com`, type: 'access', ...claims })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setIssuer('idea-on-action')
    .setExpirationTime('1h')
    .sign(new TextEncoder().encode(secret));
}

export const bearer = async (sub: string, claims: Record<string, unknown> = {}) => ({
  Authorization: `Bearer ${await token(sub, claims)}`,
});

/** OAuth 서버(/oauth/token)가 외부 클라이언트에 내주는 토큰과 같은 모양. aud 에 클라이언트 ID 가 붙는다. */
export async function clientToken(sub: string, kind: 'access' | 'id' = 'access') {
  const payload = kind === 'access'
    ? { sub, scope: 'openid profile', client_id: 'third-party-app' }
    : { sub, email: `${sub}@example.com`, email_verified: true };
  return new jose.SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setIssuedAt()
    .setExpirationTime('1h')
    .setIssuer('idea-on-action')
    .setAudience('third-party-app')
    .sign(new TextEncoder().encode(JWT_SECRET));
}
