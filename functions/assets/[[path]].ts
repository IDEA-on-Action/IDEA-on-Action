/**
 * /assets/*
 *
 * 빌드 파일은 이름에 해시가 들어가 있어 _headers 가 1년 immutable 캐시를 붙인다.
 * 그런데 없는 파일을 요청하면 SPA 규칙(/* → /index.html 200)이 index.html 을 200 으로 돌려주고,
 * 같은 1년 캐시가 붙어서 엣지와 방문자 브라우저에 HTML 이 JS 자리로 고정된다
 * (2026-12-07 운영에서 실제로 일어나 사이트가 빈 화면이 됐다).
 * 그래서 /assets 아래의 HTML 응답은 404 로 바꾸고 캐시하지 않게 한다. 있는 파일은 그대로 넘긴다.
 */

import type { FunctionContext } from '../_shared/api'

export async function onRequest(context: FunctionContext): Promise<Response> {
  const response = await context.next()
  const contentType = response.headers.get('content-type') ?? ''
  if (!contentType.includes('text/html')) return response

  return new Response('Not Found', {
    status: 404,
    headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' },
  })
}
