import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';
import { createRealDb } from './helpers/real-d1';
import schema from './fixtures/prod-schema.json';
import baseline from './fixtures/schema-drift-baseline.json';

/**
 * src 의 쿼리가 운영 DB 에 없는 열이나 표를 읽지 않는지 본다.
 *
 * 운영 표 정의(fixtures/prod-schema.json)로 실제 SQLite 를 만들고,
 * `.prepare()` 에 문자열로 직접 넘기는 쿼리를 모두 EXPLAIN 으로 컴파일한다.
 * 이미 알려진 불일치는 fixtures/schema-drift-baseline.json 에 파일별 건수로 적어 두었고(이슈 #70),
 * 건수가 늘면 실패한다. 줄었을 때도 실패하니 기준선을 함께 낮춘다.
 *
 * 보지 못하는 것: 조립하는 쿼리(`${}` 가 든 것), 변수로 넘기는 쿼리, 값 제약(CHECK).
 */
const SRC = join(__dirname, '..', 'src');
const PREPARE = /\.prepare\(\s*(`(?:[^`\\]|\\.)*`|'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*")\s*[,)]/gs;

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return entry.name.endsWith('.ts') ? [path] : [];
  });
}

type Query = { file: string; line: number; sql: string };

function staticQueries(): { queries: Query[]; dynamic: number } {
  const queries: Query[] = [];
  let dynamic = 0;
  for (const path of sourceFiles(SRC).sort()) {
    const text = readFileSync(path, 'utf-8');
    for (const match of text.matchAll(PREPARE)) {
      const raw = match[1];
      const body = raw.slice(1, -1);
      if (raw[0] === '`' && body.includes('${')) {
        dynamic++;
        continue;
      }
      queries.push({
        file: relative(join(SRC, '..'), path).split('\\').join('/'),
        line: text.slice(0, match.index).split('\n').length,
        sql: body.replace(/\\'/g, "'").replace(/\\"/g, '"'),
      });
    }
  }
  return { queries, dynamic };
}

let db: D1Database;
let dispose: () => Promise<void>;

beforeAll(async () => {
  ({ db, dispose } = await createRealDb(schema.objects.map((o) => o.sql)));
}, 60_000);

afterAll(async () => {
  await dispose();
});

async function compile(sql: string): Promise<string | null> {
  const binds = new Array((sql.match(/\?/g) ?? []).length).fill(null);
  try {
    await db.prepare(`EXPLAIN ${sql}`).bind(...binds).all();
    return null;
  } catch (error) {
    return String((error as Error).message).replace(/^D1_ERROR: /, '').replace(/ at offset \d+/, '').replace(/: SQLITE_ERROR$/, '');
  }
}

describe('쿼리와 운영 DB 표 구조', () => {
  it('검사 도구가 없는 열은 잡고 있는 열은 통과시킨다', async () => {
    expect(await compile('SELECT id FROM roles WHERE id = ?')).toBeNull();
    expect(await compile('SELECT is_system FROM roles')).toContain('no such column: is_system');
    expect(await compile('SELECT 1 FROM zz_no_such_table')).toContain('no such table');
  });

  it('운영에 없는 열·표를 읽는 쿼리가 기준선보다 늘지 않는다', async () => {
    const { queries } = staticQueries();
    // 쿼리를 하나도 못 찾았다면 검사가 아니라 추출이 고장 난 것이다.
    // 2026-12-26 에 핸들러 11개를 지운 뒤 278건이다. 핸들러를 더 지워 이 값 아래로 내려가면 함께 낮춘다.
    expect(queries.length).toBeGreaterThan(250);

    const found: Record<string, string[]> = {};
    for (const q of queries) {
      const error = await compile(q.sql);
      if (error) (found[q.file] ??= []).push(`${q.line}행: ${error}`);
    }

    const known = baseline.files as Record<string, number>;
    const problems: string[] = [];
    for (const file of new Set([...Object.keys(found), ...Object.keys(known)])) {
      const now = found[file]?.length ?? 0;
      const before = known[file] ?? 0;
      if (now > before) problems.push(`${file}: ${before}건 -> ${now}건 (늘었음)\n  ${found[file].join('\n  ')}`);
      if (now < before) problems.push(`${file}: ${before}건 -> ${now}건 (줄었음. schema-drift-baseline.json 을 ${now} 으로 낮춰 주세요)`);
    }
    expect(problems, problems.join('\n')).toEqual([]);
  }, 120_000);
});
