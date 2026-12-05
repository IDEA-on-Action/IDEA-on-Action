// 콘솔에서 옮긴 시험은 `/api/...` 주소로 요청한다. 홈페이지의 실제 접두 경로로 바꿔서 중계 진입점을 부른다.
import { API_PREFIX, createHandler as create } from "../../../../functions/_shared/outsourcing/handler";
import type { Env as HandlerEnv } from "../../../../functions/_shared/outsourcing/handler";
import type { ApiDeps } from "../../../../functions/_shared/outsourcing/api";

/** 옮긴 시험이 넣는 ASSETS 는 홈페이지에서 쓰지 않는다(화면 파일은 Pages 가 직접 내보낸다) */
export type Env = HandlerEnv & { ASSETS?: { fetch: (req: Request) => Promise<Response> } };

export function createHandler(deps?: Partial<ApiDeps>) {
  const h = create(deps);
  return {
    fetch(req: Request, env: Env): Promise<Response> {
      const url = new URL(req.url);
      if (url.pathname === "/api" || url.pathname.startsWith("/api/")) url.pathname = API_PREFIX + url.pathname.slice(4);
      return h.fetch(new Request(url.toString(), req), env);
    },
  };
}
