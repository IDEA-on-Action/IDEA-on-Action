/**
 * useIsAdmin Hook
 * @migration Supabase -> Cloudflare Workers (완전 마이그레이션 완료)
 *
 * 현재 사용자가 관리자인지 확인
 * - Workers API를 통해 관리자 역할 조회
 * - React Query로 캐싱
 * - 확인 요청이 실패하면 false 가 아니라 오류 상태가 된다 (isError)
 */

import { useQuery } from '@tanstack/react-query'
import { adminsApi } from '@/integrations/cloudflare/client'
import { useAuth } from '@/hooks/auth/useAuth'

export function useIsAdmin() {
  const { getAccessToken, isAuthenticated, workersUser } = useAuth()

  return useQuery({
    queryKey: ['isAdmin', workersUser?.id],
    queryFn: async () => {
      const token = getAccessToken()
      if (!token || !workersUser?.id) {
        return false
      }

      const result = await adminsApi.checkIsAdmin(token)
      if (result.error) {
        // 서버가 권한 없음(401, 403)으로 답한 경우만 "관리자 아님"이다
        if (result.status === 401 || result.status === 403) {
          return false
        }
        // 네트워크 실패나 서버 오류는 "확인하지 못함"이다. false 로 돌리면
        // 로그인한 관리자가 접근 권한 없음 화면으로 보내진다
        console.error('관리자 확인 오류:', result.error)
        throw new Error(typeof result.error === 'string' ? result.error : '관리자 확인에 실패했습니다')
      }

      // role이 'admin' 또는 'super_admin'인지 확인
      const role = result.data?.role
      return role === 'admin' || role === 'super_admin'
    },
    retry: 2,
    retryDelay: (attempt) => 300 * (attempt + 1),
    enabled: isAuthenticated && !!workersUser,
    staleTime: 0, // 캐시 사용 안 함 - 매번 최신 데이터 조회
    gcTime: 0, // 즉시 가비지 컬렉션 (캐시 완전 비우기)
    refetchOnMount: 'always', // 컴포넌트 마운트 시 항상 재조회
  })
}
