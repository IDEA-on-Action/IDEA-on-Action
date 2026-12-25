import { afterEach, describe, expect, it, vi } from 'vitest'
import { onRequest as shortLink } from '../../../functions/s/[id]'
import { onRequestGet as rss } from '../../../functions/rss.xml'
import { onRequestGet as sitemap } from '../../../functions/sitemap.xml'
import type { FunctionContext } from '../../../functions/_shared/api'

const sitePost = {
  id: 'site-a', slug: 'a', title: '저장소 글', excerpt: '요약', content: '본문', featuredImage: null,
  publishedAt: '2026-12-10T00:00:00.000Z', updatedAt: '2026-12-10T00:00:00.000Z', categoryName: '기술 동향', tags: [], authorName: '생각과행동',
}
const files: Record<string, unknown> = {
  '/content/posts.json': [sitePost, { ...sitePost, slug: 'future', publishedAt: '2999-01-01T00:00:00.000Z' }],
  '/content/social.json': [{ id: '202652-LI-01', title: '글', url: 'https://example.com', date: '2026-12-21', target: '/blog/a' }],
}

const context = (path: string, params: Record<string, string> = {}, body = files, next = ''): FunctionContext => ({
  request: new Request(`https://www.ideaonaction.ai${path}`),
  env: {
    WORKERS_API_URL: 'https://api.example.com',
    ASSETS: {
      fetch: async (input) => {
        const found = body[new URL(input).pathname]
        return found ? Response.json(found) : new Response('<html></html>', { headers: { 'Content-Type': 'text/html' } })
      },
    },
  },
  params,
  next: async () => new Response(next),
})

const apiDown = () => vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('연결 실패') }))

afterEach(() => vi.unstubAllGlobals())

describe('/s/:id', () => {
  it('게시물 ID 로 정한 글을 연다', async () => {
    const response = await shortLink(context('/s/202652-LI-01', { id: '202652-LI-01' }))
    expect(response.status).toBe(302)
    expect(response.headers.get('Location')).toBe(
      'https://www.ideaonaction.ai/blog/a?utm_source=linkedin&utm_medium=social&utm_campaign=202652-LI-01',
    )
  })

  it('목록을 읽지 못하거나 ID 형식이 달라도 채널 안내를 연다', async () => {
    const noList = await shortLink(context('/s/202652-LI-01', { id: '202652-LI-01' }, {}))
    expect(noList.headers.get('Location')).toContain('/links?utm_source=linkedin')
    const wrong = await shortLink(context('/s/x', { id: '//evil.example' }))
    expect(wrong.headers.get('Location')).toBe('https://www.ideaonaction.ai/links')
  })
})

describe('글 관리 API 를 읽지 못할 때', () => {
  it('RSS 는 공개된 저장소 글로 만들고, 저장소 글도 없으면 503', async () => {
    apiDown()
    const response = await rss(context('/rss.xml'))
    const xml = await response.text()
    expect(response.status).toBe(200)
    expect(xml).toContain('/blog/a</link>')
    expect(xml).not.toContain('future')
    expect((await rss(context('/rss.xml', {}, {}))).status).toBe(503)
  })

  it('사이트맵은 빌드 때 들어간 글 주소를 남기고 저장소 글을 한 번만 더한다', async () => {
    apiDown()
    const url = (slug: string) => `  <url>\n    <loc>https://www.ideaonaction.ai/blog/${slug}</loc>\n  </url>`
    const built = `<urlset>\n${url('built')}\n${url('a')}\n</urlset>`
    const xml = await (await sitemap(context('/sitemap.xml', {}, files, built))).text()
    expect(xml).toContain('/blog/built</loc>')
    expect(xml.match(/\/blog\/a<\/loc>/g)).toHaveLength(1)
    expect(xml).not.toContain('future')
  })
})
