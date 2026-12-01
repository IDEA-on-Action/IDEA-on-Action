#!/usr/bin/env node
/**
 * 운영 Workers 배포본이 main 보다 뒤처졌는지 확인
 *
 * check-worker-changes.mjs 는 "이번 push 범위" 만 보므로, 그 경고를 한 번 놓치면 다음 push 부터는
 * 조용히 지나갑니다. 이 검사는 매 CI 마다 운영에 올라간 버전을 Cloudflare API 로 읽어 main 과 비교합니다.
 *
 * 비교 방법
 *   1. 배포 기록에 커밋이 있으면(정확): `npm run deploy:worker` 는 배포 버전에 일반 변수 `DEPLOY_COMMIT=<SHA>` 를 남긴다
 *      (버전 메시지 `commit:<SHA>` 도 읽는다).
 *      그 커밋부터 HEAD 까지 배포 영향이 있는 cloudflare-workers/ 변경이 있으면 경고한다.
 *   2. 배포 기록에 커밋이 없으면(추정): 마지막 배포 시각과, 배포 영향이 있는 마지막 Workers 커밋 시각을 비교한다.
 *      오래된 로컬 사본으로 배포한 경우(배포 시각은 늦지만 내용은 옛것)는 이 방법으로 잡지 못한다.
 *      그래서 이 경우에는 항상 「deploy:worker 로 배포해 커밋을 남기라」는 안내를 함께 낸다.
 *
 * 막지 않고 알리기만 합니다. 종료 코드는 항상 0 입니다.
 * 토큰이 없거나 API 호출이 실패하면 「미측정」 경고를 남깁니다. 미측정은 "최신" 이 아닙니다.
 *
 * 환경 변수
 *   CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID   Workers 읽기 권한이 있는 토큰
 *   WORKER_DEPLOY_FIXTURE                         시험용. API 대신 이 JSON 파일을 읽는다
 *                                                 형식: { "deployments": [...], "versions": { "<id>": { 버전 상세 API 의 result } } }
 */

import fs from 'node:fs';
import path from 'node:path';
import { ROOT, git } from './lib/git-base.mjs';
import { WORKER_DIR, workerDiff, deploySteps, changedMigrationWarning } from './lib/worker-diff.mjs';

const COMMIT_RE = /commit:([0-9a-f]{40})/;
const SHA_RE = /^[0-9a-f]{40}$/;

/** 버전 상세에서 배포 커밋을 읽는다. DEPLOY_COMMIT 변수가 우선, 없으면 버전 메시지. */
export function commitOf(version) {
  const v = version?.resources?.bindings?.find((b) => b?.name === 'DEPLOY_COMMIT')?.text ?? '';
  if (SHA_RE.test(v)) return v;
  return (version?.annotations?.['workers/message'] ?? '').match(COMMIT_RE)?.[1] ?? null;
}

function summary(text) {
  const file = process.env.GITHUB_STEP_SUMMARY;
  if (file) fs.appendFileSync(file, `${text}\n`);
}

function warn(title, msg) {
  console.log(`::warning title=${title}::${msg}`);
}

function unmeasured(msg) {
  warn('운영 Workers 비교 미측정', `미측정: ${msg}`);
  summary(`### 운영 Workers 비교 미측정\n\n${msg}\n\n"최신" 이 아닙니다.`);
}

function workerName() {
  const toml = fs.readFileSync(path.join(ROOT, 'cloudflare-workers', 'wrangler.toml'), 'utf8');
  const m = toml.match(/^name\s*=\s*"([^"]+)"/m);
  return m ? m[1] : null;
}

async function cfGet(urlPath) {
  const res = await fetch(`https://api.cloudflare.com/client/v4${urlPath}`, {
    headers: { Authorization: `Bearer ${process.env.CLOUDFLARE_API_TOKEN}` },
  });
  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.success) {
    const codes = (body?.errors ?? []).map((e) => `${e.code} ${e.message}`).join('; ');
    throw new Error(`HTTP ${res.status} ${codes}`);
  }
  return body.result;
}

/** 운영 배포 정보: { createdOn, versionId, message } */
async function loadDeployment(name) {
  if (process.env.WORKER_DEPLOY_FIXTURE) {
    const fx = JSON.parse(fs.readFileSync(process.env.WORKER_DEPLOY_FIXTURE, 'utf8'));
    return pickLatest(fx.deployments, (id) => fx.versions?.[id] ?? {});
  }
  const acc = process.env.CLOUDFLARE_ACCOUNT_ID;
  const base = `/accounts/${acc}/workers/scripts/${name}`;
  const result = await cfGet(`${base}/deployments`);
  const deployments = result?.deployments ?? [];
  const latest = pickLatest(deployments, () => null);
  if (!latest) return null;
  const version = await cfGet(`${base}/versions/${latest.versionId}`);
  return { ...latest, commit: commitOf(version) };
}

function pickLatest(deployments, versionOf) {
  if (!Array.isArray(deployments) || deployments.length === 0) return null;
  const latest = [...deployments].sort((a, b) => String(b.created_on).localeCompare(String(a.created_on)))[0];
  const top = [...(latest.versions ?? [])].sort((a, b) => (b.percentage ?? 0) - (a.percentage ?? 0))[0];
  const versionId = top?.version_id;
  const v = versionOf(versionId);
  return {
    createdOn: latest.created_on,
    versionId,
    percentage: top?.percentage,
    commit: commitOf(v),
  };
}

