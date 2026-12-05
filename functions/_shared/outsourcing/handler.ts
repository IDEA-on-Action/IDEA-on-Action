// 외주 지원 화면용 중계 진입점 (IOA-DES-006 2절).
// 홈페이지의 `/admin/outsourcing/api/*` 요청을 scout-worker `ConsoleApi`(Service Binding `SCOUT`)로 넘긴다.
// 판정(쓰기 스위치, 채널 정책, 기준값 대조)은 전부 scout-worker 에 있고 여기서는 인증과 형식만 본다.
// 이 경로 밖의 요청은 처리하지 않는다. 화면 파일은 Pages 가 직접 내보낸다.

import { handleApi } from "./api";
import type { ApiDeps, ScoutBinding } from "./api";
import { ENGAGEMENTS_PATH, handleEngagements } from "./engagements";
import type { D1Like } from "./engagements";

export const API_PREFIX = "/admin/outsourcing/api";

export interface Env {
  ACCESS_TEAM_DOMAIN?: string;
  ACCESS_AUD?: string;
  /** Pages 프로젝트 설정의 Service Binding. 없으면 503 으로 닫는다 */
  SCOUT?: ScoutBinding;
  /** 수주 건 대장이 쓰는 홈페이지 D1(idea-on-action-db). 없으면 대장 경로만 503 으로 닫는다 */
  DB?: D1Like;
  /** 값을 넣으면 그 이메일만 수주 건 대장을 쓴다 */
  OUTSOURCING_OWNER_EMAIL?: string;
}

export function isApiPath(pathname: string): boolean {
  return pathname === API_PREFIX || pathname.startsWith(`${API_PREFIX}/`);
}

function closed(status: number, error: string): Response {
  return new Response(JSON.stringify({ ok: false, error }), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

export function createHandler(deps?: Partial<ApiDeps>) {
  const d: ApiDeps = {
    fetch: deps?.fetch ?? ((input, init) => fetch(input, init)),
    now: deps?.now ?? (() => Date.now()),
    randomUUID: deps?.randomUUID ?? (() => crypto.randomUUID()),
  };
  return {
    async fetch(req: Request, env: Env): Promise<Response> {
      const url = new URL(req.url);
      if (!isApiPath(url.pathname)) return closed(404, "not_found");
      // 수주 건 대장은 홈페이지 D1 에 있고 scout-worker 를 부르지 않는다. SCOUT 바인딩이 없어도 동작한다
      const rest = url.pathname.slice(API_PREFIX.length);
      if (rest === ENGAGEMENTS_PATH || rest.startsWith(`${ENGAGEMENTS_PATH}/`)) return handleEngagements(req, rest, env, d);
      if (!env.SCOUT) return closed(503, "scout_binding_missing");
      // 콘솔에서 옮긴 처리 코드는 `/api/*` 경로를 기준으로 쓰였다. 접두 경로만 바꿔서 넘긴다(출처와 질의 문자열은 그대로).
      url.pathname = `/api${url.pathname.slice(API_PREFIX.length)}`;
      return handleApi(new Request(url.toString(), req), { ...env, SCOUT: env.SCOUT }, d);
    },
  };
}
