/**
 * /rss.xml
 *
 * 요청을 받을 때 공개 글 목록을 읽어 최신 글 RSS 를 만든다.
 * 글 목록을 읽지 못하면 503 을 돌려준다(빈 RSS 를 정상 응답으로 내보내지 않는다).
 */

import { buildRssXml, parsePostListResponse } from '../src/lib/blog-server'
import { fetchBlogApi, type FunctionContext } from './_shared/api'

export async function onRequestGet(context: FunctionContext): Promise<Response> {
  const result = await fetchBlogApi(context.env, '/api/v1/blog/posts?status=published&limit=100')
  if (!result.reached || result.status !== 200) {
    return new Response('RSS 를 만들지 못했습니다. 잠시 뒤에 다시 시도해 주세요.', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Retry-After': '300' },
    })
  }
  return new Response(buildRssXml(parsePostListResponse(result.json)), {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  })
}
