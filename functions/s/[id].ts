/**
 * /s/:id
 *
 * SNS 글에 적는 짧은 주소. 게시물 ID(예: 202652-LI-01)로 사이트 안의 글을 열고,
 * 어느 게시물에서 왔는지 방문 통계에 남도록 utm 값을 붙인다.
 * 목록(content/social.json)에 없는 ID 는 /links 로, 형식이 다른 ID 는 utm 값 없이 /links 로 보낸다.
 */

import { resolveSocialTarget, type SocialPost } from '../../src/lib/site-content'
import { readContent } from '../_shared/content'
import type { FunctionContext } from '../_shared/api'

export async function onRequest(context: FunctionContext): Promise<Response> {
  const posts = await readContent<SocialPost>(context, 'social')
  const target = resolveSocialTarget(String(context.params.id ?? ''), posts) ?? '/links'
  return new Response(null, {
    status: 302,
    headers: {
      Location: new URL(target, context.request.url).toString(),
      // 목록이 바뀌면 바로 따라가도록 저장하지 않는다
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex',
    },
  })
}
