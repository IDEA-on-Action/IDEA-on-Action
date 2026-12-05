/**
 * /sitemap.xml
 *
 * 빌드할 때 만든 사이트맵에 지금 공개된 글 주소를 넣어 돌려준다.
 * 글 목록을 읽지 못하면 빌드 때 만든 사이트맵을 그대로 돌려준다.
 */

import { mergeSitemap, parsePostListResponse } from '../src/lib/blog-server'
import { fetchBlogApi, type FunctionContext } from './_shared/api'

export async function onRequestGet(context: FunctionContext): Promise<Response> {
  const built = await context.next()
  if (!built.ok) return built

  const result = await fetchBlogApi(context.env, '/api/v1/blog/posts?status=published&limit=1000')
  if (!result.reached || result.status !== 200) return built

  const xml = mergeSitemap(await built.text(), parsePostListResponse(result.json))
  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  })
}
