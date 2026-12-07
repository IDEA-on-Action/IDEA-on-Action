import { describe, expect, it } from 'vitest'
import { onRequest } from '../../../../functions/assets/[[path]]'

const contextWith = (response: Response) =>
  ({
    request: new Request('https://www.ideaonaction.ai/assets/x.js'),
    env: {},
    params: {},
    next: async () => response,
  }) as never

describe('/assets/* 응답 보정', () => {
  it('SPA 대체 응답(HTML)은 404 로 바꾸고 캐시하지 않는다', async () => {
    const res = await onRequest(
      contextWith(
        new Response('<!doctype html>', {
          headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=31536000, immutable' },
        }),
      ),
    )
    expect(res.status).toBe(404)
    expect(res.headers.get('cache-control')).toBe('no-store')
    expect(res.headers.get('content-type')).not.toContain('text/html')
  })

  it('있는 파일(JS·CSS)은 그대로 넘긴다', async () => {
    for (const type of ['application/javascript', 'text/css; charset=utf-8']) {
      const original = new Response('x', { headers: { 'content-type': type, 'cache-control': 'public, max-age=31536000, immutable' } })
      const res = await onRequest(contextWith(original))
      expect(res).toBe(original)
    }
  })
})
