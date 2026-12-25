/**
 * 블로그 주소의 서버 처리용 순수 함수
 *
 * Cloudflare Pages Functions(functions/)가 쓰는 변환을 모아 둔다.
 * - 글 주소(/blog/:slug)의 제목, 설명, 공유용 표시, 구조화 데이터, 본문 HTML
 * - RSS(/rss.xml)
 * - 사이트맵(/sitemap.xml)에 글 주소 더하기
 *
 * 브라우저 전용 API 와 경로 별칭(@/)을 쓰지 않는다. Functions 묶음에 그대로 들어가기 때문이다.
 * 공개 여부 판정(게시 상태, 개편 기준일)은 blog-public.ts 의 것을 그대로 쓴다.
 */

import { formatBlogDate, toPublicBlogPost, toPublicBlogPosts, type PublicBlogPost } from './blog-public'

export const SITE_URL = 'https://www.ideaonaction.ai'
export const SITE_NAME = 'IDEA on Action'
export const BLOG_TITLE = '생각과행동 블로그'
export const DEFAULT_OG_IMAGE = `${SITE_URL}/og-image.png?v=2`
export const RSS_ITEM_LIMIT = 20

/** HTML 과 XML 에 넣을 글자를 바꾼다 */
export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

/** http(s) 주소와 사이트 안 주소(/로 시작)만 통과시킨다. 그 밖은 null */
export function safeUrl(value: string): string | null {
  const url = value.trim()
  if (/^https?:\/\//i.test(url)) return url
  if (url.startsWith('/') && !url.startsWith('//')) return url
  return null
}

/**
 * 한 줄 안의 링크 이미지, 이미지, 링크, 코드, 강조를 찾는다.
 * 같은 위치에서는 앞의 것이 먼저 맞는다(링크 이미지가 링크보다, 이미지가 링크보다 먼저).
 */
const INLINE_TOKEN =
  /\[!\[([^\]]*)\]\(([^)\s]+)\)\]\(([^)\s]+)\)|!\[([^\]]*)\]\(([^)\s]+)\)|\[([^\]]+)\]\(([^)\s]+)\)|`([^`]+)`|\*\*([^*]+)\*\*/g

function renderImage(alt: string, href: string): string {
  const url = safeUrl(href)
  return url ? `<img src="${escapeHtml(url)}" alt="${escapeHtml(alt)}" loading="lazy" />` : escapeHtml(alt)
}

/**
 * 한 줄 안의 강조, 코드, 링크, 이미지를 바꾼다. 입력은 이스케이프하지 않은 원문이다.
 *
 * 원문을 왼쪽부터 한 번만 읽는다. 문법이 아닌 글자는 그 자리에서 escapeHtml 을 거치고,
 * 링크 글자와 강조 안쪽만 이 함수로 다시 처리한다. 만든 HTML 을 다시 정규식으로 훑지 않으므로,
 * 속성 값 안에 태그나 따옴표가 끼어들어 새 속성(onerror 등)이 생기는 일이 없다.
 * 코드(`...`) 안은 글자 그대로 둔다.
 */
function inlineMarkdown(raw: string): string {
  let out = ''
  let last = 0
  for (const m of raw.matchAll(INLINE_TOKEN)) {
    out += escapeHtml(raw.slice(last, m.index))
    last = m.index + m[0].length
    if (m[3] !== undefined) {
      const url = safeUrl(m[3])
      const image = renderImage(m[1], m[2])
      out += url ? `<a href="${escapeHtml(url)}">${image}</a>` : image
    } else if (m[5] !== undefined) {
      out += renderImage(m[4], m[5])
    } else if (m[7] !== undefined) {
      const url = safeUrl(m[7])
      const label = inlineMarkdown(m[6])
      out += url ? `<a href="${escapeHtml(url)}">${label}</a>` : label
    } else if (m[8] !== undefined) {
      out += `<code>${escapeHtml(m[8])}</code>`
    } else {
      out += `<strong>${inlineMarkdown(m[9])}</strong>`
    }
  }
  return out + escapeHtml(raw.slice(last))
}

const tableCells = (row: string): string[] =>
  row.trim().replace(/^\||\|$/g, '').split('|').map((cell) => cell.trim())

/** 표의 첫 줄인지 본다: `|` 로 시작하고 다음 줄이 구분선(|---|---|)이다 */
function isTableStart(lines: string[], index: number): boolean {
  return lines[index].trim().startsWith('|') && /^\|(?:\s*:?-{3,}:?\s*\|)+$/.test((lines[index + 1] ?? '').trim())
}

function renderTable(header: string, rows: string[]): string {
  const line = (row: string, tag: 'th' | 'td') =>
    `<tr>${tableCells(row).map((cell) => `<${tag}>${inlineMarkdown(cell)}</${tag}>`).join('')}</tr>`
  return `<table><thead>${line(header, 'th')}</thead><tbody>${rows.map((row) => line(row, 'td')).join('')}</tbody></table>`
}

/**
 * Markdown 본문을 검색 엔진이 읽을 수 있는 단순한 HTML 로 바꾼다.
 *
 * 화면이 뜨면 React 가 같은 글을 다시 그리므로, 여기서는 제목, 문단, 목록, 표, 인용, 코드만 다룬다.
 * 본문에 적힌 HTML 태그는 실행되지 않게 모두 글자로 바꾼다.
 */
export function markdownToHtml(markdown: string): string {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n')
  const out: string[] = []
  let paragraph: string[] = []
  let list: { tag: 'ul' | 'ol'; items: string[] } | null = null
  let code: string[] | null = null

  const flushParagraph = () => {
    if (paragraph.length) out.push(`<p>${inlineMarkdown(paragraph.join(' '))}</p>`)
    paragraph = []
  }
  const flushList = () => {
    if (list) out.push(`<${list.tag}>${list.items.map((item) => `<li>${item}</li>`).join('')}</${list.tag}>`)
    list = null
  }

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index]
    if (code) {
      if (/^\s*```/.test(line)) {
        out.push(`<pre><code>${escapeHtml(code.join('\n'))}</code></pre>`)
        code = null
      } else {
        code.push(line)
      }
      continue
    }
    if (/^\s*```/.test(line)) {
      flushParagraph()
      flushList()
      code = []
      continue
    }
    const trimmed = line.trim()
    if (!trimmed) {
      flushParagraph()
      flushList()
      continue
    }
    const heading = /^(#{1,6})\s+(.*)$/.exec(trimmed)
    if (heading) {
      flushParagraph()
      flushList()
      // 글 제목이 h1 이므로 본문 제목은 h2 부터 쓴다
      const level = Math.min(6, heading[1].length + 1)
      out.push(`<h${level}>${inlineMarkdown(heading[2])}</h${level}>`)
      continue
    }
    const bullet = /^[-*+]\s+(.*)$/.exec(trimmed)
    const numbered = /^\d+[.)]\s+(.*)$/.exec(trimmed)
    if (bullet || numbered) {
      flushParagraph()
      const tag = bullet ? 'ul' : 'ol'
      if (list && list.tag !== tag) flushList()
      if (!list) list = { tag, items: [] }
      list.items.push(inlineMarkdown((bullet ?? numbered)![1]))
      continue
    }
    flushList()
    if (isTableStart(lines, index)) {
      flushParagraph()
      let end = index + 2
      while (end < lines.length && lines[end].trim().startsWith('|')) end += 1
      out.push(renderTable(lines[index], lines.slice(index + 2, end)))
      index = end - 1
      continue
    }
    if (trimmed.startsWith('>')) {
      flushParagraph()
      out.push(`<blockquote>${inlineMarkdown(trimmed.replace(/^>\s?/, ''))}</blockquote>`)
      continue
    }
    paragraph.push(trimmed)
  }
  if (code) out.push(`<pre><code>${escapeHtml(code.join('\n'))}</code></pre>`)
  flushParagraph()
  flushList()
  return out.join('\n')
}

/** 글 한 건 응답({ data: {...} } 또는 글 자체)을 공개 화면용 글로 바꾼다. 공개 대상이 아니면 null */
export function parsePostResponse(json: unknown): PublicBlogPost | null {
  if (!json || typeof json !== 'object') return null
  const body = json as Record<string, unknown>
  const raw = body.data && typeof body.data === 'object' && !Array.isArray(body.data) ? body.data : body
  return toPublicBlogPost(raw)
}

/** 글 목록 응답({ data: [...] } 또는 배열)을 공개 화면용 글 목록으로 바꾼다 */
export function parsePostListResponse(json: unknown): PublicBlogPost[] {
  if (Array.isArray(json)) return toPublicBlogPosts(json)
  if (!json || typeof json !== 'object') return []
  return toPublicBlogPosts((json as Record<string, unknown>).data)
}

export function postUrl(slug: string, siteUrl: string = SITE_URL): string {
  return `${siteUrl}/blog/${encodeURIComponent(slug)}`
}

export interface PostHead {
  title: string
  description: string
  url: string
  image: string
  publishedAt: string | null
  updatedAt: string | null
  jsonLd: string
}

/** 요약이 없으면 본문 앞부분에서 설명을 만든다 */
function describe(post: PublicBlogPost): string {
  if (post.excerpt) return post.excerpt
  const plain = post.content
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[#>*`|_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return plain.length > 150 ? `${plain.slice(0, 150)}…` : plain
}

