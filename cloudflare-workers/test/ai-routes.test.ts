import { describe, expect, it } from 'vitest';
import worker from '../src/index';

// 실제 진입점(src/index.ts)으로 요청을 보내 AI 라우트가 두 경로 모두에 연결됐는지 확인한다.
// 인증 없이 부르므로 라우트가 있으면 401, 없으면 404 가 난다. Anthropic 은 호출하지 않는다.
const env = {
  ENVIRONMENT: 'test',
  CORS_ORIGINS: 'https://www.ideaonaction.ai',
  JWT_SECRET: 'test-secret',
} as unknown as Parameters<typeof worker.fetch>[1];

const ctx = { waitUntil: () => {}, passThroughOnException: () => {} } as unknown as ExecutionContext;

async function post(path: string) {
  const req = new Request(`https://api.ideaonaction.ai${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{}',
  });
  return worker.fetch(req, env, ctx);
}

describe('AI 라우트 경로', () => {
  it.each(['/ai/chat', '/ai/chat/stream', '/ai/vision', '/ai/vision/stream'])('%s 는 기존 경로로 연결된다(401)', async (p) => {
    expect((await post(p)).status).toBe(401);
  });

  it.each(['/api/v1/ai/chat', '/api/v1/ai/chat/stream', '/api/v1/ai/vision', '/api/v1/ai/vision/stream'])(
    '%s 는 프론트엔드가 부르는 경로로 연결된다(401)',
    async (p) => {
      expect((await post(p)).status).toBe(401);
    },
  );

  it('없는 경로는 여전히 404 다(대조군)', async () => {
    expect((await post('/api/v1/ai/does-not-exist')).status).toBe(404);
  });
});
