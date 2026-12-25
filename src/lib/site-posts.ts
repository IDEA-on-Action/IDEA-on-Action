/**
 * 화면에서 쓰는 저장소 글 목록
 *
 * content/posts/*.md 를 빌드할 때 묶음에 넣는다. 글 관리 API 를 읽지 못해도 이 글들은 보인다.
 * 본문까지 들어 있으므로 나중에 불러오는(lazy) 화면에서만 가져다 쓴다.
 */

import { buildSitePosts, publishedSitePosts, type SitePost } from './site-content'

const files = import.meta.glob<string>('/content/posts/*.md', { query: '?raw', import: 'default', eager: true })
const allPosts = buildSitePosts(files)

export function getSitePosts(): SitePost[] {
  return publishedSitePosts(allPosts)
}

export function getSitePost(slug: string | undefined): SitePost | null {
  return getSitePosts().find((post) => post.slug === slug) ?? null
}
