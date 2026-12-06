/**
 * 서버 기능이 아직 없는 관리자 화면 목록
 *
 * 여기 있는 화면은 주요 데이터를 서버에 없는 경로(404)에서 가져온다.
 * 화면은 열리지만 내용이 비거나 저장되지 않으므로, 메뉴와 화면 상단에 "준비 중"을 표시한다.
 * 서버 경로가 생기면 해당 줄을 지운다.
 *
 * 기준: 2026-12-07 운영 화면에서 화면별 API 응답을 실측한 결과
 */

export interface AdminPendingPage {
  /** 화면 상단 안내에 이어 붙는 문장 */
  notice: string
}

const LIST_ONLY = '서버 기능이 추가되면 목록과 저장을 쓸 수 있어요.'
const STATS_ONLY = '서버 기능이 추가되면 수치가 표시돼요.'

export const ADMIN_PENDING_PAGES: Record<string, AdminPendingPage> = {
  '/admin/lab': { notice: LIST_ONLY },
  '/admin/team': { notice: LIST_ONLY },
  '/admin/roadmap': { notice: LIST_ONLY },
  '/admin/blog/categories': { notice: LIST_ONLY },
  '/admin/tags': { notice: LIST_ONLY },
  '/admin/analytics': { notice: STATS_ONLY },
  '/admin/revenue': { notice: STATS_ONLY },
  '/admin/realtime': { notice: STATS_ONLY },
  '/admin/central-hub': { notice: STATS_ONLY },
  '/admin/users': { notice: LIST_ONLY },
  '/admin/media': { notice: LIST_ONLY },
  '/admin/newsletter': { notice: LIST_ONLY },
  '/admin/integrations': { notice: LIST_ONLY },
  '/admin/prompt-templates': { notice: LIST_ONLY },
  '/admin/audit-logs': { notice: '서버 기능이 추가되면 기록이 표시돼요.' },
}

/**
 * 경로가 준비 중인 화면이면 그 정보를 돌려준다.
 * 하위 경로(/admin/media/123)는 포함하고, 이름만 앞부분이 같은 경로(/admin/labs)는 포함하지 않는다.
 * 더 긴 경로가 먼저 맞도록 한다(/admin/blog/categories 는 준비 중, /admin/blog 는 아님).
 */
export function getAdminPendingPage(pathname: string): AdminPendingPage | undefined {
  const path = pathname.replace(/\/+$/, '') || '/'
  const match = Object.keys(ADMIN_PENDING_PAGES)
    .sort((a, b) => b.length - a.length)
    .find((key) => path === key || path.startsWith(`${key}/`))
  return match ? ADMIN_PENDING_PAGES[match] : undefined
}
