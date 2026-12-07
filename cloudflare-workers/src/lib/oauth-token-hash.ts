/**
 * OAuth 갱신 토큰은 원문이 아니라 SHA-256 해시(16진수)로 저장하고 찾는다.
 * 운영 oauth_refresh_tokens 표의 열이 token_hash 다. DB 가 새어도 토큰 원문은 남지 않는다.
 */
export async function hashRefreshToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