/** 글 주소의 머리 부분에 넣을 값 */
export function buildPostHead(post: PublicBlogPost, siteUrl: string = SITE_URL): PostHead {
  const url = postUrl(post.slug, siteUrl)
  const featured = post.featuredImage ? safeUrl(post.featuredImage) : null
  const image = featured ? (featured.startsWith('/') ? `${siteUrl}${featured}` : featured) : `${siteUrl}/og-image.png?v=2`
  const description = describe(post)
  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description,
    url,
    mainEntityOfPage: url,
    image,
    ...(post.publishedAt ? { datePublished: post.publishedAt } : {}),
    ...(post.updatedAt ? { dateModified: post.updatedAt } : {}),
    author: { '@type': 'Organization', name: post.authorName },
    publisher: { '@type': 'Organization', name: SITE_NAME, url: siteUrl },
  }).replace(/</g, '\\u003c')

  return {
    title: `${post.title} | ${SITE_NAME}`,
    description,
    url,
    image,
    publishedAt: post.publishedAt,
    updatedAt: post.updatedAt,
    jsonLd,
  }
}

/** 화면 뿌리 요소 안에 넣을 글 HTML. 화면이 뜨면 React 가 같은 글로 다시 그린다 */
export function renderArticleHtml(post: PublicBlogPost): string {
  const date = formatBlogDate(post.publishedAt)
  const meta = [post.authorName, date].filter(Boolean).map(escapeHtml).join(' · ')
  return [
    '<article data-server-rendered="blog-post" style="max-width:48rem;margin:0 auto;padding:6rem 1rem 4rem;line-height:1.7">',
    `<h1>${escapeHtml(post.title)}</h1>`,
    meta ? `<p>${meta}</p>` : '',
    post.excerpt ? `<p>${escapeHtml(post.excerpt)}</p>` : '',
    markdownToHtml(post.content),
    '</article>',
  ]
    .filter(Boolean)
    .join('\n')
}

