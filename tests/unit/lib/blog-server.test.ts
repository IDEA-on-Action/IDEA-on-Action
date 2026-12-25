import { describe, expect, it } from 'vitest'
import {
  buildPostHead,
  buildRssXml,
  markdownToHtml,
  mergeSitemap,
  parsePostListResponse,
  parsePostResponse,
  renderArticleHtml,
  safeUrl,
} from '@/lib/blog-server'

const raw = (over: Record<string, unknown> = {}) => ({
  id: 'p1',
  slug: 'first-post',
  title: '첫 글 <제목>',
  excerpt: '요약 & 설명',
  content: '## 소제목\n\n본문 **강조** 문장입니다.\n\n- 하나\n- 둘\n\n<script>alert(1)</script>',
  status: 'published',
  published_at: '2026-12-03T09:00:00+09:00',
  updated_at: '2026-12-04T09:00:00+09:00',
  ...over,
})

describe('markdownToHtml', () => {
  it('제목, 문단, 목록을 바꾸고 본문 제목은 h2 부터 쓴다', () => {
    const html = markdownToHtml('# 큰 제목\n\n문단 **강조** `코드`\n\n1. 하나\n2. 둘')
    expect(html).toContain('<h2>큰 제목</h2>')
    expect(html).toContain('<p>문단 <strong>강조</strong> <code>코드</code></p>')
    expect(html).toContain('<ol><li>하나</li><li>둘</li></ol>')
  })

  it('본문에 적힌 HTML 태그를 글자로 바꾼다', () => {
    const html = markdownToHtml('<script>alert(1)</script>\n\n<img src=x onerror=alert(1)>')
    expect(html).not.toContain('<script')
    expect(html).not.toContain('<img')
    expect(html).toContain('&lt;script&gt;')
  })

  it('http(s) 와 사이트 안 주소만 링크로 만든다', () => {
    const html = markdownToHtml('[좋음](https://example.com/a?b=1&c=2) [나쁨](javascript:alert(1))')
    expect(html).toContain('<a href="https://example.com/a?b=1&amp;c=2">좋음</a>')
    expect(html).not.toContain('javascript:')
    expect(safeUrl('//evil.example')).toBeNull()
    expect(safeUrl('/blog')).toBe('/blog')
  })

  // 만든 HTML 을 브라우저처럼 읽어, 허용한 태그와 속성만 남았는지 본다
  const ALLOWED: Record<string, string[]> = {
    p: [], h2: [], h3: [], h4: [], h5: [], h6: [], ul: [], ol: [], li: [], blockquote: [],
    pre: [], code: [], strong: [], table: [], thead: [], tbody: [], tr: [], th: [], td: [], a: ['href'], img: ['src', 'alt', 'loading'],
  }
  const unexpected = (html: string): string[] => {
    const root = document.createElement('div')
    root.innerHTML = html
    const found: string[] = []
    root.querySelectorAll('*').forEach((el) => {
      const tag = el.tagName.toLowerCase()
      const attrs = ALLOWED[tag]
      if (!attrs) found.push(`<${tag}>`)
      for (const a of Array.from(el.attributes)) {
        if (!attrs?.includes(a.name)) found.push(`${tag}[${a.name}]`)
      }
      for (const name of ['href', 'src']) {
        const v = el.getAttribute(name)
        if (v !== null && safeUrl(v) !== v) found.push(`${tag}[${name}=${v}]`)
      }
    })
    return found
  }

  it('링크·이미지·코드·강조 문법을 겹쳐 써도 태그나 속성이 새로 생기지 않는다', () => {
    const inputs = [
      // 이미지 주소의 [ 와 뒤쪽 ](...) 이 링크로 묶여 <img> 에 onerror 가 생기던 경우
      '![a](https://x/[) b](https://y/onerror=alert//)',
      '[a](https://x/[) b](https://y/onclick=alert//)',
      '![a](https://x/`) b `c`',
      '[a](https://x/**) **b**',
      '![a**](https://x/) **b](https://y/onerror=alert//)',
      '`[a](https://x/`) b](https://y/onerror=alert//)',
      '**[a](https://x/**) b](https://y/onerror=alert//)',
      '| <img src=x onerror=alert(1)> | [a](javascript:alert) |\n|---|---|\n| **b** | `c` |',
    ]
    for (const md of inputs) {
      expect(unexpected(markdownToHtml(md)), md).toEqual([])
    }
  })

  it('이미지·링크 문법은 그대로 바꾼다', () => {
    expect(markdownToHtml('![설명](https://x/a.png)')).toBe('<p><img src="https://x/a.png" alt="설명" loading="lazy" /></p>')
    expect(markdownToHtml('[![설명](https://x/a.png)](https://y)')).toBe(
      '<p><a href="https://y"><img src="https://x/a.png" alt="설명" loading="lazy" /></a></p>',
    )
    expect(markdownToHtml('[**굵게** `코드`](/blog)')).toBe('<p><a href="/blog"><strong>굵게</strong> <code>코드</code></a></p>')
    expect(markdownToHtml('**[링크](/a)**')).toBe('<p><strong><a href="/a">링크</a></strong></p>')
    expect(markdownToHtml('`[글자](/a) **그대로**`')).toBe('<p><code>[글자](/a) **그대로**</code></p>')
  })

  it('표를 바꾸고, 구분선이 없으면 문단으로 둔다', () => {
    expect(markdownToHtml('| 가 | 나 |\n|---|:---:|\n| **1** | 2 |\n\n뒤 문단')).toMatch(
      /<table><thead><tr><th>가<\/th><th>나<\/th><\/tr><\/thead><tbody><tr><td><strong>1<\/strong><\/td><td>2<\/td><\/tr><\/tbody><\/table>\s*<p>뒤 문단<\/p>/,
    )
    expect(markdownToHtml('| 표가 아닌 줄')).toBe('<p>| 표가 아닌 줄</p>')
  })

  it('코드 구역 안은 바꾸지 않고 글자로만 넣는다', () => {
    const html = markdownToHtml('```\n# 제목 아님 <b>\n```')
    expect(html).toBe('<pre><code># 제목 아님 &lt;b&gt;</code></pre>')
  })
})

