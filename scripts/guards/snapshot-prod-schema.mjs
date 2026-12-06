#!/usr/bin/env node
/**
 * 운영 D1 의 표 구조를 읽어 쿼리 대조 테스트의 기준 파일과 맞춘다.
 *
 * cloudflare-workers/test/schema-drift.test.ts 는 운영 DB 를 직접 보지 않고
 * test/fixtures/prod-schema.json(복사본)과 비교한다. 운영 DB 에 마이그레이션을 적용하면
 * 복사본이 낡으므로 이 명령으로 다시 뜬다.
 *
 *   npm run schema:snapshot           복사본을 운영 구조로 다시 쓴다
 *   npm run schema:snapshot -- --check  다르면 종료 코드 1 (파일은 건드리지 않는다)
 *
 * 읽기 전용이다(sqlite_master 조회). wrangler 로그인이 필요하다.
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const WORKER_DIR = path.join(ROOT, 'cloudflare-workers');
const FIXTURE = path.join(WORKER_DIR, 'test', 'fixtures', 'prod-schema.json');
const DB_NAME = 'idea-on-action-db';
const CHECK = process.argv.includes('--check');

const SQL =
  "SELECT type, name, sql FROM sqlite_master WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' " +
  "ORDER BY CASE type WHEN 'table' THEN 0 WHEN 'view' THEN 1 ELSE 2 END, name";

const res = spawnSync('npx', ['wrangler', 'd1', 'execute', DB_NAME, '--remote', '--json', '--command', SQL], {
  cwd: WORKER_DIR,
  encoding: 'utf-8',
  maxBuffer: 64 * 1024 * 1024,
});
if (res.status !== 0) {
  console.error(`운영 표 구조를 읽지 못했습니다(미측정):\n${res.stderr || res.stdout}`);
  process.exit(2);
}

let rows;
try {
  rows = JSON.parse(res.stdout)[0].results;
} catch (error) {
  console.error(`wrangler 출력을 해석하지 못했습니다(미측정): ${error.message}`);
  process.exit(2);
}
// 표가 하나도 없으면 조회가 잘못된 것이다
if (!Array.isArray(rows) || rows.filter((r) => r.type === 'table').length < 10) {
  console.error(`읽은 표가 너무 적습니다(${Array.isArray(rows) ? rows.length : 0}개). 조회 대상을 확인하세요(미측정).`);
  process.exit(2);
}

// 가상 표(FTS)가 스스로 만드는 보조 표는 뺀다. 가상 표를 만들면 함께 생긴다.
const virtual = rows.filter((r) => /^CREATE VIRTUAL TABLE/i.test(r.sql)).map((r) => r.name);
const SHADOW = ['data', 'idx', 'docsize', 'config', 'content'];
const isShadow = (name) => virtual.some((v) => name.startsWith(`${v}_`) && SHADOW.includes(name.slice(v.length + 1)));
const objects = rows.filter((r) => !isShadow(r.name)).map((r) => ({ type: r.type, name: r.name, sql: r.sql }));

const key = (list) => JSON.stringify([...list].sort((a, b) => (a.type + a.name).localeCompare(b.type + b.name)));
const current = fs.existsSync(FIXTURE) ? JSON.parse(fs.readFileSync(FIXTURE, 'utf-8')) : { objects: [] };

if (key(current.objects) === key(objects)) {
  console.log(`운영 표 구조와 복사본이 같습니다(객체 ${objects.length}개, 복사본 기준일 ${current.captured_at}).`);
  process.exit(0);
}

const before = new Map(current.objects.map((o) => [`${o.type} ${o.name}`, o.sql]));
const after = new Map(objects.map((o) => [`${o.type} ${o.name}`, o.sql]));
const changes = [];
for (const [name, sql] of after) {
  if (!before.has(name)) changes.push(`추가: ${name}`);
  else if (before.get(name) !== sql) changes.push(`변경: ${name}`);
}
for (const name of before.keys()) if (!after.has(name)) changes.push(`삭제: ${name}`);
console.log(`운영 표 구조가 복사본(${current.captured_at ?? '없음'})과 다릅니다:\n  ${changes.join('\n  ')}`);

if (CHECK) {
  console.log('\n복사본을 갱신하려면: npm run schema:snapshot');
  process.exit(1);
}

const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date());
const doc = { source: `운영 D1 ${DB_NAME} 의 sqlite_master`, captured_at: today, objects };
fs.writeFileSync(FIXTURE, `${JSON.stringify(doc, null, 1)}\n`);
console.log(`\n복사본을 다시 썼습니다: ${path.relative(ROOT, FIXTURE)}\n이어서 Workers 테스트를 돌려 기준선(schema-drift-baseline.json)을 맞추세요.`);
