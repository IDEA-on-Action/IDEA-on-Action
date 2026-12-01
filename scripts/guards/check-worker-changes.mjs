#!/usr/bin/env node
/**
 * API 서버(Cloudflare Workers) 변경 경고
 *
 * CI 는 프론트엔드(Cloudflare Pages)만 배포합니다. cloudflare-workers/ 를 바꾼 커밋은
 * 사람이 `npx wrangler deploy` 를 실행하기 전까지 운영에 반영되지 않습니다.
 * 2026-01-04 이후 약 11개월 동안 Workers 변경이 운영에 올라가지 않은 일이 있어서,
 * 이번 push(또는 PR)에 Workers 변경이 있으면 CI 에 경고를 남깁니다.
 *
 * 이 검사는 막지 않고 알리기만 합니다. 종료 코드는 항상 0 입니다.
 *   - 시험·문서(test/, docs/, *.test.*, *.md, vitest.config.*)가 아닌 변경은 모두 배포에 영향을 준다고 보고,
 *     있으면 ::warning:: 으로 알리고, 배포 순서(마이그레이션 먼저, 그다음 deploy)를 안내합니다.
 *   - 시험·문서처럼 배포 결과를 바꾸지 않는 변경만 있으면 안내만 출력합니다.
 *   - 비교 기준 커밋을 찾지 못하면 「미측정」 경고를 남깁니다. 미측정은 "변경 없음" 이 아닙니다.
 *   GITHUB_STEP_SUMMARY 가 있으면 작업 요약에도 같은 내용을 적습니다.
 *
 * 사용법
 *   node scripts/guards/check-worker-changes.mjs [비교 기준 커밋]
 *   인자가 없으면 환경 변수 BASE_SHA 를 씁니다(규칙은 lib/git-base.mjs).
 */

import fs from 'node:fs';
import { git, resolveBase } from './lib/git-base.mjs';

const WORKER_DIR = 'cloudflare-workers/';
const MIGRATION_RE = /^cloudflare-workers\/migrations\/.+\.sql$/;
// 배포 결과를 바꾸지 않는다고 확실히 아는 것만 여기 둔다. 모르는 파일은 배포 영향으로 본다(보수적 기본값).
const NON_DEPLOY_RE = /(^cloudflare-workers\/(test|tests|docs)\/|\.test\.[cm]?[jt]sx?$|\.md$|^cloudflare-workers\/vitest\.config\.[cm]?[jt]s$)/;

function summary(text) {
  const file = process.env.GITHUB_STEP_SUMMARY;
  if (file) fs.appendFileSync(file, `${text}\n`);
}

/** 바뀐 파일을 배포 영향 / 마이그레이션 / 배포 무관 으로 나눈다. */
export function classify(files) {
  const deploy = [];
  const migrations = [];
  const other = [];
  for (const f of files) {
    if (MIGRATION_RE.test(f)) migrations.push(f);
    if (!NON_DEPLOY_RE.test(f)) deploy.push(f);
    else other.push(f);
  }
  return { deploy, migrations, other };
}

function main() {
  const r = resolveBase(process.argv[2]);
  if (r.error) {
    const msg = `미측정: Workers 변경 여부를 확인하지 못했습니다. ${r.error}`;
    console.log(`::warning title=Workers 변경 검사 미측정::${msg}`);
    summary(`### ⚠️ Workers 변경 검사 미측정\n\n${msg}\n\n"변경 없음" 이 아닙니다.`);
    return;
  }
  console.log(`비교 기준: ${r.label}`);

  const diff = git(['diff', '--name-only', `${r.sha}`, 'HEAD', '--', WORKER_DIR]);
  if (diff.status !== 0) {
    const msg = `미측정: git diff 실패 (${diff.err})`;
    console.log(`::warning title=Workers 변경 검사 미측정::${msg}`);
    summary(`### ⚠️ Workers 변경 검사 미측정\n\n${msg}`);
    return;
  }
  const files = diff.out.split('\n').filter(Boolean);
  if (files.length === 0) {
    console.log('Workers 변경 없음: 이번 범위에 cloudflare-workers/ 변경이 없습니다.');
    return;
  }

  const { deploy, migrations, other } = classify(files);
  const commits = git(['log', '--format=%h %s', `${r.sha}..HEAD`, '--', WORKER_DIR]).out;

  if (deploy.length === 0) {
    console.log(`Workers 변경 ${files.length}개가 있지만 모두 시험·문서 파일이라 배포 결과는 바뀌지 않습니다.`);
    for (const f of other) console.log(`  ${f}`);
    return;
  }

  const steps = [
    ...(migrations.length > 0
      ? ['cd cloudflare-workers && npx wrangler d1 migrations apply idea-on-action-db --remote']
      : []),
    'cd cloudflare-workers && npx wrangler deploy',
  ];

  const title = 'Workers 수동 배포 필요';
  const msg =
    `cloudflare-workers/ 에서 배포에 영향을 주는 파일 ${deploy.length}개가 바뀌었습니다. ` +
    'CI 는 Workers 를 배포하지 않으므로, 머지·push 뒤 직접 배포해야 운영에 반영됩니다.' +
    (migrations.length > 0 ? ` D1 마이그레이션 ${migrations.length}개가 있어 deploy 전에 원격 적용이 먼저입니다.` : '');
  console.log(`::warning title=${title}::${msg}`);
  if (migrations.length > 0) {
    console.log(`::warning title=D1 마이그레이션 포함::${migrations.join(', ')} - wrangler deploy 전에 원격 적용이 필요합니다.`);
  }

  console.log('\n배포 영향 파일:');
  for (const f of deploy) console.log(`  ${f}`);
  if (other.length > 0) {
    console.log('배포 무관 파일(시험·문서):');
    for (const f of other) console.log(`  ${f}`);
  }
  console.log('\n관련 커밋:');
  console.log(commits.split('\n').map((l) => `  ${l}`).join('\n'));
  console.log('\n배포 순서:');
  steps.forEach((s, i) => console.log(`  ${i + 1}. ${s}`));

  summary(
    [
      `### ⚠️ ${title}`,
      '',
      msg,
      '',
      '**배포 영향 파일**',
      ...deploy.map((f) => `- \`${f}\``),
      '',
      '**관련 커밋**',
      ...commits.split('\n').map((l) => `- ${l}`),
      '',
      '**배포 순서**',
      '```',
      ...steps,
      '```',
      '',
      '배포 뒤 `npx wrangler deployments list` 로 새 버전이 100% 인지 확인합니다.',
    ].join('\n'),
  );
}

main();
