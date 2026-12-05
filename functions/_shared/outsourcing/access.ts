// 출처: scout-console `src/worker/access.ts` (홈페이지 이전, IOA-DES-006). 판정 내용은 원본과 같다.
// Cloudflare Access JWT 검증 (Design Ref: §7 · §7.1 · §6).
// 호스트명 단위 Access 앱이 앞에서 로그인을 받지만, Worker 는 그 판정을 믿지 않고 `Cf-Access-Jwt-Assertion` 을
// 직접 검증한다. Access 를 우회한 경로(설정 실수·다른 호스트)로 들어와도 /api/* 가 열리지 않게 하기 위해서다.
// 외부 라이브러리 없이 WebCrypto 만 쓴다(Workers 런타임 · Node 22 시험 양쪽에서 같은 코드가 돈다).

export interface AccessEnv {
  ACCESS_TEAM_DOMAIN?: string;
  ACCESS_AUD?: string;
}

export interface AccessDeps {
  fetch: typeof fetch;
  /** 밀리초 epoch. 시험에서 시계를 고정하려고 주입한다 */
  now: () => number;
}

export type AccessResult =
  | { ok: true; email: string }
  | { ok: false; status: 403 | 503; code: AccessFailCode };

export type AccessFailCode =
  | "access_not_configured"
  | "access_unavailable"
  | "missing_token"
  | "invalid_token";

const JWT_HEADER = "cf-access-jwt-assertion";
/** JWKS 캐시 수명. Access 는 키를 주기적으로 회전하고 이전 키도 한동안 함께 내준다 */
const JWKS_TTL_MS = 60 * 60 * 1000;
/** 모르는 kid 로 JWKS 를 다시 받는 최소 간격. 위조 토큰으로 JWKS 요청을 폭주시키지 못하게 막는다 */
const JWKS_REFETCH_MIN_MS = 60 * 1000;

interface JwksCacheEntry {
  keys: Map<string, CryptoKey>;
  fetchedAt: number;
}

// Design Ref: §7 - JWKS kid 캐시. isolate 수명 동안 팀 도메인별로 유지한다
const jwksCache = new Map<string, JwksCacheEntry>();

/** 시험 전용: 케이스 사이에 캐시가 새지 않게 비운다 */
export function _resetJwksCache(): void {
  jwksCache.clear();
}

