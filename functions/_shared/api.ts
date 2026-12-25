/**
 * Pages Functions 공용: 글 관리 API 호출
 *
 * D1 연결 설정 없이 동작하도록 기존 Workers API(/api/v1/blog)를 호출한다.
 * 이 폴더 이름은 밑줄로 시작하지만 onRequest 를 내보내지 않으므로 주소로 연결되지 않는다.
 */

export interface FunctionEnv {
  /** 글 관리 API 주소. 없으면 운영 주소를 쓴다 */
  WORKERS_API_URL?: string
  /** 빌드 결과 파일. Pages 가 넣어 준다 */
  ASSETS?: { fetch(input: URL | string): Promise<Response> }
}

export interface FunctionContext {
  request: Request
  env: FunctionEnv
  params: Record<string, string | string[]>
  next: () => Promise<Response>
}

const DEFAULT_API_URL = 'https://api.ideaonaction.ai'
const TIMEOUT_MS = 4000

export interface ApiResult {
  /** 응답을 받았는지 여부. 시간 초과나 연결 실패면 false */
  reached: boolean
  status: number
  json: unknown
}

/** 글 관리 API 를 GET 으로 호출한다. 실패해도 예외를 던지지 않는다 */
export async function fetchBlogApi(env: FunctionEnv, path: string): Promise<ApiResult> {
  const base = (env.WORKERS_API_URL || DEFAULT_API_URL).replace(/\/+$/, '')
  try {
    const response = await fetch(`${base}${path}`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    let json: unknown = null
    try {
      json = await response.json()
    } catch {
      json = null
    }
    return { reached: true, status: response.status, json }
  } catch {
    return { reached: false, status: 0, json: null }
  }
}
