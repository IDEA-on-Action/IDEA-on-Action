/**
 * 로그인 뒤 돌아갈 주소.
 *
 * 이메일 로그인은 화면 이동 상태(location.state.from)로 넘기지만, 소셜 로그인은 다른 사이트를 거쳐
 * /auth/callback 으로 돌아오므로 그 상태가 사라진다. 그래서 소셜 로그인을 시작하기 전에 sessionStorage 에
 * 저장해 두고 콜백 화면이 꺼내 쓴다. 같은 사이트 안의 경로만 받는다(열린 리다이렉트 방지).
 */

const STORAGE_KEY = 'ioa_post_login_redirect'

/** 같은 사이트 안의 경로(`/` 로 시작, `//`·`/\` 아님)인지 본다. */
export function isSafeReturnPath(path: string | null | undefined): path is string {
  if (!path || !path.startsWith('/') || path.startsWith('//') || path.startsWith('/\\')) return false
  try {
    const base = 'https://same-origin.invalid'
    return new URL(path, base).origin === base
  } catch {
    return false
  }
}

/** location.state.from 에서 경로·쿼리·해시를 모두 살려 돌아갈 주소를 만든다. */
export function returnPathFromState(state: unknown): string {
  const from = (state as { from?: { pathname?: string; search?: string; hash?: string } } | null)?.from
  const path = `${from?.pathname ?? ''}${from?.search ?? ''}${from?.hash ?? ''}`
  return isSafeReturnPath(path) ? path : '/'
}

export function savePostLoginRedirect(path: string): void {
  try {
    if (isSafeReturnPath(path) && path !== '/') sessionStorage.setItem(STORAGE_KEY, path)
    else sessionStorage.removeItem(STORAGE_KEY)
  } catch {
    // 저장소를 쓸 수 없으면 첫 화면으로 돌아간다
  }
}

/** 저장해 둔 주소를 꺼내고 지운다. 없거나 안전하지 않으면 null. */
export function takePostLoginRedirect(): string | null {
  try {
    const path = sessionStorage.getItem(STORAGE_KEY)
    sessionStorage.removeItem(STORAGE_KEY)
    return isSafeReturnPath(path) ? path : null
  } catch {
    return null
  }
}
