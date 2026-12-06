/**
 * 화면 파일(번들 조각)을 불러오지 못했을 때 한 번 자동으로 새로고침한다.
 *
 * 새 버전을 배포한 직후에는 브라우저가 이전 버전의 파일 이름을 요청하거나
 * 서비스 워커가 교체되는 중이라 조각 파일 로드가 실패할 수 있다.
 * 그대로 두면 사용자는 오류 화면을 보게 되므로, 새로고침으로 새 버전을 받게 한다.
 *
 * 새로고침해도 계속 실패하는 경우 무한 반복하지 않도록, 일정 시간 안에는 한 번만 한다.
 */

const STORAGE_KEY = 'chunk-reload-at'

/** 이 시간 안에 이미 새로고침했다면 다시 하지 않는다 */
export const CHUNK_RELOAD_COOLDOWN_MS = 60_000

interface ChunkReloadDeps {
  storage?: Pick<Storage, 'getItem' | 'setItem'>
  reload?: () => void
  now?: () => number
}

/**
 * 새로고침을 시도한다. 실제로 새로고침을 요청했으면 true 를 돌려준다.
 */
export function reloadOnceForChunkError(deps: ChunkReloadDeps = {}): boolean {
  const now = deps.now ?? Date.now
  const reload = deps.reload ?? (() => window.location.reload())

  try {
    const storage = deps.storage ?? window.sessionStorage
    const last = Number(storage.getItem(STORAGE_KEY) || 0)
    if (last && now() - last < CHUNK_RELOAD_COOLDOWN_MS) {
      return false
    }
    storage.setItem(STORAGE_KEY, String(now()))
  } catch {
    // 저장소를 쓸 수 없으면 반복을 막을 방법이 없으므로 새로고침하지 않는다
    return false
  }

  reload()
  return true
}

/**
 * Vite 가 동적 import 실패 시 내는 vite:preloadError 이벤트에 자동 새로고침을 연결한다.
 */
export function registerChunkReload(target: Pick<Window, 'addEventListener'> = window): void {
  target.addEventListener('vite:preloadError', (event) => {
    if (reloadOnceForChunkError()) {
      // 새로고침할 것이므로 오류가 화면으로 올라가지 않게 한다
      event.preventDefault()
    }
  })
}
