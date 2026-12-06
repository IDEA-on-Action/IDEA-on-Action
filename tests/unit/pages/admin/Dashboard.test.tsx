/**
 * 관리자 대시보드 테스트
 *
 * 서비스·주문 조회가 실패했을 때 수치를 0 으로 보여 주면 "데이터 없음"과 구분되지 않는다.
 * 실패 안내가 보이는지, 정상 응답에서는 수치가 보이는지 확인한다.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { HelmetProvider } from 'react-helmet-async';
import Dashboard from '@/pages/admin/Dashboard';
import { servicesApi, ordersApi, paymentsApi } from '@/integrations/cloudflare/client';

vi.mock('@/integrations/cloudflare/client', () => ({
  servicesApi: { list: vi.fn(), getCategories: vi.fn() },
  ordersApi: { list: vi.fn() },
  paymentsApi: { history: vi.fn() },
}));

vi.mock('@/hooks/auth/useAuth', () => ({
  useAuth: () => ({ workersTokens: { accessToken: 'test-token' } }),
}));

const ok = (rows: unknown[]) => ({ data: { data: rows, meta: {} }, error: null, status: 200 });
const failed = { data: null, error: 'Failed to fetch', status: 0 };

function renderDashboard() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <HelmetProvider>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>
          <Dashboard />
        </MemoryRouter>
      </QueryClientProvider>
    </HelmetProvider>
  );
}

describe('관리자 대시보드', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(servicesApi.getCategories).mockResolvedValue(ok([]) as never);
    // 결제 이력 경로는 서버에 없어 404 가 온다
    vi.mocked(paymentsApi.history).mockResolvedValue({ data: null, error: 'Not Found', status: 404 } as never);
  });

  it('목록 응답 { data, meta } 을 풀어 수치를 보여 준다', async () => {
    vi.mocked(servicesApi.list).mockResolvedValue(
      ok([
        { id: 's1', title: '서비스 1', status: 'active', created_at: '2026-01-01T00:00:00Z' },
        { id: 's2', title: '서비스 2', status: 'active', created_at: '2026-01-02T00:00:00Z' },
      ]) as never
    );
    vi.mocked(ordersApi.list).mockResolvedValue(
      ok([{ id: 'o1', status: 'completed', total_amount: 1000, created_at: '2026-01-01T00:00:00Z' }]) as never
    );

    renderDashboard();

    expect(await screen.findByText('활성: 2')).toBeInTheDocument();
    expect(screen.getByText('완료: 1')).toBeInTheDocument();
    expect(screen.queryByText(/통계를 불러오지 못했어요/)).not.toBeInTheDocument();
  });

  it('서비스·주문 조회가 실패하면 0 대신 실패 안내를 보여 준다', async () => {
    vi.mocked(servicesApi.list).mockResolvedValue(failed as never);
    vi.mocked(ordersApi.list).mockResolvedValue(failed as never);

    renderDashboard();

    expect(await screen.findByText(/통계를 불러오지 못했어요/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '다시 시도' })).toBeInTheDocument();
  });
});
