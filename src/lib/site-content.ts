/**
 * 저장소에 둔 글(content/posts/*.md)과 SNS 게시 목록(content/social.json)의 해석과 검사
 *
 * 화면, Pages Functions, 빌드(vite.config.ts), 검사 스크립트가 같은 규칙을 쓴다.
 * 그래서 브라우저 전용 API 와 경로 별칭(@/)을 쓰지 않는다.
 *
 * 머리말은 `이름: 값` 한 줄 형식과 `- 값` 목록만 받는다. 출처는 `- 제목 | 주소` 로 적는다.
 */

import { type PublicBlogPost, DEFAULT_BLOG_AUTHOR } from './blog-public'

/** 에이전트가 검사를 통과하면 승인 없이 공개해도 되는 분류 (2026-12-25 대표 결정) */
export const AUTO_PUBLISH_CATEGORIES = ['기술 동향', '개발 소식'] as const

/** 저장소 글에 쓰는 분류. 새 분류는 여기에 더한 뒤 쓴다 */
export const POST_CATEGORIES = [...AUTO_PUBLISH_CATEGORIES, '운영 기록', '제품 설계', '개념 설명', '검증'] as const

export const POST_PRODUCTS = ['fde-platform', 'ardp', 'ai-operating-partner'] as const
export type PostProduct = (typeof POST_PRODUCTS)[number]

export interface PostSource {
  title: string
  url: string
}

export interface SitePost extends PublicBlogPost {
  publishedAt: string
  product: PostProduct | null
  sources: PostSource[]
}

type FrontMatter = Record<string, string | string[]>

export function isAutoPublishCategory(category: string | null): boolean {
  return (AUTO_PUBLISH_CATEGORIES as readonly string[]).includes(category ?? '')
}

export function parseFrontMatter(raw: string): { data: FrontMatter; body: string } | null {
  const match = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(raw.replace(/\r\n?/g, '\n'))
  if (!match) return null
  const data: FrontMatter = {}
  let listKey: string | null = null
  for (const line of match[1].split('\n')) {
    if (!line.trim()) continue
    const item = /^\s*-\s+(.*)$/.exec(line)
    if (item) {
      if (!listKey) return null
      ;(data[listKey] as string[]).push(item[1].trim())
      continue
    }
    const pair = /^([A-Za-z]+):\s*(.*)$/.exec(line)
    if (!pair) return null
    const value = pair[2].trim()
    listKey = value ? null : pair[1]
    data[pair[1]] = value || []
  }
  return { data, body: match[2].trim() }
}

const asText = (value: string | string[] | undefined): string => (typeof value === 'string' ? value : '')
const asList = (value: string | string[] | undefined): string[] => (Array.isArray(value) ? value : [])

function parseSource(line: string): PostSource | null {
  const at = line.lastIndexOf('|')
  if (at < 0) return null
  const title = line.slice(0, at).trim()
  const url = line.slice(at + 1).trim()
  return title && /^https:\/\/\S+$/.test(url) ? { title, url } : null
}

/** 시간대가 없는 게시 시각은 읽는 곳마다 달라지므로 받지 않는다 */
const DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:Z|[+-]\d{2}:\d{2})$/

