/**
 * /sitemap.xml
 *
 * 빌드할 때 만든 사이트맵에 지금 공개된 글 주소를 넣어 돌려준다.
 * 관리자 화면 글 목록을 읽지 못하면 빌드 때 들어간 글 주소를 남기고 저장소 글만 더한다.
 */

import { mergeSitemap, parsePostListResponse } from '../src/lib/blog-server'
import { mergePosts } from '../src/lib/site-content'
import { fetchBlogApi, type FunctionContext } from './_shared/api'
import { readSitePosts } from './_shared/content'

export async function onRequestGet(context: FunctionContext): Promise<Response> {
  const built = await context.next()
  if (!built.ok) return built

  const [sitePosts, result] = await Promise.all([
    readSitePosts(context),
    fetchBlogApi(context.env, '/api/v1/blog/posts?status=published&limit=1000'),
  ])
  const apiOk = result.reached && result.status === 200
  if (!apiOk && sitePosts.length === 0) return built

  const xml = mergeSitemap(
    await built.text(),
    mergePosts(sitePosts, apiOk ? parsePostListResponse(result.json) : []),
    { keepBuiltPosts: !apiOk },
  )
  return new Response(xml, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  })
}
