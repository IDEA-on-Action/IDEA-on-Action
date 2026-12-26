/**
 * D1 데이터베이스 모니터링 훅
 * Cloudflare D1 성능 메트릭 조회
 */

import { useQuery } from '@tanstack/react-query';
import { callWorkersApi } from '@/integrations/cloudflare/client';
import { useAuth } from '@/hooks/auth/useAuth';
import type { D1Metrics } from '@/types/shared/d1-monitoring.types';

// ============================================
// 쿼리 키
// ============================================

const d1MonitoringKeys = {
  all: ['d1-monitoring'] as const,
  metrics: () => [...d1MonitoringKeys.all, 'metrics'] as const,
  tables: () => [...d1MonitoringKeys.all, 'tables'] as const,
  health: () => [...d1MonitoringKeys.all, 'health'] as const,
};

// ============================================
// API 응답 타입
// ============================================

interface D1MonitoringResponse {
  success: boolean;
  data?: D1Metrics;
  error?: string;
}

// ============================================
// 메인 훅: D1 전체 메트릭
// ============================================

interface UseD1MonitoringOptions {
  /** 자동 새로고침 간격 (ms) */
  refetchInterval?: number;
  /** 비활성화 여부 */
  enabled?: boolean;
}

export function useD1Monitoring(options: UseD1MonitoringOptions = {}) {
  const { refetchInterval = 30000, enabled = true } = options;
  // 이 경로는 관리자 전용이라 로그인 토큰을 실어 보낸다.
  const { workersTokens } = useAuth();
  const token = workersTokens?.accessToken;

  const query = useQuery({
    queryKey: d1MonitoringKeys.metrics(),
    queryFn: async () => {
      const response = await callWorkersApi<D1MonitoringResponse>(
        '/monitoring/d1',
        { token }
      );

      if (response.error || !response.data?.success) {
        throw new Error(response.error || response.data?.error || '메트릭 조회 실패');
      }

      return response.data.data;
    },
    refetchInterval,
    enabled: enabled && !!token,
    staleTime: 10000, // 10초간 캐시
  });

  return {
    metrics: query.data,
    isLoading: query.isLoading,
    isError: query.isError,
    error: query.error,
    refetch: query.refetch,
    isRefetching: query.isRefetching,
  };
}
