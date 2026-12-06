/**
 * 화면 파일(번들 조각)을 불러오지 못했을 때 한 번 자동으로 새로고침한다.
 *
 * 새 버전을 배포한 직후에는 브라우저가 이전 버전의 파일 이름을 요청하거나
 * 서비스 워커가 교체되는 중이라 조각 파일 로드가 실패할 수 있다.
 * 그대로 두면 사용자는 오류 화면을 보게 되므로, 새로고침으로 새 버전을 받게 한다.
 *
 * 새로고침해도 계속 실패하는 경우 무한 반복하지 않도록, 같은 파일에 대해서는
 * 일정 시간 안에 한 번만 한다. 다른 파일의 실패에는 따로 한 번 새로고침한다.
 */

const STORAGE_KEY = 'chunk-reload-at'

/** 같은 파일 때문에 이 시간 안에 이미 새로고침했다면 다시 하지 않는다 */
export const CHUNK_RELOAD_COOLDOWN_MS = 60_000

interface ChunkReloadDeps {
  /** 실패한 파일을 구분하는 값. 없으면 모든 실패를 하나로 본다 */
  key?: string
  storage?: Pick<Storage, 'getItem' | 'setItem'>
  reload?: () => void
  now?: () => number
}

function readRecord(raw: string | null): Record<string, number> {
  if (!raw) return {}
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
    const record: Record<string, number> = {}
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === 'number') record[k] = v
    }
    return record
  } catch {
    return {}
  }
}

/**
 * 로드 실패 오류에서 실패한 파일 이름을 꺼낸다. 꺼낼 수 없으면 undefined
 * (예: "Failed to fetch dynamically imported module: https://.../assets/About-abc.js")
 */
export function chunkKeyFromError(error: unknown): string | undefined {
  const message = error instanceof Error ? error.message : typeof error === 'string' ? error : ''
  const match = message.match(/[\w.@-]+\.(?:js|css)\b/)
  return match ? match[0] : undefined
}

/**
 * 새로고침을 시도한다. 실제로 새로고침을 요청했으면 true 를 돌려준다.
 */
export function reloadOnceForChunkError(deps: ChunkReloadDeps = {}): boolean {
  const now = deps.now ?? Date.now
  const reload = deps.reload ?? (() => window.location.reload())

  try {
    const storage = deps.storage ?? window.sessionStorage
    const key = deps.key || 'unknown'
    const current = now()
    const record = readRecord(storage.getItem(STORAGE_KEY))
    const last = record[key] || 0
    if (last && current - last < CHUNK_RELOAD_COOLDOWN_MS) {
      return false
    }
    // 오래된 기록은 버리고 이번 새로고침을 적는다
    const fresh: Record<string, number> = { [key]: current }
    for (const [k, at] of Object.entries(record)) {
      if (k !== key && current - at < CHUNK_RELOAD_COOLDOWN_MS) fresh[k] = at
    }
    storage.setItem(STORAGE_KEY, JSON.stringify(fresh))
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
    const payload = (event as Event & { payload?: unknown }).payload
    if (reloadOnceForChunkError({ key: chunkKeyFromError(payload) })) {
      // 새로고침할 것이므로 오류가 화면으로 올라가지 않게 한다
      event.preventDefault()
    }
  })
}
