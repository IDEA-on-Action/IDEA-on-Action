import { describe, expect, it } from 'vitest'
import {
  buildSitePosts,
  checkSocialPosts,
  mergePosts,
  parseSitePost,
  publishedSitePosts,
  resolveSocialTarget,
  type SocialPost,
} from '@/lib/site-content'
import { readSiteContent } from '../../../scripts/build/site-content-plugin'
import { autoPublishProblems } from '../../../scripts/guards/check-auto-publish'

const NAME = '2026-12-28-sample-post.md'
const raw = (over: Record<string, string> = {}, body = '본문입니다.') => {
  const fields: Record<string, string> = {
    title: '제목: 부제',
    slug: 'sample-post',
    excerpt: '요약입니다.',
    category: '기술 동향',
    publishedAt: '2026-12-28T00:30:00+09:00',
    tags: '\n  - AI',
    sources: '\n  - 발표 원문 | https://example.com/a',
    ...over,
  }
  return `---\n${Object.entries(fields).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join('\n')}\n---\n\n${body}\n`
}

describe('저장소 콘텐츠 파일', () => {
  it('실제 글과 SNS 목록이 모두 형식에 맞는다', () => {
    const { posts, social } = readSiteContent(process.cwd())
    expect(posts.length).toBeGreaterThan(0)
    expect(social.length).toBeGreaterThan(0)
    const slugs = posts.map((post) => `/blog/${post.slug}`)
    social.filter((item) => item.target?.startsWith('/blog/')).forEach((item) => expect(slugs).toContain(item.target))
  })
})

describe('parseSitePost', () => {
  it('머리말과 본문을 공개 글로 바꾸고 출처와 작성 방법을 붙인다', () => {
    const { post, errors } = parseSitePost(NAME, raw())
    expect(errors).toEqual([])
    expect(post).toMatchObject({ slug: 'sample-post', title: '제목: 부제', publishedAt: '2026-12-27T15:30:00.000Z', tags: ['AI'] })
    expect(post?.content).toContain('- [발표 원문](https://example.com/a)')
    expect(post?.content).toContain('AI 에이전트가 쓰고')
  })

  it('사람이 승인하는 분류에는 작성 방법 문구를 붙이지 않는다', () => {
    expect(parseSitePost(NAME, raw({ category: '검증', sources: '' })).post?.content).toBe('본문입니다.')
  })

  it.each([
    ['출처 없는 동향 글', { sources: '' }],
    ['https 가 아닌 출처', { sources: '\n  - 원문 | http://example.com' }],
    ['정하지 않은 분류', { category: '잡담' }],
    ['시간대 없는 날짜', { publishedAt: '2026-12-28T09:00:00' }],
    ['파일 이름과 다른 날짜', { publishedAt: '2026-12-29T09:00:00+09:00' }],
    ['잘못된 주소 이름', { slug: 'Sample_Post' }],
    ['안전하지 않은 이미지', { image: 'javascript:alert(1)' }],
    ['없는 제품', { product: 'unknown' }],
  ])('%s은 받지 않는다', (_, over) => {
    const { post, errors } = parseSitePost(NAME, raw(over))
    expect(post).toBeNull()
    expect(errors.length).toBeGreaterThan(0)
  })

  it('잘못된 파일이나 겹치는 주소 이름이 있으면 빌드를 멈춘다', () => {
    expect(() => buildSitePosts({ [NAME]: '머리말 없음' })).toThrow(NAME)
    const other = raw({ publishedAt: '2026-12-29T09:00:00+09:00' })
    expect(() => buildSitePosts({ [NAME]: raw(), '2026-12-29-sample-post.md': other })).toThrow('slug')
  })
})

