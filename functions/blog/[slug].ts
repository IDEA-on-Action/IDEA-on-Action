/**
 * /blog/:slug
 *
 * index.html 에 글의 제목, 설명, 공유용 표시, 구조화 데이터, 본문을 채워서 돌려준다.
 * - 저장소 글이면 글 관리 API 를 부르지 않는다.
 * - 글을 읽지 못하면(연결 실패, 서버 오류) 손대지 않은 화면을 그대로 돌려준다.
 * - 글이 없거나 공개 대상이 아니면 404 와 noindex 로 돌려준다(화면은 「글을 찾을 수 없습니다」를 그린다).
 */

import { buildPostHead, parsePostResponse, renderArticleHtml } from '../../src/lib/blog-server'
import { fetchBlogApi, type FunctionContext } from '../_shared/api'
import { readSitePosts } from '../_shared/content'

interface RewriterElement {
  setAttribute(name: string, value: string): void
  setInnerContent(content: string, options?: { html?: boolean }): void
  append(content: string, options?: { html?: boolean }): void
}

interface Rewriter {
  on(selector: string, handlers: { element(element: RewriterElement): void }): Rewriter
  transform(response: Response): Response
}

declare const HTMLRewriter: { new (): Rewriter }

const setContent = (value: string) => ({
  element(element: RewriterElement) {
    element.setAttribute('content', value)
  },
})

export async function onRequestGet(context: FunctionContext): Promise<Response> {
  const shell = await context.next()
  const contentType = shell.headers.get('Content-Type') ?? ''
  if (!contentType.includes('text/html')) return shell

  const slug = String(context.params.slug ?? '')
  let post: ReturnType<typeof parsePostResponse> =
    (await readSitePosts(context)).find((item) => item.slug === slug) ?? null
  const result = post ? null : await fetchBlogApi(context.env, `/api/v1/blog/posts/${encodeURIComponent(slug)}`)

  // 글을 읽지 못한 경우: 화면이 직접 다시 읽도록 그대로 둔다
  if (result && (!result.reached || result.status >= 500)) return shell

  let prepared: { head: ReturnType<typeof buildPostHead>; article: string } | null = null
  try {
    if (result) post = result.status === 200 ? parsePostResponse(result.json) : null
    if (post) prepared = { head: buildPostHead(post), article: renderArticleHtml(post) }
  } catch {
    // 변환에 실패하면 서버 처리를 건너뛰고 화면에 맡긴다
    return shell
  }

  if (!post || !prepared) {
    const notFound = new HTMLRewriter()
      .on('meta[name="robots"]', setContent('noindex, nofollow'))
      .transform(shell)
    return new Response(notFound.body, { status: 404, headers: notFound.headers })
  }

  const { head, article } = prepared
  const extraHead = [
    '<meta property="article:published_time" content="' + (head.publishedAt ?? '') + '" />',
    `<script type="application/ld+json">${head.jsonLd}</script>`,
  ]
  if (!head.publishedAt) extraHead.shift()

  return new HTMLRewriter()
    .on('title', {
      element(element) {
        element.setInnerContent(head.title)
      },
    })
    .on('meta[name="description"]', setContent(head.description))
    .on('meta[property="og:title"]', setContent(head.title))
    .on('meta[property="og:description"]', setContent(head.description))
    .on('meta[property="og:type"]', setContent('article'))
    .on('meta[property="og:url"]', setContent(head.url))
    .on('meta[property="og:image"]', setContent(head.image))
    .on('meta[name="twitter:title"]', setContent(head.title))
    .on('meta[name="twitter:description"]', setContent(head.description))
    .on('meta[name="twitter:image"]', setContent(head.image))
    .on('link[rel="canonical"]', {
      element(element) {
        element.setAttribute('href', head.url)
      },
    })
    .on('head', {
      element(element) {
        element.append(extraHead.join('\n'), { html: true })
      },
    })
    .on('div#root', {
      element(element) {
        element.setInnerContent(article, { html: true })
      },
    })
    .transform(shell)
}
