/**
 * 포트폴리오 조회 훅 (관리자 화면용)
 *
 * 서버(/api/v1/portfolio)에는 조회 경로만 있다. 생성·수정·삭제 경로는 아직 없다.
 * 서버가 돌려주는 항목의 모양이 화면 타입(PortfolioItem)과 달라 여기서 옮겨 담는다.
 */

import { useQuery } from '@tanstack/react-query'
import { portfolioApi } from '@/integrations/cloudflare/client'
import type { PortfolioItem, PortfolioProjectType } from '@/types/cms/cms.types'

/** 서버가 돌려주는 포트폴리오 항목 (운영 응답 기준) */
export interface PortfolioRow {
  id: string
  slug: string
  title: string
  description?: string | null
  short_description?: string | null
  client_name?: string | null
  category?: string | null
  technologies?: string | string[] | null
  featured_image?: string | null
  images?: string | string[] | null
  project_url?: string | null
  github_url?: string | null
  status?: string | null
  is_featured?: number | boolean | null
  completed_at?: string | null
  created_at?: string | null
  updated_at?: string | null
}

export type AdminPortfolioItem = PortfolioItem & { status: string }

const PORTFOLIO_STATUSES = ['published', 'draft', 'archived'] as const

/** JSON 배열 문자열 또는 배열을 문자열 배열로 바꾼다. 해석할 수 없으면 빈 배열 */
export function toStringArray(value: string | string[] | null | undefined): string[] {
  if (Array.isArray(value)) return value.filter((v): v is string => typeof v === 'string')
  if (!value) return []
  try {
    const parsed: unknown = JSON.parse(value)
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : []
  } catch {
    return []
  }
}

/** 서버 항목을 화면 타입으로 옮겨 담는다. 서버에 없는 칸은 null 로 둔다 */
export function toPortfolioItem(row: PortfolioRow): AdminPortfolioItem {
  const status = row.status || 'draft'
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    summary: row.short_description || '',
    description: row.description ?? null,
    clientName: row.client_name ?? null,
    clientLogo: null,
    projectType: (row.category || '') as PortfolioProjectType,
    thumbnail: row.featured_image ?? null,
    images: toStringArray(row.images),
    techStack: toStringArray(row.technologies),
    projectUrl: row.project_url ?? null,
    githubUrl: row.github_url ?? null,
    duration: null,
    teamSize: null,
    startDate: null,
    endDate: row.completed_at ?? null,
    challenges: null,
    solutions: null,
    outcomes: null,
    testimonial: {},
    featured: !!row.is_featured,
    published: status === 'published',
    createdBy: null,
    createdAt: row.created_at || '',
    updatedAt: row.updated_at || '',
    status,
  }
}

/**
 * 모든 상태의 포트폴리오 항목을 조회한다.
 * 서버는 status 를 주지 않으면 공개 항목만 돌려주므로 상태별로 나누어 요청한다.
 */
export function usePortfolioItems() {
  return useQuery({
    queryKey: ['admin-portfolio-items'],
    queryFn: async (): Promise<AdminPortfolioItem[]> => {
      const responses = await Promise.all(
        PORTFOLIO_STATUSES.map((status) => portfolioApi.list({ status, limit: 100 }))
      )

      const failed = responses.find((res) => res.error)
      if (failed) throw new Error(failed.error || '포트폴리오를 조회할 수 없습니다')

      return responses.flatMap((res) => {
        const body = res.data as { data?: PortfolioRow[] } | null
        return (body?.data || []).map(toPortfolioItem)
      })
    },
  })
}