function rfc822(value: string | null): string | null {
  if (!value) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date.toUTCString()
}

/** 최신 글 RSS. 글 목록은 게시일이 늦은 글부터 들어온다고 본다 */
export function buildRssXml(posts: PublicBlogPost[], siteUrl: string = SITE_URL): string {
  const items = posts.slice(0, RSS_ITEM_LIMIT).map((post) => {
    const url = postUrl(post.slug, siteUrl)
    const pubDate = rfc822(post.publishedAt)
    return [
      '    <item>',
      `      <title>${escapeHtml(post.title)}</title>`,
      `      <link>${escapeHtml(url)}</link>`,
      `      <guid isPermaLink="true">${escapeHtml(url)}</guid>`,
      pubDate ? `      <pubDate>${pubDate}</pubDate>` : '',
      `      <description>${escapeHtml(describe(post))}</description>`,
      '    </item>',
    ]
      .filter(Boolean)
      .join('\n')
  })
  const latest = rfc822(posts[0]?.publishedAt ?? null)

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '  <channel>',
    `    <title>${escapeHtml(BLOG_TITLE)}</title>`,
    `    <link>${siteUrl}/blog</link>`,
    `    <description>${escapeHtml('생각과행동(IDEA on Action) 블로그의 새 글')}</description>`,
    '    <language>ko</language>',
    `    <atom:link href="${siteUrl}/rss.xml" rel="self" type="application/rss+xml" />`,
    latest ? `    <lastBuildDate>${latest}</lastBuildDate>` : '',
    ...items,
    '  </channel>',
    '</rss>',
    '',
  ]
    .filter((line, index, all) => line !== '' || index === all.length - 1)
    .join('\n')
}

/**
 * 빌드할 때 만든 사이트맵에 지금 공개된 글 주소를 넣는다.
 * 빌드 때 들어간 글 주소(/blog/...)는 지우고 현재 목록으로 바꾼다. 글 목록(/blog) 주소는 그대로 둔다.
 * 현재 목록이 일부뿐이면 keepBuiltPosts 로, 목록에 없는 글의 주소를 남긴다.
 * 사이트맵 모양을 읽지 못하면 원문을 그대로 돌려준다.
 */
export function mergeSitemap(
  staticXml: string,
  posts: PublicBlogPost[],
  { siteUrl = SITE_URL, keepBuiltPosts = false }: { siteUrl?: string; keepBuiltPosts?: boolean } = {},
): string {
  const closing = staticXml.lastIndexOf('</urlset>')
  if (closing < 0) return staticXml

  const blogPrefix = `${siteUrl}/blog/`
  const current = new Set(posts.map((post) => escapeHtml(postUrl(post.slug, siteUrl))))
  const head = staticXml
    .slice(0, closing)
    .replace(/\s*<url>(?:(?!<\/url>)[\s\S])*?<\/url>/g, (block) => {
      const loc = /<loc>([^<]*)<\/loc>/.exec(block)?.[1]?.trim() ?? ''
      return current.has(loc) || (loc.startsWith(blogPrefix) && !keepBuiltPosts) ? '' : block
    })
    .replace(/\s+$/, '')

  const entries = posts.map((post) => {
    const lastmod = formatBlogDate(post.updatedAt ?? post.publishedAt)
    return [
      '  <url>',
      `    <loc>${escapeHtml(postUrl(post.slug, siteUrl))}</loc>`,
      lastmod ? `    <lastmod>${lastmod}</lastmod>` : '',
      '    <changefreq>monthly</changefreq>',
      '    <priority>0.6</priority>',
      '  </url>',
    ]
      .filter(Boolean)
      .join('\n')
  })

  return `${[head, ...entries].join('\n')}\n</urlset>\n`
}
