/**
 * AdminPortfolio 화면 테스트
 *
 * 화면이 정의되지 않은 훅을 불러 오류 화면으로 바뀌던 문제의 재발을 막는다.
 * 서버에는 조회 경로만 있으므로, 조회 결과가 보이고 쓰기 동작은 막혀 있는지 확인한다.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HelmetProvider } from 'react-helmet-async';
import AdminPortfolio from '@/pages/admin/AdminPortfolio';
import { toPortfolioItem, toStringArray } from '@/hooks/cms/usePortfolioItems';

const listMock = vi.fn();

vi.mock('@/integrations/cloudflare/client', () => ({
  portfolioApi: { list: (...args: unknown[]) => listMock(...args) },
}));

// 운영 응답과 같은 모양의 항목
const publishedRow = {
  id: 'p-1',
  slug: 'sample-project',
  title: '샘플 프로젝트',
  description: '설명',
  short_description: '짧은 요약',
  client_name: '고객사',
  category: 'mvp',
  technologies: '["React","D1"]',
  featured_image: null,
  images: '[]',
  project_url: null,
  github_url: null,
  status: 'published',
  is_featured: 1,
  display_order: 0,
  completed_at: null,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-02T00:00:00Z',
};

function renderPage() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <HelmetProvider>
      <QueryClientProvider client={queryClient}>
        <AdminPortfolio />
      </QueryClientProvider>
    </HelmetProvider>
  );
}

describe('AdminPortfolio', () => {
  beforeEach(() => {
    listMock.mockReset();
    listMock.mockImplementation(async (params: { status: string }) => ({
      data: { data: params.status === 'published' ? [publishedRow] : [], meta: {} },
      error: null,
      status: 200,
    }));
  });

  it('서버 응답의 항목이 목록에 보인다', async () => {
    renderPage();

    expect(await screen.findByText('샘플 프로젝트')).toBeInTheDocument();
    expect(screen.getByText('짧은 요약')).toBeInTheDocument();
    expect(screen.getByText('React')).toBeInTheDocument();
    // 서버는 status 가 없으면 공개 항목만 주므로 상태별로 요청한다
    expect(listMock.mock.calls.map(([p]) => p.status).sort()).toEqual(['archived', 'draft', 'published']);
  });

  it('서버에 저장 경로가 없으므로 쓰기 동작이 막혀 있다', async () => {
    renderPage();
    await screen.findByText('샘플 프로젝트');

    expect(screen.getByRole('button', { name: /새 포트폴리오 항목/ })).toBeDisabled();
    expect(screen.getByRole('button', { name: '수정' })).toBeDisabled();
    expect(screen.getByRole('button', { name: '삭제' })).toBeDisabled();
    screen.getAllByRole('switch').forEach((el) => expect(el).toBeDisabled());
  });

  it('조회가 실패하면 실패 안내를 보여 준다', async () => {
    listMock.mockResolvedValue({ data: null, error: '포트폴리오를 조회할 수 없습니다', status: 500 });
    renderPage();

    expect(await screen.findByText('포트폴리오를 불러오지 못했습니다')).toBeInTheDocument();
  });
});

describe('toPortfolioItem', () => {
  it('서버 항목을 화면 타입으로 옮겨 담는다', () => {
    const item = toPortfolioItem(publishedRow);

    expect(item.summary).toBe('짧은 요약');
    expect(item.techStack).toEqual(['React', 'D1']);
    expect(item.published).toBe(true);
    expect(item.featured).toBe(true);
    expect(item.thumbnail).toBeNull();
  });

  it('초안은 비공개로 본다', () => {
    expect(toPortfolioItem({ ...publishedRow, status: 'draft', is_featured: 0 }).published).toBe(false);
  });

  it('해석할 수 없는 배열 값은 빈 배열로 둔다', () => {
    expect(toStringArray('not json')).toEqual([]);
    expect(toStringArray(null)).toEqual([]);
    expect(toStringArray(['a', 'b'])).toEqual(['a', 'b']);
  });
});