function kst(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return String(iso);
  return new Date(d.getTime() + 9 * 3600 * 1000).toISOString().replace('T', ' ').slice(0, 16) + ' KST';
}

function reportBehind(how, d, extra = []) {
  const steps = deploySteps(d.migrationsAdded);
  const msg =
    `운영 Workers 에 반영되지 않은 cloudflare-workers/ 변경이 있습니다(${how}). ` +
    `배포 영향 파일 ${d.deploy.length}개. 직접 배포해야 운영에 반영됩니다.`;
  warn('운영 Workers 가 main 보다 뒤처짐', msg);
  if (d.migrationsAdded.length > 0) {
    warn('새 D1 마이그레이션', `${d.migrationsAdded.join(', ')} - 원격에 적용됐는지 확인한 뒤 deploy 하세요.`);
  }
  if (d.migrationsChanged.length > 0) warn('기존 마이그레이션 수정', changedMigrationWarning(d.migrationsChanged));
  console.log('\n반영되지 않은 커밋:');
  console.log(d.commits.split('\n').map((l) => `  ${l}`).join('\n'));
  console.log('\n배포 순서:');
  steps.forEach((s, i) => console.log(`  ${i + 1}. ${s}`));
  summary(
    [
      '### 운영 Workers 가 main 보다 뒤처짐',
      '',
      msg,
      ...extra.map((e) => `\n> ${e}`),
      '',
      '**반영되지 않은 커밋**',
      ...d.commits.split('\n').map((l) => `- ${l}`),
      '',
      '**배포 순서**',
      '```',
      ...steps,
      '```',
    ].join('\n'),
  );
}

async function main() {
  const name = workerName();
  if (!name) return unmeasured('cloudflare-workers/wrangler.toml 에서 Worker 이름을 읽지 못했습니다.');
  if (!process.env.WORKER_DEPLOY_FIXTURE && (!process.env.CLOUDFLARE_API_TOKEN || !process.env.CLOUDFLARE_ACCOUNT_ID)) {
    return unmeasured('CLOUDFLARE_API_TOKEN 또는 CLOUDFLARE_ACCOUNT_ID 가 없습니다(포크 PR 이면 정상).');
  }

  let dep;
  try {
    dep = await loadDeployment(name);
  } catch (e) {
    return unmeasured(`Cloudflare API 로 배포 정보를 읽지 못했습니다: ${e.message}. 토큰에 Workers Scripts 읽기 권한이 있는지 확인하세요.`);
  }
  if (!dep) return unmeasured(`${name} 의 배포 기록이 없습니다.`);

  console.log(`운영 배포: ${kst(dep.createdOn)}, 버전 ${dep.versionId} (${dep.percentage ?? '?'}%)`);
  if (dep.commit) {
    const sha = dep.commit;
    console.log(`배포 기록의 커밋: ${sha.slice(0, 7)}`);
    const exists = git(['cat-file', '-e', `${sha}^{commit}`]);
    if (exists.status !== 0) {
      warn('운영 Workers 커밋 확인 불가', `배포 기록의 커밋 ${sha.slice(0, 7)} 이 저장소에 없습니다. push 하지 않은 커밋으로 배포했을 수 있습니다.`);
      return;
    }
    const d = workerDiff(sha);
    if (d.error) return unmeasured(d.error);
    if (d.deploy.length === 0) {
      console.log(`최신: 배포 커밋 ${sha.slice(0, 7)} 이후 배포 영향이 있는 cloudflare-workers/ 변경이 없습니다.`);
      return;
    }
    return reportBehind(`배포 커밋 ${sha.slice(0, 7)} 기준`, d);
  }

  // 커밋 기록이 없는 배포: 시각으로 추정한다.
  const notice =
    '배포 기록에 커밋(DEPLOY_COMMIT)이 없어 시각으로 추정했습니다. 오래된 로컬 사본으로 배포한 경우는 이 방법으로 잡지 못합니다. ' +
    '앞으로는 `npm run deploy:worker` 로 배포하면 커밋이 기록되어 정확히 비교됩니다.';
  console.log(`::notice title=운영 Workers 비교는 추정::${notice}`);
  const deployedAt = new Date(dep.createdOn);
  const log = git(['log', '--format=%H %cI', '--', WORKER_DIR]);
  if (log.status !== 0) return unmeasured(`git log 실패 (${log.err})`);
  // 배포 시각보다 늦게 커밋된 것 중 배포 영향이 있는 변경이 있는지 본다
  const after = log.out
    .split('\n')
    .filter(Boolean)
    .map((l) => l.split(' '))
    .filter(([, at]) => new Date(at) > deployedAt);
  if (after.length === 0) {
    console.log('추정 최신: 배포 시각 이후 커밋된 cloudflare-workers/ 변경이 없습니다.');
    summary(`### 운영 Workers 비교 (추정)\n\n배포 시각 이후 Workers 커밋이 없습니다.\n\n> ${notice}`);
    return;
  }
  const oldest = after[after.length - 1][0];
  const d = workerDiff(`${oldest}^`);
  if (d.error) return unmeasured(d.error);
  if (d.deploy.length === 0) {
    console.log('추정 최신: 배포 시각 이후의 Workers 커밋은 시험·문서 변경뿐입니다.');
    return;
  }
  return reportBehind(`배포 시각 ${kst(dep.createdOn)} 기준 추정`, d, [notice]);
}

main().catch((e) => unmeasured(`예상하지 못한 오류: ${e.message}`));
