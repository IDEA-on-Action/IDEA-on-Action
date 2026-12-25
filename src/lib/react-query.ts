

// ===================================================================
// Query Key Factories
// ===================================================================

/**
 * Query key 팩토리 생성
 * 
 * @example
 * const queryKeys = createQueryKeys('cart')
 * queryKeys.all() // ['cart']
 * queryKeys.list() // ['cart', 'list']
 * queryKeys.detail('123') // ['cart', 'detail', '123']
 */
export function createQueryKeys(baseKey: string) {
  return {
    all: [baseKey] as const,
    lists: () => [baseKey, 'list'] as const,
    list: (filters?: Record<string, unknown>) => 
      filters ? [baseKey, 'list', filters] as const : [baseKey, 'list'] as const,
    details: () => [baseKey, 'detail'] as const,
    detail: (id: string | number) => [baseKey, 'detail', id] as const,
    detailBySlug: (slug: string) => [baseKey, 'detail', 'slug', slug] as const,
  }
}

// ===================================================================
// Common Query Options
// ===================================================================

/**
 * 공통 query options
 */
export const commonQueryOptions = {
  // 기본 staleTime (5분)
  defaultStaleTime: 1000 * 60 * 5,
  
  // 짧은 staleTime (30초)
  shortStaleTime: 30000,
  
  // 긴 staleTime (10분)
  longStaleTime: 1000 * 60 * 10,
  
  // 기본 retry 횟수
  defaultRetry: 1,
  
  // 네트워크 에러 시 retry 횟수
  networkRetry: 3,
}

// ===================================================================
// Query Key Helpers
// ===================================================================

/**
 * 사용자별 query key 생성
 */
export function createUserQueryKey(baseKey: string, userId?: string | null) {
  return userId ? [baseKey, userId] as const : [baseKey] as const
}