/** "https://team.cloudflareaccess.com/" 처럼 넣어도 "team.cloudflareaccess.com" 으로 맞춘다 */
export function normalizeTeamDomain(raw: string | undefined): string {
  if (!raw) return "";
  return raw.trim().replace(/^https?:\/\//i, "").replace(/\/+$/, "");
}

function b64urlToBytes(s: string): Uint8Array<ArrayBuffer> {
  if (!/^[A-Za-z0-9_-]*$/.test(s)) throw new Error("bad base64url");
  const pad = s.length % 4 === 0 ? "" : "=".repeat(4 - (s.length % 4));
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/") + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function decodeJsonPart(s: string): Record<string, unknown> {
  const v: unknown = JSON.parse(new TextDecoder().decode(b64urlToBytes(s)));
  if (!v || typeof v !== "object" || Array.isArray(v)) throw new Error("bad json part");
  return v as Record<string, unknown>;
}

async function loadJwks(teamDomain: string, deps: AccessDeps): Promise<JwksCacheEntry> {
  const res = await deps.fetch(`https://${teamDomain}/cdn-cgi/access/certs`, {
    headers: { accept: "application/json" },
  });
  if (!res.ok) throw new Error(`jwks http ${res.status}`);
  const body = (await res.json()) as { keys?: unknown };
  if (!Array.isArray(body.keys)) throw new Error("jwks without keys");
  const keys = new Map<string, CryptoKey>();
  for (const k of body.keys as Record<string, unknown>[]) {
    if (!k || k.kty !== "RSA" || typeof k.kid !== "string") continue;
    if (k.alg !== undefined && k.alg !== "RS256") continue;
    if (k.use !== undefined && k.use !== "sig") continue;
    const jwk: JsonWebKey = { kty: "RSA", n: String(k.n), e: String(k.e), alg: "RS256", ext: true };
    try {
      const key = await crypto.subtle.importKey(
        "jwk",
        jwk,
        { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
        false,
        ["verify"],
      );
      keys.set(k.kid, key);
    } catch {
      // 하나가 깨져도 나머지 키로 검증은 계속한다
    }
  }
  const entry = { keys, fetchedAt: deps.now() };
  jwksCache.set(teamDomain, entry);
  return entry;
}

async function keyForKid(teamDomain: string, kid: string, deps: AccessDeps): Promise<CryptoKey | null> {
  const now = deps.now();
  let entry = jwksCache.get(teamDomain);
  if (!entry || now - entry.fetchedAt > JWKS_TTL_MS) {
    entry = await loadJwks(teamDomain, deps);
  }
  const hit = entry.keys.get(kid);
  if (hit) return hit;
  // 키 회전 직후일 수 있으니 한 번만 다시 받는다. 최소 간격 안이면 다시 받지 않는다
  if (now - entry.fetchedAt >= JWKS_REFETCH_MIN_MS) {
    entry = await loadJwks(teamDomain, deps);
    return entry.keys.get(kid) ?? null;
  }
  return null;
}

/**
 * 요청의 Access JWT 를 검증한다. 성공하면 JWT 의 email 만 돌려준다.
 * Design Ref: §6 - 설정이 비면 503(fail-closed), 토큰이 없거나 무효면 403.
 * Design Ref: §7 - actor 의 email 은 JWT 에서만 온다. 이 함수는 다른 헤더를 읽지 않는다.
 */
export async function verifyAccess(req: Request, env: AccessEnv, deps: AccessDeps): Promise<AccessResult> {
  const teamDomain = normalizeTeamDomain(env.ACCESS_TEAM_DOMAIN);
  const aud = (env.ACCESS_AUD ?? "").trim();
  if (!teamDomain || !aud) return { ok: false, status: 503, code: "access_not_configured" };

  const token = req.headers.get(JWT_HEADER);
  if (!token) return { ok: false, status: 403, code: "missing_token" };

  const parts = token.split(".");
  if (parts.length !== 3) return { ok: false, status: 403, code: "invalid_token" };
  const [h, p, s] = parts as [string, string, string];

  let header: Record<string, unknown>;
  let payload: Record<string, unknown>;
  let sig: Uint8Array<ArrayBuffer>;
  try {
    header = decodeJsonPart(h);
    payload = decodeJsonPart(p);
    sig = b64urlToBytes(s);
  } catch {
    return { ok: false, status: 403, code: "invalid_token" };
  }

  // RS256 외 알고리즘(none·HS256 등)은 받지 않는다. 알고리즘 혼동 공격 방지
  if (header.alg !== "RS256" || typeof header.kid !== "string" || !header.kid) {
    return { ok: false, status: 403, code: "invalid_token" };
  }

  let key: CryptoKey | null;
  try {
    key = await keyForKid(teamDomain, header.kid, deps);
  } catch {
    // JWKS 를 못 받으면 검증할 수 없다. 클라이언트 잘못이 아니므로 503 으로 구별한다(어느 쪽이든 거부)
    return { ok: false, status: 503, code: "access_unavailable" };
  }
  if (!key) return { ok: false, status: 403, code: "invalid_token" };

  const signed = new TextEncoder().encode(`${h}.${p}`);
  const valid = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, sig, signed);
  if (!valid) return { ok: false, status: 403, code: "invalid_token" };

  // 서명이 맞은 뒤에만 클레임을 본다
  const nowSec = Math.floor(deps.now() / 1000);
  const audClaim = payload.aud;
  const audOk = Array.isArray(audClaim) ? audClaim.includes(aud) : audClaim === aud;
  if (!audOk) return { ok: false, status: 403, code: "invalid_token" };
  if (payload.iss !== `https://${teamDomain}`) return { ok: false, status: 403, code: "invalid_token" };
  if (typeof payload.exp !== "number" || nowSec >= payload.exp) {
    return { ok: false, status: 403, code: "invalid_token" };
  }
  if (payload.nbf !== undefined && (typeof payload.nbf !== "number" || nowSec < payload.nbf)) {
    return { ok: false, status: 403, code: "invalid_token" };
  }
  // 서비스 토큰 JWT 는 email 이 없다. 소유자 1인 MVP 라 사람 로그인만 받는다
  const email = typeof payload.email === "string" ? payload.email.trim() : "";
  if (!email) return { ok: false, status: 403, code: "invalid_token" };

  return { ok: true, email };
}
