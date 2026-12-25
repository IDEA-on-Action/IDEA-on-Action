/**
 * Pages Functions 공용: 빌드할 때 함께 올린 콘텐츠 파일(/content/*.json) 읽기
 */

import { publishedSitePosts, type SitePost } from '../../src/lib/site-content'
import type { FunctionContext } from './api'

/** 파일이 없거나 읽지 못하면 빈 목록을 돌려준다(없는 주소에는 HTML 화면이 올 수 있다) */
export async function readContent<T>(context: FunctionContext, name: 'posts' | 'social'): Promise<T[]> {
  if (!context.env.ASSETS) return []
  try {
    const response = await context.env.ASSETS.fetch(new URL(`/content/${name}.json`, context.request.url))
    if (!response.ok) return []
    const json: unknown = await response.json()
    return Array.isArray(json) ? (json as T[]) : []
  } catch {
    return []
  }
}

export async function readSitePosts(context: FunctionContext): Promise<SitePost[]> {
  return publishedSitePosts(await readContent<SitePost>(context, 'posts'))
}
