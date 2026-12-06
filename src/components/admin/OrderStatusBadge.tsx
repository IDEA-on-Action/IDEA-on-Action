/**
 * OrderStatusBadge Component
 *
 * 주문 상태 배지 (7단계 워크플로우)
 */

import { Badge } from '@/components/ui/badge'

// 운영 orders 표의 status 열이 받는 값과 같다
type OrderStatus = 'pending' | 'confirmed' | 'processing' | 'completed' | 'cancelled' | 'refunded'

interface OrderStatusBadgeProps {
  status: OrderStatus
}

const statusConfig: Record<OrderStatus, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
  pending: { label: '결제 대기', variant: 'outline' },
  confirmed: { label: '주문 확인', variant: 'default' },
  processing: { label: '처리 중', variant: 'secondary' },
  completed: { label: '완료', variant: 'secondary' },
  cancelled: { label: '취소됨', variant: 'destructive' },
  refunded: { label: '환불됨', variant: 'destructive' },
}

export function OrderStatusBadge({ status }: OrderStatusBadgeProps) {
  const config = statusConfig[status] || statusConfig.pending

  return (
    <Badge variant={config.variant} className="whitespace-nowrap">
      {config.label}
    </Badge>
  )
}
