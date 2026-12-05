import { describe, it, expect } from 'vitest'
import {
  DEFAULT_BLOG_AUTHOR,
  formatBlogDate,
  isPublishedPost,
  matchesBlogSearch,
  toPublicBlogPost,
  toPublicBlogPosts,
  isAfterBlogCutoff,
  BLOG_PUBLIC_SINCE,
} from '@/lib/blog-public'

const published = {
  id: 'p1',
  slug: 'first-post',
  title: 'First post',
  title_ko: '첫 글',
  excerpt: 'English excerpt',
  excerpt_ko: '요약',
  content: 'English body',
  content_ko: '본문',
  status: 'published',
  published_at: '2026-12-01T00:30:00.000Z',
  updated_at: '2026-12-02T00:00:00.000Z',
  featured_image: null,
  author: { id: 'u1', name: '작성자', email: 'writer@example.com' },
  category: { id: 'c1', name: '소식' },
  tags: [{ id: 't1', name: 'AI' }, { id: 't2', name: '' }],
}

describe('toPublicBlogPost', () => {
  it('게시 상태인 글을 공개 화면용으로 바꾼다', () => {
    const post = toPublicBlogPost(published)
    expect(post).not.toBeNull()
    expect(post?.slug).toBe('first-post')
    expect(post?.categoryName).toBe('소식')
    expect(post?.tags).toEqual(['AI'])
    expect(post?.authorName).toBe('작성자')
  })

  it('한국어 칸이 있으면 그 값을 먼저 쓰고, 없으면 기본 칸을 쓴다', () => {
    expect(toPublicBlogPost(published)?.title).toBe('첫 글')
    expect(toPublicBlogPost(published)?.content).toBe('본문')
    const fallback = toPublicBlogPost({ ...published, title_ko: '', content_ko: undefined, excerpt_ko: null })
    expect(fallback?.title).toBe('First post')
    expect(fallback?.content).toBe('English body')
    expect(fallback?.excerpt).toBe('English excerpt')
  })

  it('게시 상태가 아닌 글은 내보내지 않는다', () => {
    expect(toPublicBlogPost({ ...published, status: 'draft' })).toBeNull()
    expect(toPublicBlogPost({ ...published, status: 'archived' })).toBeNull()
    expect(toPublicBlogPost({ ...published, status: undefined })).toBeNull()
    expect(toPublicBlogPost(null)).toBeNull()
    expect(isPublishedPost(published)).toBe(true)
  })

  it('주소 이름이 없는 글은 내보내지 않는다', () => {
    expect(toPublicBlogPost({ ...published, slug: '' })).toBeNull()
  })

  it('작성자의 메일 주소를 결과에 담지 않는다', () => {
    const post = toPublicBlogPost(published)
    expect(JSON.stringify(post)).not.toContain('writer@example.com')
    const noName = toPublicBlogPost({ ...published, author: { email: 'writer@example.com' } })
    expect(noName?.authorName).toBe(DEFAULT_BLOG_AUTHOR)
    expect(JSON.stringify(noName)).not.toContain('writer@example.com')
  })
})

describe('개편 기준일', () => {
  it('기준일보다 먼저 게시한 글은 내보내지 않는다', () => {
    expect(BLOG_PUBLIC_SINCE).not.toBeNull()
    expect(toPublicBlogPost({ ...published, published_at: '2025-12-14T00:00:00.000Z' })).toBeNull()
    expect(toPublicBlogPost({ ...published, published_at: null })).toBeNull()
    expect(toPublicBlogPost(published)).not.toBeNull()
  })

  it('기준일이 없으면 게시일과 관계없이 내보낸다', () => {
    expect(toPublicBlogPost({ ...published, published_at: '2025-12-14T00:00:00.000Z' }, null)).not.toBeNull()
    expect(isAfterBlogCutoff(null, null)).toBe(true)
  })

  it('기준일 경계를 한국 시간으로 판정한다', () => {
    const since = '2026-12-01T00:00:00+09:00'
    expect(isAfterBlogCutoff('2026-11-30T15:00:00.000Z', since)).toBe(true)
    expect(isAfterBlogCutoff('2026-11-30T14:59:59.000Z', since)).toBe(false)
    expect(isAfterBlogCutoff('not-a-date', since)).toBe(false)
  })
})

describe('toPublicBlogPosts', () => {
  it('게시한 글만 남기고 게시일이 늦은 글부터 늘어놓는다', () => {
    const posts = toPublicBlogPosts([
      { ...published, id: 'a', slug: 'old', published_at: '2026-12-01T01:00:00.000Z' },
      { ...published, id: 'b', slug: 'draft', status: 'draft' },
      { ...published, id: 'c', slug: 'new', published_at: '2026-12-03T00:00:00.000Z' },
    ])
    expect(posts.map((p) => p.slug)).toEqual(['new', 'old'])
  })

  it('목록이 아니면 빈 목록을 돌려준다', () => {
    expect(toPublicBlogPosts(undefined)).toEqual([])
    expect(toPublicBlogPosts({})).toEqual([])
  })
})

describe('formatBlogDate', () => {
  it('한국 시간 기준 날짜를 YYYY-MM-DD 로 적는다', () => {
    expect(formatBlogDate('2026-12-01T00:30:00.000Z')).toBe('2026-12-01')
    expect(formatBlogDate('2026-12-01T16:00:00.000Z')).toBe('2026-12-02')
  })

  it('읽을 수 없는 값이면 빈 문자열을 돌려준다', () => {
    expect(formatBlogDate(null)).toBe('')
    expect(formatBlogDate('not-a-date')).toBe('')
  })
})

describe('matchesBlogSearch', () => {
  const post = toPublicBlogPost(published)!

  it('제목, 요약, 분류, 태그에서 검색어를 찾는다', () => {
    expect(matchesBlogSearch(post, '첫')).toBe(true)
    expect(matchesBlogSearch(post, 'ai')).toBe(true)
    expect(matchesBlogSearch(post, '소식')).toBe(true)
    expect(matchesBlogSearch(post, '없는말')).toBe(false)
  })

  it('검색어가 비어 있으면 모두 맞는 것으로 본다', () => {
    expect(matchesBlogSearch(post, '  ')).toBe(true)
  })
})
