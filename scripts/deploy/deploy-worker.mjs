#!/usr/bin/env node
/**
 * API 서버(Cloudflare Workers) 운영 배포
 *
 * `cd cloudflare-workers && npx wrangler deploy` 를 감싸서, 배포 전에 다음을 확인하고
 * 배포되는 버전에 일반 변수 `DEPLOY_COMMIT=<SHA>` 를 넣어 커밋을 남깁니다(`--var`).
 * wrangler 4.54 의 `deploy` 에는 `--message` 가 없어서 변수로 기록합니다. CI 의 check-worker-deploy-drift.mjs 가
 * 이 기록으로 운영 배포본이 main 보다 뒤처졌는지 정확히 판단합니다.
 *
 * 배포 전 확인(하나라도 어긋나면 배포하지 않음)
 *   1. cloudflare-workers/ 에 커밋하지 않은 변경이 없다 (기록한 커밋과 올리는 내용이 같아야 한다)
 *   2. 로컬 HEAD 가 origin/main 과 같다 (오래된 로컬 사본으로 배포하는 것을 막는다)
 *   3. 원격 D1 에 적용하지 않은 마이그레이션이 없다
 *
 * 사용법 (저장소 루트에서)
 *   npm run deploy:worker              확인 후 배포
 *   npm run deploy:worker -- --check   확인만 하고 배포하지 않음
 *
 * wrangler 가 라우트 갱신 단계에서 실패해도(토큰에 Workers Routes 편집 권한이 없을 때) 코드 업로드와
 * 배포는 끝났을 수 있습니다. 그래서 종료 코드가 아니라 배포 기록에 이번 커밋이 올라갔는지로 성공을 판정합니다.
 */

import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const WORKER_DIR = path.join(ROOT, 'cloudflare-workers');
const DB_NAME = 'idea-on-action-db';
const checkOnly = process.argv.includes('--check');

function run(cmd, args, opts = {}) {
  const res = spawnSync(cmd, args, {
    cwd: opts.cwd ?? ROOT,
    encoding: 'utf8',
    env: { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' },
    stdio: opts.inherit ? ['ignore', 'inherit', 'inherit'] : ['ignore', 'pipe', 'pipe'],
    maxBuffer: 64 * 1024 * 1024,
  });
  return { status: res.status ?? 1, out: (res.stdout ?? '').trim(), err: (res.stderr ?? '').trim() };
}

function fail(msg) {
  console.error(`배포 중단: ${msg}`);
  process.exit(1);
}

// 1. 커밋하지 않은 변경
const dirty = run('git', ['status', '--porcelain', '--', 'cloudflare-workers']);
if (dirty.status !== 0) fail(`git status 실패: ${dirty.err}`);
if (dirty.out) fail(`cloudflare-workers/ 에 커밋하지 않은 변경이 있습니다.\n${dirty.out}`);

// 2. origin/main 과 같은 커밋인지
const fetched = run('git', ['fetch', 'origin', 'main', '--quiet']);
if (fetched.status !== 0) fail(`git fetch 실패: ${fetched.err}`);
const head = run('git', ['rev-parse', 'HEAD']).out;
const main = run('git', ['rev-parse', 'origin/main']).out;
if (!head || !main) fail('HEAD 또는 origin/main 을 읽지 못했습니다.');
if (head !== main) {
  const behind = run('git', ['rev-list', '--count', `${head}..${main}`]).out;
  const ahead = run('git', ['rev-list', '--count', `${main}..${head}`]).out;
  fail(`로컬 HEAD(${head.slice(0, 7)})가 origin/main(${main.slice(0, 7)})과 다릅니다 (ahead ${ahead}, behind ${behind}). pull 또는 push 로 맞춘 뒤 배포하세요.`);
}
console.log(`배포할 커밋: ${head.slice(0, 7)} (origin/main 과 같음)`);

// 3. 원격 마이그레이션
const mig = run('npx', ['wrangler', 'd1', 'migrations', 'list', DB_NAME, '--remote'], { cwd: WORKER_DIR });
if (mig.status !== 0) fail(`원격 마이그레이션 목록을 읽지 못했습니다(미측정):\n${mig.err || mig.out}`);
if (!/No migrations to apply/.test(mig.out)) {
  fail(`원격 D1 에 적용하지 않은 마이그레이션이 있습니다. 먼저 적용하세요:\n  cd cloudflare-workers && npx wrangler d1 migrations apply ${DB_NAME} --remote\n${mig.out}`);
}
console.log('원격 마이그레이션: 적용할 것 없음');

// 3-1. 쿼리 대조 테스트가 보는 운영 표 구조 복사본이 낡았는지 본다(경고만 하고 배포는 계속한다)
const snap = run('node', [path.join(ROOT, 'scripts', 'guards', 'snapshot-prod-schema.mjs'), '--check']);
if (snap.status === 0) console.log('운영 표 구조 복사본: 최신');
else if (snap.status === 1) console.log(`경고: 운영 표 구조가 테스트의 복사본과 다릅니다. 배포 뒤 \`npm run schema:snapshot\` 으로 갱신하세요.\n${snap.out}`);
else console.log(`경고: 운영 표 구조 복사본을 확인하지 못했습니다(미측정).\n${snap.err || snap.out}`);

if (checkOnly) {
  console.log('확인 완료(--check): 배포하지 않았습니다.');
  process.exit(0);
}

// 배포
console.log(`\nwrangler deploy --var DEPLOY_COMMIT:${head}`);
const dep = run('npx', ['wrangler', 'deploy', '--var', `DEPLOY_COMMIT:${head}`], { cwd: WORKER_DIR, inherit: true });

// 성공 판정: 배포 기록의 최신 버전 메시지에 이번 커밋이 있는가
const list = run('npx', ['wrangler', 'deployments', 'list', '--json'], { cwd: WORKER_DIR });
let latestVersion = null;
try {
  const ds = JSON.parse(list.out);
  const latest = [...ds].sort((a, b) => String(b.created_on).localeCompare(String(a.created_on)))[0];
  latestVersion = [...(latest?.versions ?? [])].sort((a, b) => (b.percentage ?? 0) - (a.percentage ?? 0))[0];
} catch {
  // 아래에서 미측정으로 처리
}
if (!latestVersion?.version_id) {
  console.error(`\n미측정: 배포 기록을 읽지 못했습니다(wrangler 종료 코드 ${dep.status}). \`npx wrangler deployments list\` 로 직접 확인하세요.`);
  process.exit(2);
}
const view = run('npx', ['wrangler', 'versions', 'view', latestVersion.version_id, '--json'], { cwd: WORKER_DIR });
let deployedCommit = '';
try {
  const bindings = JSON.parse(view.out)?.resources?.bindings ?? [];
  deployedCommit = bindings.find((b) => b?.name === 'DEPLOY_COMMIT')?.text ?? '';
} catch {
  // 빈 값으로 둔다
}
if (deployedCommit === head) {
  console.log(`\n배포 확인: 버전 ${latestVersion.version_id} (${latestVersion.percentage}%) 에 커밋 ${head.slice(0, 7)} 이 기록되었습니다.`);
  if (dep.status !== 0) {
    console.log('참고: wrangler 는 오류로 끝났지만 배포는 반영되었습니다. 보통 라우트 갱신 권한 부족이며, 라우트가 이미 연결돼 있으면 영향이 없습니다.');
  }
  process.exit(0);
}
console.error(`\n배포 실패: 최신 배포 버전(${latestVersion.version_id})에 이번 커밋 기록이 없습니다(wrangler 종료 코드 ${dep.status}).`);
process.exit(1);