function toIso(value: string): string | null {
  if (!DATE_TIME.test(value)) return null
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

const escapeLinkText = (value: string) => value.replace(/[[\]]/g, '\\$&')

/** 본문 뒤에 출처와 작성 방법을 붙인다. 화면, RSS, 검색용 HTML 이 같은 본문을 쓴다 */
function withNotes(body: string, category: string, sources: PostSource[]): string {
  const parts = [body]
  if (sources.length) {
    parts.push(`## 출처\n\n${sources.map(({ title, url }) => `- [${escapeLinkText(title)}](${url})`).join('\n')}`)
  }
  if (isAutoPublishCategory(category)) {
    parts.push('이 글은 AI 에이전트가 쓰고 정해 둔 검사를 거쳐 공개했습니다. 잘못된 내용은 [문의](/connect/inquiry)로 알려 주세요.')
  }
  return parts.join('\n\n')
}

/** 파일 한 개를 해석한다. 문제가 하나라도 있으면 post 는 null 이다 */
export function parseSitePost(fileName: string, raw: string): { post: SitePost | null; errors: string[] } {
  const parsed = parseFrontMatter(raw)
  if (!parsed) return { post: null, errors: ['머리말을 읽지 못했습니다'] }
  const { data, body } = parsed
  const errors: string[] = []

  const title = asText(data.title)
  const slug = asText(data.slug)
  const excerpt = asText(data.excerpt)
  const category = asText(data.category)
  const image = asText(data.image)
  const product = asText(data.product)
  const publishedAt = toIso(asText(data.publishedAt))
  const updatedAt = data.updatedAt === undefined ? publishedAt : toIso(asText(data.updatedAt))
  const sources = asList(data.sources).map(parseSource)

  if (!title) errors.push('title 이 없습니다')
  if (!excerpt) errors.push('excerpt 가 없습니다')
  if (!body) errors.push('본문이 없습니다')
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) errors.push('slug 는 영문 소문자, 숫자, 하이픈으로 적습니다')
  if (!(POST_CATEGORIES as readonly string[]).includes(category)) errors.push(`정하지 않은 분류입니다: ${category}`)
  if (!publishedAt) errors.push('publishedAt 은 시간대까지 적습니다 (예: 2026-12-28T08:00:00+09:00)')
  if (!updatedAt) errors.push('updatedAt 은 시간대까지 적습니다')
  if (product && !(POST_PRODUCTS as readonly string[]).includes(product)) errors.push(`정하지 않은 제품입니다: ${product}`)
  if (image && !/^(?:https:\/\/|\/(?!\/))/.test(image)) errors.push('image 는 https 주소나 사이트 안 주소로 적습니다')
  if (sources.includes(null)) errors.push('sources 는 `- 제목 | https 주소` 로 적습니다')
  if (category === '기술 동향' && sources.length === 0) errors.push('기술 동향 글에는 출처가 있어야 합니다')

  const kstDate = publishedAt && new Date(Date.parse(publishedAt) + 9 * 60 * 60 * 1000).toISOString().slice(0, 10)
  if (kstDate && fileName !== `${kstDate}-${slug}.md`) errors.push(`파일 이름은 ${kstDate}-${slug}.md 이어야 합니다`)

  if (errors.length || !publishedAt || !updatedAt) return { post: null, errors }
  const validSources = sources.filter((source): source is PostSource => source !== null)
  return {
    errors,
    post: {
      id: `site-${slug}`,
      slug,
      title,
      excerpt,
      content: withNotes(body, category, validSources),
      featuredImage: image || null,
      publishedAt,
      updatedAt,
      categoryName: category,
      tags: asList(data.tags),
      authorName: DEFAULT_BLOG_AUTHOR,
      product: (product || null) as PostProduct | null,
      sources: validSources,
    },
  }
}

const byNewest = (a: PublicBlogPost, b: PublicBlogPost) =>
  (Date.parse(b.publishedAt ?? '') || 0) - (Date.parse(a.publishedAt ?? '') || 0)

/** 글 묶음을 해석한다. 잘못된 파일이 있으면 예외를 던져 빌드를 멈춘다 */
export function buildSitePosts(files: Record<string, string>): SitePost[] {
  const problems: string[] = []
  const seen = new Map<string, string>()
  const posts: SitePost[] = []
  for (const [path, raw] of Object.entries(files)) {
    const fileName = path.split('/').pop() ?? path
    const { post, errors } = parseSitePost(fileName, raw)
    problems.push(...errors.map((error) => `${fileName}: ${error}`))
    if (!post) continue
    if (seen.has(post.slug)) problems.push(`${fileName}: slug 가 ${seen.get(post.slug)} 와 같습니다`)
    seen.set(post.slug, fileName)
    posts.push(post)
  }
  if (problems.length) throw new Error(`저장소 글을 확인해 주세요.\n${problems.join('\n')}`)
  return posts.sort(byNewest)
}