describe('parsePostResponse', () => {
  it('{ data } 모양과 글 자체를 모두 읽는다', () => {
    expect(parsePostResponse({ data: raw() })?.slug).toBe('first-post')
    expect(parsePostResponse(raw())?.slug).toBe('first-post')
  })

  it('임시 저장 글과 개편 기준일 이전 글은 null', () => {
    expect(parsePostResponse({ data: raw({ status: 'draft' }) })).toBeNull()
    expect(parsePostResponse({ data: raw({ published_at: '2025-11-01T00:00:00Z' }) })).toBeNull()
    expect(parsePostResponse(null)).toBeNull()
  })

  it('목록 응답에서 공개 글만 남긴다', () => {
    const posts = parsePostListResponse({ data: [raw(), raw({ slug: 'old', published_at: '2025-01-01T00:00:00Z' }), raw({ slug: 'd', status: 'draft' })] })
    expect(posts.map((post) => post.slug)).toEqual(['first-post'])
  })
})

describe('buildPostHead', () => {
  it('제목, 설명, 주소, 구조화 데이터를 만든다', () => {
    const head = buildPostHead(parsePostResponse(raw())!)
    expect(head.title).toBe('첫 글 <제목> | IDEA on Action')
    expect(head.description).toBe('요약 & 설명')
    expect(head.url).toBe('https://www.ideaonaction.ai/blog/first-post')
    expect(head.image).toBe('https://www.ideaonaction.ai/og-image.png?v=2')
    expect(head.jsonLd).not.toContain('<')
    expect(JSON.parse(head.jsonLd)['@type']).toBe('BlogPosting')
  })

  it('요약이 없으면 본문 앞부분으로 설명을 만들고, 대표 이미지가 안전한 주소일 때만 쓴다', () => {
    const head = buildPostHead(parsePostResponse(raw({ excerpt: '', featured_image: '/img/a.png' }))!)
    expect(head.description.startsWith('소제목 본문 강조 문장입니다.')).toBe(true)
    expect(head.image).toBe('https://www.ideaonaction.ai/img/a.png')
    const unsafe = buildPostHead(parsePostResponse(raw({ featured_image: 'javascript:alert(1)' }))!)
    expect(unsafe.image).toBe('https://www.ideaonaction.ai/og-image.png?v=2')
  })
})

describe('renderArticleHtml', () => {
  it('제목을 글자로 바꿔 넣고 본문의 스크립트를 실행되지 않게 한다', () => {
    const html = renderArticleHtml(parsePostResponse(raw())!)
    expect(html).toContain('<h1>첫 글 &lt;제목&gt;</h1>')
    expect(html).toContain('2026-12-03')
    expect(html).not.toContain('<script')
  })
})

describe('buildRssXml', () => {
  it('글 항목과 채널 정보를 넣는다', () => {
    const xml = buildRssXml(parsePostListResponse([raw()]))
    expect(xml).toContain('<title>첫 글 &lt;제목&gt;</title>')
    expect(xml).toContain('<link>https://www.ideaonaction.ai/blog/first-post</link>')
    expect(xml).toContain('<pubDate>Thu, 03 Dec 2026 00:00:00 GMT</pubDate>')
  })

  it('글이 없어도 올바른 채널을 만들고, 20건까지만 넣는다', () => {
    expect(buildRssXml([])).toContain('</channel>')
    const many = parsePostListResponse(Array.from({ length: 25 }, (_, i) => raw({ id: `p${i}`, slug: `post-${i}` })))
    expect(buildRssXml(many).match(/<item>/g)).toHaveLength(20)
  })
})

describe('mergeSitemap', () => {
  const built = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    '  <url>\n    <loc>https://www.ideaonaction.ai/</loc>\n  </url>',
    '  <url>\n    <loc>https://www.ideaonaction.ai/blog</loc>\n  </url>',
    '  <url>\n    <loc>https://www.ideaonaction.ai/blog/removed-post</loc>\n  </url>',
    '</urlset>',
  ].join('\n')

  it('빌드 때 들어간 글 주소를 현재 목록으로 바꾸고 나머지는 그대로 둔다', () => {
    const xml = mergeSitemap(built, parsePostListResponse([raw()]))
    expect(xml).toContain('<loc>https://www.ideaonaction.ai/</loc>')
    expect(xml).toContain('<loc>https://www.ideaonaction.ai/blog</loc>')
    expect(xml).not.toContain('removed-post')
    expect(xml).toContain('<loc>https://www.ideaonaction.ai/blog/first-post</loc>')
    expect(xml).toContain('<lastmod>2026-12-04</lastmod>')
    expect(xml.match(/<\/urlset>/g)).toHaveLength(1)
  })

  it('사이트맵 모양을 읽지 못하면 원문을 그대로 돌려준다', () => {
    expect(mergeSitemap('<html></html>', parsePostListResponse([raw()]))).toBe('<html></html>')
  })
})
