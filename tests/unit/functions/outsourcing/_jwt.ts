// 시험 공용: RSA 키쌍 · JWT 서명 · JWKS 가짜 fetch.
// 실제 Access 와 같은 형식(RS256, kid, aud 배열, iss=https://<team>)으로 토큰을 만든다.

export const TEAM = "scout-test.cloudflareaccess.com";
export const AUD = "aud-tag-0123456789abcdef";
export const OWNER = "owner@example.com";
/** 2026-11-01T00:00:00Z 고정 */
export const NOW_MS = Date.UTC(2026, 10, 1, 0, 0, 0);
export const KID = "kid-main";

export interface KeyPair {
  privateKey: CryptoKey;
  publicJwk: JsonWebKey;
}

export async function makeKeyPair(): Promise<KeyPair> {
  const kp = (await crypto.subtle.generateKey(
    { name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" },
    true,
    ["sign", "verify"],
  )) as CryptoKeyPair;
  const publicJwk = await crypto.subtle.exportKey("jwk", kp.publicKey);
  return { privateKey: kp.privateKey, publicJwk };
}

function b64url(bytes: Uint8Array): string {
  let s = "";
  for (const b of bytes) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function b64urlJson(v: unknown): string {
  return b64url(new TextEncoder().encode(JSON.stringify(v)));
}

export function baseClaims(over: Record<string, unknown> = {}): Record<string, unknown> {
  const nowSec = Math.floor(NOW_MS / 1000);
  return {
    aud: [AUD],
    email: OWNER,
    iss: `https://${TEAM}`,
    iat: nowSec - 60,
    nbf: nowSec - 60,
    exp: nowSec + 3600,
    sub: "user-1",
    type: "app",
    ...over,
  };
}

export async function signJwt(
  key: CryptoKey,
  claims: Record<string, unknown>,
  header: Record<string, unknown> = { alg: "RS256", kid: KID, typ: "JWT" },
): Promise<string> {
  const h = b64urlJson(header);
  const p = b64urlJson(claims);
  const sig = new Uint8Array(
    await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(`${h}.${p}`)),
  );
  return `${h}.${p}.${b64url(sig)}`;
}

export interface FakeFetch {
  fetch: typeof fetch;
  calls: string[];
}

/** JWKS URL 에만 키 목록을 돌려주는 가짜 fetch. 다른 URL 은 404 */
export function jwksFetch(keys: { kid: string; jwk: JsonWebKey }[]): FakeFetch {
  const calls: string[] = [];
  const f = (async (input: RequestInfo | URL) => {
    const u = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    calls.push(u);
    if (u === `https://${TEAM}/cdn-cgi/access/certs`) {
      const body = {
        keys: keys.map(({ kid, jwk }) => ({ kty: "RSA", n: jwk.n, e: jwk.e, kid, alg: "RS256", use: "sig" })),
      };
      return new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });
    }
    return new Response("not found", { status: 404 });
  }) as typeof fetch;
  return { fetch: f, calls };
}
