/** 공개 글 목록: 저장소 글과 관리자 화면에서 게시한 글을 합친다 */

import { useMemo } from 'react'
import { useBlogPosts } from '@/hooks/cms/useBlogPosts'
import { toPublicBlogPosts } from '@/lib/blog-public'
import { mergePosts } from '@/lib/site-content'
import { getSitePosts } from '@/lib/site-posts'

const LIST_LIMIT = 100

export function usePublicPosts() {
  const { data, isLoading, isError } = useBlogPosts({ filters: { status: 'published' }, limit: LIST_LIMIT })
  const posts = useMemo(() => mergePosts(getSitePosts(), toPublicBlogPosts(data)), [data])
  return { posts, isLoading, isError }
}
