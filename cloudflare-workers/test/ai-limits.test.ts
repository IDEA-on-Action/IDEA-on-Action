import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as jose from 'jose';
import worker from '../src/index';
import {
  DAILY_LIMIT_PER_USER,
  DEFAULT_MODEL,
  MAX_TOKENS_CAP,
  clampMaxTokens,
  TRUNCATED_EMPTY_ERROR_CODE,
  isTruncatedEmpty,
  kstDateKey,
  nextKstMidnight,
  resolveModel,
} from '../src/lib/ai-limits';

describe('ai-limits 규칙', () => {
  it('허용 목록 밖의 모델은 기본 모델로 바꾼다', () => {
    expect(resolveModel('claude-haiku-5-5')).toBe('claude-haiku-5-5');
    expect(resolveModel('claude-opus-5-5')).toBe(DEFAULT_MODEL);
    expect(resolveModel(undefined)).toBe(DEFAULT_MODEL);
  });

  it('기본 모델은 claude-sonnet-5-6 이고, 이전 기본 모델 claude-sonnet-5-5 도 계속 허용한다', () => {
    expect(DEFAULT_MODEL).toBe('claude-sonnet-5-6');
    expect(resolveModel('claude-sonnet-5-6')).toBe('claude-sonnet-5-6');
    expect(resolveModel('claude-sonnet-5-5')).toBe('claude-sonnet-5-5');
  });

  it('길이 상한에 걸려 텍스트가 빈 응답만 잘린 빈 응답으로 본다', () => {
    expect(isTruncatedEmpty('', 'max_tokens')).toBe(true);
    expect(isTruncatedEmpty('  \n', 'max_tokens')).toBe(true);
    expect(isTruncatedEmpty('부분 답변', 'max_tokens')).toBe(false);
    expect(isTruncatedEmpty('', 'end_turn')).toBe(false);
    expect(isTruncatedEmpty('', null)).toBe(false);
  });

  it('응답 길이는 상한을 넘지 않는다', () => {
    expect(clampMaxTokens(100)).toBe(100);
    expect(clampMaxTokens(100000)).toBe(MAX_TOKENS_CAP);
    expect(clampMaxTokens(undefined)).toBe(MAX_TOKENS_CAP);
    expect(clampMaxTokens(0)).toBe(MAX_TOKENS_CAP);
    expect(clampMaxTokens(Number.NaN)).toBe(MAX_TOKENS_CAP);
  });

  it('하루 경계는 KST 자정이다', () => {
    // 2026-12-01 14:59:59Z = KST 23:59:59, 15:00:00Z = KST 다음 날 00:00
    expect(kstDateKey(Date.UTC(2026, 11, 1, 14, 59, 59))).toBe('2026-12-01');
    expect(kstDateKey(Date.UTC(2026, 11, 1, 15, 0, 0))).toBe('2026-12-02');
    expect(nextKstMidnight(Date.UTC(2026, 11, 1, 3, 0, 0))).toBe(Date.UTC(2026, 11, 1, 15, 0, 0));
  });
});

// 실제 진입점으로 /api/v1/ai/chat 을 부르고, Anthropic 호출은 가로채 보낸 본문을 확인한다.
const JWT_SECRET = 'test-secret';

function memoryKV() {
  const store = new Map<string, string>();
  return {
    store,
    async get(key: string, type?: string) {
      const v = store.get(key);
      if (v === undefined) return null;
      return type === 'json' ? JSON.parse(v) : v;
    },
    async put(key: string, value: string) {
      store.set(key, value);
    },
  };
}

// D1 흉내: ai_usage_daily 의 INSERT ... RETURNING 은 한 번의 호출 안에서 올리고 돌려준다(원자적).
// claude_usage_logs 에 넣는 값은 logs 에 모아 둔다(bind 순서: id, user_id, request_id, endpoint, status_code, success, ..., error_code).
function memoryDB() {
  const daily = new Map<string, number>();
  const logs: Array<{ endpoint: unknown; statusCode: unknown; success: unknown; errorCode: unknown }> = [];
  return {
    daily,
    logs,
    prepare(sql: string) {
      return {
        bind(...args: unknown[]) {
          return {
            run: async () => {
              if (sql.includes('claude_usage_logs')) {
                logs.push({ endpoint: args[3], statusCode: args[4], success: args[5], errorCode: args[11] });
              }
              return {};
            },
            first: async () => {
              if (!sql.includes('ai_usage_daily')) return null;
              await Promise.resolve(); // 다른 요청이 끼어들 수 있는 지점을 일부러 둔다
              const key = `${args[0]}:${args[1]}`;
              const next = (daily.get(key) ?? 0) + 1;
              daily.set(key, next);
              return { count: next };
            },
          };
        },
      };
    },
  };
}

