import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as jose from 'jose';
import worker from '../src/index';
import {
  DAILY_LIMIT_PER_USER,
  DEFAULT_MODEL,
  MAX_TOKENS_CAP,
  clampMaxTokens,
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
function memoryDB() {
  const daily = new Map<string, number>();
  return {
    daily,
    prepare(sql: string) {
      return {
        bind(...args: unknown[]) {
          return {
            run: async () => ({}),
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
});
