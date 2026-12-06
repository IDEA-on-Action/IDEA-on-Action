// 수주 건 대장의 형식, 규칙, API 호출. 규칙은 Pages Functions 와 같은 파일을 쓴다.
// 자료는 홈페이지 D1 에 있고 scout-worker 를 거치지 않는다.

import { API_BASE, call } from './api';
import type { Engagement, EngagementInput } from '../../../functions/_shared/outsourcing/engagement-rules';

export * from '../../../functions/_shared/outsourcing/engagement-rules';

const PATH = `${API_BASE}/engagements`;

const jsonInit = (method: 'POST' | 'PUT', body: unknown): RequestInit => ({
  method,
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
});

export const listEngagements = () => call<{ items: Engagement[] }>(PATH);
export const createEngagement = (input: EngagementInput) => call<{ item: Engagement }>(PATH, jsonInit('POST', input));
export const updateEngagement = (id: string, input: EngagementInput, baseUpdatedAt: string) =>
  call<{ item: Engagement }>(`${PATH}/${encodeURIComponent(id)}`, jsonInit('PUT', { ...input, baseUpdatedAt }));