describe('공개 시각과 합치기', () => {
  it('게시 시각이 지난 글만 남긴다', () => {
    const posts = buildSitePosts({ [NAME]: raw() })
    const at = Date.parse(posts[0].publishedAt)
    expect(publishedSitePosts(posts, at - 1)).toEqual([])
    expect(publishedSitePosts(posts, at)).toHaveLength(1)
  })

  it('주소 이름이 같으면 저장소 글을 쓰고 최신순으로 놓는다', () => {
    const [post] = buildSitePosts({ [NAME]: raw() })
    const api = [{ ...post, id: 'a', title: '옛 글' }, { ...post, id: 'b', slug: 'newer', publishedAt: '2027-01-01T00:00:00Z' }]
    expect(mergePosts([post], api).map((item) => item.id)).toEqual(['b', post.id])
  })
})

describe('SNS 짧은 주소', () => {
  const posts: SocialPost[] = [
    { id: '202652-LI-01', title: '글', url: 'https://example.com', date: '2026-12-21', target: '/blog/a?x=1#part' },
    { id: '202652-TH-01', title: '글', url: 'https://example.com', date: '2026-12-24', target: '//evil.example' },
  ]

  it('목록의 목적지에 유입 값을 붙인다', () => {
    expect(resolveSocialTarget('202652-li-01', posts)).toBe(
      '/blog/a?x=1&utm_source=linkedin&utm_medium=social&utm_campaign=202652-LI-01#part',
    )
  })

  it('목적지가 없거나 사이트 밖이면 채널 안내로 보낸다', () => {
    expect(resolveSocialTarget('202652-IG-09', posts)).toMatch(/^\/links\?utm_source=instagram/)
    expect(resolveSocialTarget('202652-TH-01', posts)).toMatch(/^\/links\?utm_source=threads/)
  })

  it('형식이 다른 ID 는 받지 않는다', () => {
    for (const id of ['', '202652-XX-01', '//evil.example', '202652-LI-01/..']) expect(resolveSocialTarget(id, posts)).toBeNull()
  })

  it('목록의 잘못된 항목을 찾는다', () => {
    expect(checkSocialPosts([posts[0]])).toEqual([])
    expect(checkSocialPosts([posts[0], posts[0]])).toHaveLength(1)
    expect(checkSocialPosts([posts[1]])).toHaveLength(1)
  })
})

describe('자동 공개 범위', () => {
  const file = `content/posts/${NAME}`
  const added = (after: string, name = file) => [{ status: 'A', file: name, before: null, after }]

  it('기술 동향과 개발 소식 글만 통과한다', () => {
    expect(autoPublishProblems(added(raw()))).toEqual([])
    expect(autoPublishProblems(added(raw({ category: '개발 소식', sources: '' })))).toEqual([])
    expect(autoPublishProblems(added(raw({ category: '운영 기록' })))).toHaveLength(1)
  })

  it('다른 파일이 섞이거나, 글을 지우거나, 다른 분류를 바꾼 변경은 막는다', () => {
    expect(autoPublishProblems([...added(raw()), ...added('x', 'src/App.tsx')])).toHaveLength(1)
    expect(autoPublishProblems([{ status: 'D', file, before: raw(), after: null }])).toHaveLength(1)
    expect(autoPublishProblems([{ status: 'M', file, before: raw({ category: '운영 기록' }), after: raw() }])).toHaveLength(1)
    expect(autoPublishProblems([])).toHaveLength(1)
  })

  it.each(['가격은 1,200만 원입니다', '비용 300원', '010-1234-5678', 'a.b@example.com', '앞 — 뒤', '| a | b |', '<b>굵게</b>'])(
    '%s 이 들어 있으면 막는다',
    (text) => expect(autoPublishProblems(added(raw({}, text)))).toHaveLength(1),
  )

  it('금액이 아닌 숫자는 막지 않는다', () => {
    expect(autoPublishProblems(added(raw({}, '임원 858명 가운데 82%가 2026년 6월에 답했습니다. 3원칙과 5원소를 봅니다.')))).toEqual([])
  })
})
