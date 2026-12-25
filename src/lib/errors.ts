/**
 * Error Handling Utilities
 *
 * 일관된 에러 핸들링 시스템
 * - Database 에러 처리
 * - API 에러 처리
 * - 개발/프로덕션 환경별 로깅
 * - Sentry 통합
 */

import axios, { AxiosError } from 'axios'
import { logError as sentryLogError } from './sentry'

// ===================================================================
// Error Types
// ===================================================================

/**
 * PostgreSQL/D1 데이터베이스 에러 타입
 * (이전 Supabase PostgrestError와 호환)
 */
interface PostgrestError {
  code: string
  message: string
  details?: string
  hint?: string
}

// ===================================================================
// API Error Handling
// ===================================================================

/**
 * API 에러 메시지 추출
 */
function extractErrorMessage(error: unknown): string {
  // Axios 에러
  if (axios.isAxiosError(error)) {
    const axiosError = error as AxiosError<{ message?: string; msg?: string }>
    if (axiosError.response?.data) {
      const data = axiosError.response.data
      return data.message || data.msg || axiosError.message || 'API 요청 중 오류가 발생했습니다.'
    }
    return axiosError.message || 'API 요청 중 오류가 발생했습니다.'
  }

  // PostgrestError (Supabase)
  if (error && typeof error === 'object' && 'code' in error && 'message' in error) {
    return (error as PostgrestError).message
  }

  // 일반 Error
  if (error instanceof Error) {
    return error.message
  }

  // 알 수 없는 에러
  return '알 수 없는 오류가 발생했습니다.'
}

/**
 * API 에러 처리
 * 
 * @param error - API 에러 객체
 * @param context - 에러 컨텍스트
 * @param fallbackValue - 에러 발생 시 반환할 기본값
 * @returns 처리된 결과
 */
export function handleApiError<T>(
  error: unknown,
  context?: {
    service?: string
    operation?: string
    fallbackValue?: T
  }
): T | null {
  const { service, operation, fallbackValue = null } = context || {}

  if (!error) return fallbackValue

  const errorMessage = extractErrorMessage(error)

  // 개발 환경에서만 로그 출력
  if (import.meta.env.DEV) {
    console.error(
      `[${service || 'API'}] ${operation || '작업'} 실패:`,
      errorMessage
    )
  }

  // 프로덕션에서는 Sentry로 전송
  if (import.meta.env.PROD && error instanceof Error) {
    sentryLogError(error, {
      service,
      operation,
      errorMessage,
    })
  }

  return fallbackValue
}

// ===================================================================
// Logging Utilities
// ===================================================================

/**
 * 개발 환경에서만 로그 출력
 */
export function devLog(...args: unknown[]): void {
  if (import.meta.env.DEV) {
    console.log(...args)
  }
}

/**
 * 개발 환경에서만 경고 출력
 */
export function devWarn(...args: unknown[]): void {
  if (import.meta.env.DEV) {
    console.warn(...args)
  }
}

/**
 * 개발 환경에서만 에러 출력 (프로덕션에서는 Sentry로 전송)
 */
export function devError(error: unknown, context?: Record<string, unknown>): void {
  if (import.meta.env.DEV) {
    console.error(error)
    if (context) {
      console.error('Context:', context)
    }
  }

  // 프로덕션에서는 Sentry로 전송
  if (import.meta.env.PROD && error instanceof Error) {
    sentryLogError(error, context)
  }
}

