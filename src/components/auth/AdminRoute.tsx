/**
 * AdminRoute Component
 *
 * 관리자만 접근 가능한 라우트
 * - 로그인하지 않은 경우 로그인 페이지로 리다이렉트
 * - 관리자가 아닌 경우 403 페이지로 리다이렉트
 * - 관리자 확인 요청이 실패한 경우 다시 시도 안내를 보여 줌
 */

import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/hooks/auth/useAuth'
import { useIsAdmin } from '@/hooks/auth/useIsAdmin'
import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface AdminRouteProps {
  children: React.ReactNode
}

export function AdminRoute({ children }: AdminRouteProps) {
  const { user, loading: authLoading } = useAuth()
  const { data: isAdmin, isLoading: adminLoading, isError, isFetching, refetch } = useIsAdmin()
  const location = useLocation()

  // 로딩 중
  if (authLoading || adminLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  // 로그인하지 않은 경우 로그인 페이지로 리다이렉트
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  // 확인 요청이 실패한 경우: 권한 없음으로 보내지 않고 다시 시도하게 한다
  if (isError && isAdmin === undefined) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 px-4 text-center">
        <p className="text-lg font-medium">관리자 권한을 확인하지 못했어요</p>
        <p className="text-sm text-muted-foreground">
          네트워크 상태를 확인한 뒤 다시 시도해 주세요.
        </p>
        <Button onClick={() => refetch()} disabled={isFetching}>
          {isFetching && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          다시 시도
        </Button>
      </div>
    )
  }

  // isAdmin이 undefined면 아직 조회 중이므로 로딩 표시
  if (isAdmin === undefined) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }

  // 관리자가 아닌 경우 (명시적으로 false) 403 페이지로 리다이렉트
  if (isAdmin === false) {
    return <Navigate to="/forbidden" replace />
  }

  // 관리자인 경우 렌더링
  return <>{children}</>
}
