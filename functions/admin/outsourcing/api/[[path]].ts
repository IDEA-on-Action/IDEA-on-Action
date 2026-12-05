/**
 * /admin/outsourcing/api/*
 *
 * 외주 지원(위시켓, 크몽) 관리 화면이 부르는 API 다. scout-worker `ConsoleApi` 로 중계한다.
 * Cloudflare Access 토큰(`Cf-Access-Jwt-Assertion`)을 직접 검증하며, 설정이 없으면 열지 않는다.
 * 필요한 Pages 설정: Service Binding `SCOUT`(wishket-scout, entrypoint ConsoleApi),
 * 변수 `ACCESS_TEAM_DOMAIN`, `ACCESS_AUD`. 수주 건 대장(`/engagements`)은 D1 바인딩 `DB`(idea-on-action-db)를 쓴다.
 */

import { createHandler, type Env } from '../../../_shared/outsourcing/handler'

const handler = createHandler()

export async function onRequest(context: { request: Request; env: Env }): Promise<Response> {
  return handler.fetch(context.request, context.env)
}