/** 게시 시각이 지난 글만 남긴다. 시각이 지나면 다시 배포하지 않아도 공개된다 */
export function publishedSitePosts<T extends { publishedAt: string }>(posts: T[], now: number = Date.now()): T[] {
  return posts.filter((post) => Date.parse(post.publishedAt) <= now)
}

/** 저장소 글과 관리자 화면 글을 합친다. 주소 이름이 같으면 저장소 글을 쓴다 */
export function mergePosts(sitePosts: PublicBlogPost[], apiPosts: PublicBlogPost[]): PublicBlogPost[] {
  const slugs = new Set(sitePosts.map((post) => post.slug))
  return [...sitePosts, ...apiPosts.filter((post) => !slugs.has(post.slug))].sort(byNewest)
}

/** 게시물 ID(예: 202652-LI-01)의 채널 코드 */
export const SOCIAL_CHANNELS: Record<string, { source: string; label: string }> = {
  LI: { source: 'linkedin', label: '링크드인' },
  LP: { source: 'linkedin-page', label: '링크드인 회사 페이지' },
  IG: { source: 'instagram', label: '인스타그램' },
  TH: { source: 'threads', label: 'Threads' },
  IF: { source: 'inflearn', label: '인프런' },
}

export interface SocialPost {
  id: string
  /** 화면에 적는 글 첫 문장 */
  title: string
  /** SNS 게시물 주소 */
  url: string
  /** YYYY-MM-DD */
  date: string
  /** 짧은 주소(/s/<ID>)가 열 사이트 안 주소. 없으면 /links */
  target?: string
}

const SOCIAL_ID = /^(\d{6})-([A-Z]{2})-(\d{2})$/

export function parseSocialId(id: string): { id: string; source: string; label: string } | null {
  const normalized = id.trim().toUpperCase()
  const channel = SOCIAL_CHANNELS[SOCIAL_ID.exec(normalized)?.[2] ?? '']
  return channel ? { id: normalized, ...channel } : null
}

const isSitePath = (value: string) => /^\/(?![/\\])[^\s\\]*$/.test(value)

/** SNS 게시 목록의 문제를 돌려준다 */
export function checkSocialPosts(posts: SocialPost[]): string[] {
  const seen = new Set<string>()
  return posts.flatMap((post) => {
    const errors: string[] = []
    if (parseSocialId(post.id)?.id !== post.id) errors.push('ID 형식이 다릅니다')
    if (seen.has(post.id)) errors.push('ID 가 겹칩니다')
    seen.add(post.id)
    if (!post.title) errors.push('title 이 없습니다')
    if (!/^https:\/\/\S+$/.test(post.url)) errors.push('url 은 https 주소로 적습니다')
    if (!/^\d{4}-\d{2}-\d{2}$/.test(post.date)) errors.push('date 는 YYYY-MM-DD 로 적습니다')
    if (post.target !== undefined && !isSitePath(post.target)) errors.push('target 은 사이트 안 주소로 적습니다')
    return errors.map((error) => `${post.id}: ${error}`)
  })
}

/**
 * SNS 짧은 주소가 열 사이트 안 주소를 만든다.
 * 어느 게시물에서 왔는지 방문 통계에 남도록 utm 값을 붙인다. ID 형식이 다르면 null.
 */
export function resolveSocialTarget(rawId: string, posts: SocialPost[]): string | null {
  const social = parseSocialId(rawId)
  if (!social) return null
  const target = posts.find((post) => post.id === social.id)?.target
  const url = new URL(target && isSitePath(target) ? target : '/links', 'https://site.invalid')
  url.searchParams.set('utm_source', social.source)
  url.searchParams.set('utm_medium', 'social')
  url.searchParams.set('utm_campaign', social.id)
  return `${url.pathname}${url.search}${url.hash}`
}
