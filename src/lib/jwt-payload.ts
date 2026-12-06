/**
 * JWT 페이로드 해석
 *
 * atob 은 바이트를 Latin-1 문자로 돌려주므로, 그대로 JSON.parse 하면
 * 한글 같은 UTF-8 문자가 깨진다. 바이트로 되돌린 뒤 UTF-8 로 해석한다.
 */

/** JWT 의 가운데 조각(base64url)을 UTF-8 JSON 으로 해석한다. 형식이 다르면 null. */
export function decodeJwtPayload<T = Record<string, unknown>>(token: string): T | null {
  try {
    const parts = token.split('.')
    if (parts.length !== 3) return null
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const bytes = Uint8Array.from(atob(base64), (ch) => ch.charCodeAt(0))
    return JSON.parse(new TextDecoder('utf-8').decode(bytes)) as T
  } catch {
    return null
  }
}

/**
 * 예전 해석 방식으로 깨진 채 저장된 문자열을 되살린다.
 * 모든 문자가 0xFF 이하이고 그 바이트열이 올바른 UTF-8 일 때만 바꾼다.
 * 그 밖의 값(정상 한글, 영문, José 같은 Latin-1 이름)은 그대로 돌려준다.
 */
export function repairMisdecodedUtf8<T extends string | null | undefined>(value: T): T {
  if (!value) return value
  const codes = Array.from(value, (ch) => ch.charCodeAt(0))
  if (!codes.some((code) => code >= 0x80) || codes.some((code) => code > 0xff)) return value
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(codes)) as T
  } catch {
    return value
  }
}
