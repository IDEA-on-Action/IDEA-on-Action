/**
 * AdminBlogCategories 화면 테스트
 *
 * 화면이 서버에 없는 주소(/api/v1/blog-categories)를 불러 목록이 비던 문제의 재발을 막는다.
 * 서버에는 조회 경로(/api/v1/blog/categories)만 있으므로 쓰기 동작은 막혀 있어야 한다.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HelmetProvider } from 'react-helmet-async';
import AdminBlogCategories from '@/pages/admin/AdminBlogCategories';

const apiMock = vi.fn();

vi.mock('@/integrations/cloudflare/client', () => ({
  callWorkersApi: (...args: unknown[]) => apiMock(...args),
}));

vi.mock('@/hooks/auth/useAuth', () => ({
  useAuth: () => ({ workersTokens: { accessToken: 'token' } }),
}));

// 운영 응답과 같은 모양의 항목 (color, icon 칸이 없다)
const row = {
  id: 'c-1',
  name: '기술 노트',
  slug: 'tech',
  description: '개발 이야기',
  display_order: 1,
  is_active: 1,
  parent_id: null,
  post_count: 3,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-02T00:00:00Z',
};

function renderPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <HelmetProvider>
      <QueryClientProvider client={queryClient}>
        <AdminBlogCategories />
      </QueryClientProvider>
    </HelmetProvider>
  );
}

describe('AdminBlogCategories', () => {
  beforeEach(() => {
    apiMock.mockReset();
    apiMock.mockResolvedValue({ data: { data: [row] }, error: null, status: 200 });
  });

  it('서버의 실제 주소를 부르고 응답 항목을 목록에 보여 준다', async () => {
    renderPage();

    expect(await screen.findByText('기술 노트')).toBeInTheDocument();
    expect(String(apiMock.mock.calls[0][0])).toMatch(/^\/api\/v1\/blog\/categories(\?|$)/);
    // post_count 가 포스트 수로 옮겨진다 (총 포스트 수 카드와 표)
    expect(screen.getAllByText('3').length).toBeGreaterThan(0);
  });

  it('서버에 저장 경로가 없으므로 쓰기 동작이 막혀 있다', async () => {
    renderPage();
    await screen.findByText('기술 노트');

    expect(screen.getByRole('button', { name: /새 카테고리/ })).toBeDisabled();
    expect(screen.getByText(/지금은 조회만 할 수 있어요/)).toBeInTheDocument();
    expect(apiMock.mock.calls.every(([, options]) => !options?.method || options.method === 'GET')).toBe(true);
  });
});
