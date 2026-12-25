import { fireEvent, render, screen } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { HelmetProvider } from 'react-helmet-async'
import Blog from '@/pages/Blog'
import BlogPost from '@/pages/BlogPost'
import type { SitePost } from '@/lib/site-content'

const state = vi.hoisted(() => ({
  list: [] as unknown[],
  listError: false,
  post: null as unknown,
  sitePosts: [] as SitePost[],
}))

vi.mock('@/hooks/cms/useBlogPosts', () => ({
  useBlogPosts: () => ({ data: state.list, isLoading: false, isError: state.listError }),
  useBlogPostBySlug: () => ({ data: state.post, isLoading: false }),
}))

vi.mock('@/lib/site-posts', () => ({
  getSitePosts: () => state.sitePosts,
  getSitePost: (slug: string) => state.sitePosts.find((item) => item.slug === slug) ?? null,
}))

vi.mock('@/components/Header', () => ({ default: () => <header>Mock Header</header> }))
vi.mock('@/components/Footer', () => ({ default: () => <footer>Mock Footer</footer> }))
vi.mock('@/components/layouts/PageLayout', () => ({
  PageLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}))

const post = {
  id: 'p1',
  slug: 'first-post',
  title: '첫 글',
  excerpt: '요약입니다',
  content: '## 소제목\n\n본문 문장입니다.',
  status: 'published',
  published_at: '2026-12-01T00:30:00.000Z',
  author: { name: '작성자', email: 'writer@example.com' },
  tags: [{ id: 't1', name: 'AI' }],
}

const sitePost: SitePost = {
  id: 'site-repo-post',
  slug: 'repo-post',
  title: '저장소 글',
  excerpt: '저장소 글 요약',
  content: '저장소 글 본문입니다.',
  featuredImage: null,
  publishedAt: '2026-12-02T00:00:00.000Z',
  updatedAt: '2026-12-02T00:00:00.000Z',
  categoryName: '기술 동향',
  tags: [],
  authorName: '생각과행동',
  product: 'ardp',
  sources: [],
}

const renderAt = (url: string) =>
  render(
    <HelmetProvider>
      <MemoryRouter initialEntries={[url]}>
        <Routes>
          <Route path="/blog" element={<Blog />} />
          <Route path="/blog/:slug" element={<BlogPost />} />
        </Routes>
      </MemoryRouter>
    </HelmetProvider>
  )

describe('블로그 목록', () => {
  beforeEach(() => {
    state.list = []
    state.listError = false
    state.post = null
    state.sitePosts = []
  })

  it('게시한 글이 없으면 안내 문구를 보여 준다', () => {
    renderAt('/blog')
    expect(screen.getByText('아직 게시한 글이 없습니다.')).toBeInTheDocument()
  })

  it('게시한 글만 카드로 보여 주고 글 주소로 연결한다', () => {
    state.list = [post, { ...post, id: 'p2', slug: 'draft-post', title: '초안 글', status: 'draft' }]
    renderAt('/blog')

    expect(screen.getAllByTestId('blog-card')).toHaveLength(1)
    expect(screen.getByText('첫 글').closest('a')).toHaveAttribute('href', '/blog/first-post')
    expect(screen.queryByText('초안 글')).not.toBeInTheDocument()
    expect(screen.getByText('2026-12-01')).toBeInTheDocument()
    expect(screen.queryByText(/writer@example\.com/)).not.toBeInTheDocument()
  })

  it('글을 불러오지 못하면 오류 안내를 보여 준다', () => {
    state.listError = true
    renderAt('/blog')
    expect(screen.getByText(/글을 불러오지 못했습니다/)).toBeInTheDocument()
  })
})

describe('저장소 글', () => {
  beforeEach(() => {
    state.list = []
    state.listError = true
    state.post = null
    state.sitePosts = [sitePost, { ...sitePost, id: 'site-other', slug: 'other', title: '다른 글', categoryName: '검증' }]
  })

  it('글 관리 API 를 읽지 못해도 목록에 보이고 분류로 고를 수 있다', () => {
    renderAt('/blog?category=기술 동향')
    expect(screen.queryByText(/글을 불러오지 못했습니다/)).not.toBeInTheDocument()
    expect(screen.getAllByTestId('blog-card')).toHaveLength(1)
    fireEvent.click(screen.getByRole('button', { name: '전체' }))
    expect(screen.getAllByTestId('blog-card')).toHaveLength(2)
  })

  it('본문과 관련 제품 링크를 보여 준다', () => {
    renderAt('/blog/repo-post')
    expect(screen.getByText('저장소 글 본문입니다.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: '관련 제품 보기' })).toHaveAttribute('href', '/services/ardp')
  })
})

describe('블로그 글', () => {
  beforeEach(() => {
    state.post = null
    state.sitePosts = []
  })

  it('게시한 글의 제목과 본문을 보여 준다', () => {
    state.post = post
    renderAt('/blog/first-post')

    expect(screen.getByRole('heading', { level: 1, name: '첫 글' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: '소제목' })).toBeInTheDocument()
    expect(screen.getByText('본문 문장입니다.')).toBeInTheDocument()
  })

  it('게시 상태가 아닌 글은 찾을 수 없다고 안내한다', () => {
    state.post = { ...post, status: 'draft' }
    renderAt('/blog/first-post')

    expect(screen.getByTestId('blog-post-missing')).toBeInTheDocument()
    expect(screen.queryByText('본문 문장입니다.')).not.toBeInTheDocument()
  })

  it('없는 글 주소(종전 WordPress 글 주소 포함)는 찾을 수 없다고 안내한다', () => {
    renderAt('/blog/wp-123')
    expect(screen.getByText('글을 찾을 수 없습니다')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /블로그 목록/ })).toHaveAttribute('href', '/blog')
  })
})
