/**
 * 공개 블로그 화면용 글 변환
 *
 * 글 관리 API(/api/v1/blog)가 내려 주는 글을 공개 화면이 쓰는 모양으로 바꾼다.
 * - 게시(published) 상태가 아닌 글은 공개 화면에 내보내지 않는다.
 * - 한국어 칸(title_ko 등)이 있으면 그 값을 먼저 쓴다.
 * - 작성자는 이름만 쓰고, 메일 주소는 화면에 내보내지 않는다.
 * - 개편 기준일(BLOG_PUBLIC_SINCE)보다 먼저 게시한 글은 내보내지 않는다.
 */

/**
 * 공개 블로그에 내보내는 글의 기준일 (이 날짜 이후에 게시한 글만 보인다).
 *
 * 2026-12 개편 전에 글 관리 기능으로 게시해 둔 글(종전 릴리스 노트와 예시 글)이
 * 새 블로그에 그대로 나오지 않게 하려는 값이다. 이전 글을 관리자 화면에서 정리하면
 * 이 값을 null 로 바꿔 기준일 없이 모든 게시 글을 보여 줄 수 있다.
 * 사이트맵 생성기(scripts/deploy/generate-sitemap.ts)도 같은 값을 쓴다.
 */
export const BLOG_PUBLIC_SINCE: string | null = '2026-12-01T00:00:00+09:00'

/** 게시일이 개편 기준일 이후인지 판정한다. 기준일이 없으면 항상 참 */
export function isAfterBlogCutoff(publishedAt: unknown, since: string | null = BLOG_PUBLIC_SINCE): boolean {
  if (!since) return true
  if (typeof publishedAt !== 'string') return false
  const published = new Date(publishedAt).getTime()
  return !Number.isNaN(published) && published >= new Date(since).getTime()
}

export interface PublicBlogPost {
  id: string
  slug: string
  title: string
  excerpt: string
  content: string
  featuredImage: string | null
  publishedAt: string | null
  updatedAt: string | null
  categoryName: string | null
  tags: string[]
  authorName: string
}

export const DEFAULT_BLOG_AUTHOR = '생각과행동'

type RawRecord = Record<string, unknown>

const text = (value: unknown): string => (typeof value === 'string' ? value.trim() : '')

/** 게시 상태인 글인지 판정한다 */
export function isPublishedPost(raw: unknown): boolean {
  return !!raw && typeof raw === 'object' && (raw as RawRecord).status === 'published'
}

function tagNames(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value
    .map((tag) => (typeof tag === 'string' ? tag : text((tag as RawRecord | null)?.name)))
    .filter((name) => name.length > 0)
}

/** 글 한 건을 공개 화면용으로 바꾼다. 게시 상태가 아니거나, 기준일보다 먼저 게시했거나, 주소 이름이 없으면 null */
export function toPublicBlogPost(
  raw: unknown,
  since: string | null = BLOG_PUBLIC_SINCE,
): PublicBlogPost | null {
  if (!isPublishedPost(raw)) return null
  const post = raw as RawRecord
  if (!isAfterBlogCutoff(post.published_at, since)) return null
  const slug = text(post.slug)
  if (!slug) return null

  const author = (post.author ?? null) as RawRecord | null
  const category = (post.category ?? null) as RawRecord | null

  return {
    id: text(post.id) || slug,
    slug,
    title: text(post.title_ko) || text(post.title),
    excerpt: text(post.excerpt_ko) || text(post.excerpt),
    content: text(post.content_ko) || text(post.content),
    featuredImage: text(post.featured_image) || null,
    publishedAt: text(post.published_at) || null,
    updatedAt: text(post.updated_at) || null,
    categoryName: text(category?.name_ko) || text(category?.name) || null,
    tags: tagNames(post.tags),
    authorName: text(author?.name) || text(author?.display_name) || DEFAULT_BLOG_AUTHOR,
  }
}

/** 글 목록을 공개 화면용으로 바꾸고 게시일이 늦은 글부터 늘어놓는다 */
export function toPublicBlogPosts(raws: unknown): PublicBlogPost[] {
  if (!Array.isArray(raws)) return []
  return raws
    .map((raw) => toPublicBlogPost(raw))
    .filter((post): post is PublicBlogPost => post !== null)
    .sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''))
}

/** 게시일을 YYYY-MM-DD 로 적는다. 읽을 수 없는 값이면 빈 문자열 */
export function formatBlogDate(value: string | null): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  // 한국 시간 기준 날짜
  const kst = new Date(date.getTime() + 9 * 60 * 60 * 1000)
  return kst.toISOString().slice(0, 10)
}

/** 제목, 요약, 분류, 태그에서 검색어를 찾는다 */
export function matchesBlogSearch(post: PublicBlogPost, keyword: string): boolean {
  const needle = keyword.trim().toLowerCase()
  if (!needle) return true
  return [post.title, post.excerpt, post.categoryName ?? '', ...post.tags]
    .some((field) => field.toLowerCase().includes(needle))
}