async function token() {
  return new jose.SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject('user-1')
    .setIssuer('idea-on-action')
    .setExpirationTime('1h')
    .sign(new TextEncoder().encode(JWT_SECRET));
}

describe('AI 채팅 비용 상한(실제 진입점)', () => {
  let sent: Array<Record<string, unknown>>;
  let kv: ReturnType<typeof memoryKV>;
  let db: ReturnType<typeof memoryDB>;

  beforeEach(() => {
    sent = [];
    kv = memoryKV();
    db = memoryDB();
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url: string, init: RequestInit) => {
        const body = JSON.parse(String(init.body));
        sent.push(body);
        return new Response(
          JSON.stringify({
            id: 'msg_1',
            model: body.model,
            content: [{ type: 'text', text: 'ok' }],
            usage: { input_tokens: 1, output_tokens: 1 },
            stop_reason: 'end_turn',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  async function chat(body: Record<string, unknown>) {
    const env = {
      ENVIRONMENT: 'test',
      CORS_ORIGINS: 'https://www.ideaonaction.ai',
      JWT_SECRET,
      ANTHROPIC_API_KEY: 'sk-test',
      RATE_LIMIT: kv,
      DB: db,
    } as unknown as Parameters<typeof worker.fetch>[1];
    const ctx = { waitUntil: () => {}, passThroughOnException: () => {} } as unknown as ExecutionContext;
    const req = new Request('https://api.ideaonaction.ai/api/v1/ai/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await token()}` },
      body: JSON.stringify({ messages: [{ role: 'user', content: '안녕' }], ...body }),
    });
    return worker.fetch(req, env, ctx);
  }

  it('비싼 모델과 긴 응답을 요청해도 허용 범위로 바꿔 보낸다', async () => {
    const res = await chat({ model: 'claude-opus-5-5', max_tokens: 64000 });
    expect(res.status).toBe(200);
    expect(sent).toHaveLength(1);
    expect(sent[0].model).toBe(DEFAULT_MODEL);
    expect(sent[0].max_tokens).toBe(MAX_TOKENS_CAP);
  });

  it('허용된 모델과 짧은 응답은 그대로 보낸다', async () => {
    await chat({ model: 'claude-haiku-5-5', max_tokens: 300 });
    expect(sent[0].model).toBe('claude-haiku-5-5');
    expect(sent[0].max_tokens).toBe(300);
  });

  it(`하루 ${DAILY_LIMIT_PER_USER}회를 넘으면 429 로 막고 Anthropic 을 부르지 않는다`, async () => {
    db.daily.set(`user-1:${kstDateKey(Date.now())}`, DAILY_LIMIT_PER_USER - 1);
    expect((await chat({})).status).toBe(200);
    const blocked = await chat({});
    expect(blocked.status).toBe(429);
    expect(sent).toHaveLength(1);
  });

  it('동시에 보낸 요청도 하루 한도를 넘지 못한다', async () => {
    // 남은 횟수 5회에서 10건을 한꺼번에 보내면 정확히 5건만 통과해야 한다
    db.daily.set(`user-1:${kstDateKey(Date.now())}`, DAILY_LIMIT_PER_USER - 5);
    const results = await Promise.all(Array.from({ length: 10 }, () => chat({})));
    expect(results.filter((r) => r.status === 200)).toHaveLength(5);
    expect(results.filter((r) => r.status === 429)).toHaveLength(5);
    expect(sent).toHaveLength(5);
  });

  it('하루 횟수를 확인할 수 없으면(테이블 없음 등) 막는다', async () => {
    db.prepare = () => ({
      bind: () => ({
        run: async () => ({}),
        first: async () => {
          throw new Error('no such table: ai_usage_daily');
        },
      }),
    });
    expect((await chat({})).status).toBe(429);
    expect(sent).toHaveLength(0);
  });

  async function call(path: string, body: Record<string, unknown>) {
    const env = {
      ENVIRONMENT: 'test',
      CORS_ORIGINS: 'https://www.ideaonaction.ai',
      JWT_SECRET,
      ANTHROPIC_API_KEY: 'sk-test',
      RATE_LIMIT: kv,
      DB: db,
    } as unknown as Parameters<typeof worker.fetch>[1];
    const ctx = { waitUntil: () => {}, passThroughOnException: () => {} } as unknown as ExecutionContext;
    const req = new Request(`https://api.ideaonaction.ai/api/v1/ai${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${await token()}` },
      body: JSON.stringify(body),
    });
    return worker.fetch(req, env, ctx);
  }

  it('thinking 에 상한을 다 써 텍스트 없이 끝나면 빈 답변 대신 502 오류를 준다', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            id: 'msg_2',
            model: DEFAULT_MODEL,
            content: [{ type: 'thinking', thinking: '', signature: 'sig' }],
            usage: { input_tokens: 10, output_tokens: MAX_TOKENS_CAP },
            stop_reason: 'max_tokens',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      ),
    );
    const res = await call('/chat', { messages: [{ role: 'user', content: '안녕' }] });
    expect(res.status).toBe(502);
    const json = (await res.json()) as { success: boolean; code: string };
    expect(json.success).toBe(false);
    expect(json.code).toBe(TRUNCATED_EMPTY_ERROR_CODE);
    // 사용 기록에는 클라이언트가 받은 상태(502)를 그대로 남긴다
    expect(db.logs).toEqual([
      { endpoint: '/ai/chat', statusCode: 502, success: 0, errorCode: TRUNCATED_EMPTY_ERROR_CODE },
    ]);
  });

  it('상한에 걸렸어도 텍스트가 있으면 잘린 답변을 그대로 준다', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            id: 'msg_3',
            model: DEFAULT_MODEL,
            content: [{ type: 'text', text: '앞부분' }],
            usage: { input_tokens: 10, output_tokens: MAX_TOKENS_CAP },
            stop_reason: 'max_tokens',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        ),
      ),
    );
    const res = await call('/chat', { messages: [{ role: 'user', content: '안녕' }] });
    expect(res.status).toBe(200);
    const json = (await res.json()) as { data: { content: string; stop_reason: string } };
    expect(json.data.content).toBe('앞부분');
    expect(json.data.stop_reason).toBe('max_tokens');
    expect(db.logs).toEqual([{ endpoint: '/ai/chat', statusCode: 200, success: 1, errorCode: null }]);
  });

  it('Anthropic 호출이 실패하면 500 으로 응답하고 사용 기록에도 500 을 남긴다', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new Error('network down');
      }),
    );
    const res = await call('/chat', { messages: [{ role: 'user', content: '안녕' }] });
    expect(res.status).toBe(500);
    expect(db.logs).toEqual([{ endpoint: '/ai/chat', statusCode: 500, success: 0, errorCode: 'api_error' }]);
  });

  function sse(events: Array<Record<string, unknown>>) {
    const text = events.map((e) => `event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`).join('');
    return new Response(text, { status: 200, headers: { 'Content-Type': 'text/event-stream' } });
  }

  it('스트리밍에서 텍스트 없이 상한에 걸리면 done 대신 error 이벤트를 보낸다', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        sse([
          { type: 'message_start', message: { id: 'msg_4' } },
          { type: 'content_block_start', index: 0, content_block: { type: 'thinking', thinking: '' } },
          { type: 'content_block_stop', index: 0 },
          { type: 'message_delta', delta: { stop_reason: 'max_tokens' }, usage: { output_tokens: MAX_TOKENS_CAP } },
          { type: 'message_stop' },
        ]),
      ),
    );
    const res = await call('/chat/stream', { messages: [{ role: 'user', content: '안녕' }] });
    const body = await res.text();
    expect(body).toContain(`"code":"${TRUNCATED_EMPTY_ERROR_CODE}"`);
    expect(body).not.toContain('"type":"done"');
    // 스트림은 헤더(200)를 이미 보낸 뒤라 상태는 200, 실패 여부는 success·error_code 로 남긴다
    expect(res.status).toBe(200);
    expect(db.logs).toEqual([
      { endpoint: '/ai/chat/stream', statusCode: 200, success: 0, errorCode: TRUNCATED_EMPTY_ERROR_CODE },
    ]);
  });

  it('스트리밍에서 텍스트가 오면 종전처럼 done 으로 끝난다', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        sse([
          { type: 'message_start', message: { id: 'msg_5' } },
          { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: '안녕하세요' } },
          { type: 'message_delta', delta: { stop_reason: 'end_turn' }, usage: { output_tokens: 3 } },
          { type: 'message_stop' },
        ]),
      ),
    );
    const res = await call('/chat/stream', { messages: [{ role: 'user', content: '안녕' }] });
    const body = await res.text();
    expect(body).toContain('안녕하세요');
    expect(body).toContain('"type":"done"');
    expect(body).not.toContain(TRUNCATED_EMPTY_ERROR_CODE);
    expect(db.logs).toEqual([{ endpoint: '/ai/chat/stream', statusCode: 200, success: 1, errorCode: null }]);
  });
});
