import * as jose from 'jose';

export const JWT_SECRET = 'test-secret';

/** 운영 로그인(Google 등)이 내는 것과 같은 모양의 토큰. 역할 정보는 들어 있지 않다. */
export async function token(sub: string, claims: Record<string, unknown> = {}, secret = JWT_SECRET) {
  return new jose.SignJWT({ sub, email: `${sub}@example.com`, type: 'access', ...claims })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('1h')
    .sign(new TextEncoder().encode(secret));
}

export const bearer = async (sub: string, claims: Record<string, unknown> = {}) => ({
  Authorization: `Bearer ${await token(sub, claims)}`,
});
