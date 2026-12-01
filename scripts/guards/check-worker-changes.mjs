#!/usr/bin/env node
/**
 * API 서버(Cloudflare Workers) 변경 경고 - 이번 push(또는 PR) 범위
 *
 * CI 는 프론트엔드(Cloudflare Pages)만 배포합니다. cloudflare-workers/ 를 바꾼 커밋은
 * 사람이 배포하기 전까지 운영에 반영되지 않습니다. 2026-01-04 이후 약 11개월 동안 Workers 변경이
 * 운영에 올라가지 않은 일이 있어서, 이번 범위에 Workers 변경이 있으면 CI 에 경고를 남깁니다.
 *
 * 이 검사는 "이번 범위" 만 봅니다. 운영 배포본이 main 보다 뒤처졌는지는
 * check-worker-deploy-drift.mjs 가 매번 따로 봅니다(경고를 한 번 놓쳐도 계속 뜨게 하려는 것).
 *
 * 막지 않고 알리기만 합니다. 종료 코드는 항상 0 입니다.
 *   - 시험·문서(test/, docs/, *.test.*, *.md, vitest.config.*)가 아닌 변경은 모두 배포에 영향을 준다고 보고 경고합니다.
 *   - 새로 추가된 마이그레이션은 deploy 전에 원격 적용이 필요하다고 안내합니다.
 *   - 이미 있던 마이그레이션 파일이 바뀌면 "다시 실행되지 않는다" 는 별도 경고를 남깁니다.
 *   - 비교 기준 커밋을 찾지 못하면 「미측정」 경고를 남깁니다. 미측정은 "변경 없음" 이 아닙니다.
 *   GITHUB_STEP_SUMMARY 가 있으면 작업 요약에도 같은 내용을 적습니다.
 *
 * 사용법
 *   node scripts/guards/check-worker-changes.mjs [비교 기준 커밋]
 *   인자가 없으면 환경 변수 BASE_SHA 를 씁니다(규칙은 lib/git-base.mjs).
 */

import fs from 'node:fs';
import { resolveBase } from './lib/git-base.mjs';
import { workerDiff, deploySteps, changedMigrationWarning } from './lib/worker-diff.mjs';

function summary(text) {
  const file = process.env.GITHUB_STEP_SUMMARY;
  if (file) fs.appendFileSync(file, `${text}\n`);
}

function warnUnmeasured(msg) {
  console.log(`::warning title=Workers 변경 검사 미측정::미측정: ${msg}`);
  summary(`### Workers 변경 검사 미측정\n\n${msg}\n\n"변경 없음" 이 아닙니다.`);
}

function main() {
  const r = resolveBase(process.argv[2]);
  if (r.error) return warnUnmeasured(`Workers 변경 여부를 확인하지 못했습니다. ${r.error}`);
  console.log(`비교 기준: ${r.label}`);

  const d = workerDiff(r.sha);
  if (d.error) return warnUnmeasured(d.error);
  if (d.entries.length === 0) {
    console.log('Workers 변경 없음: 이번 범위에 cloudflare-workers/ 변경이 없습니다.');
    return;
  }

  if (d.migrationsChanged.length > 0) {
    console.log(`::warning title=기존 마이그레이션 수정::${changedMigrationWarning(d.migrationsChanged)}`);
  }

  if (d.deploy.length === 0) {
    console.log(`Workers 변경 ${d.entries.length}개가 있지만 모두 시험·문서 파일이라 배포 결과는 바뀌지 않습니다.`);
    for (const f of d.other) console.log(`  ${f}`);
    return;
  }

  const steps = deploySteps(d.migrationsAdded);
  const title = 'Workers 수동 배포 필요';
  const msg =
    `cloudflare-workers/ 에서 배포에 영향을 주는 파일 ${d.deploy.length}개가 바뀌었습니다. ` +
    'CI 는 Workers 를 배포하지 않으므로, 머지·push 뒤 직접 배포해야 운영에 반영됩니다.' +
    (d.migrationsAdded.length > 0
      ? ` 새 D1 마이그레이션 ${d.migrationsAdded.length}개가 있어 deploy 전에 원격 적용이 먼저입니다.`
      : '');
  console.log(`::warning title=${title}::${msg}`);
  if (d.migrationsAdded.length > 0) {
    console.log(`::warning title=새 D1 마이그레이션::${d.migrationsAdded.join(', ')} - deploy 전에 원격 적용이 필요합니다.`);
  }

  console.log('\n배포 영향 파일:');
  for (const f of d.deploy) console.log(`  ${f}`);
  if (d.other.length > 0) {
    console.log('배포 무관 파일(시험·문서):');
    for (const f of d.other) console.log(`  ${f}`);
  }
  console.log('\n관련 커밋:');
  console.log(d.commits.split('\n').map((l) => `  ${l}`).join('\n'));
  console.log('\n배포 순서:');
  steps.forEach((s, i) => console.log(`  ${i + 1}. ${s}`));

  summary(
    [
      `### ${title}`,
      '',
      msg,
      ...(d.migrationsChanged.length > 0 ? ['', `> ${changedMigrationWarning(d.migrationsChanged)}`] : []),
      '',
      '**배포 영향 파일**',
      ...d.deploy.map((f) => `- \`${f}\``),
      '',
      '**관련 커밋**',
      ...d.commits.split('\n').map((l) => `- ${l}`),
      '',
      '**배포 순서**',
      '```',
      ...steps,
      '```',
    ].join('\n'),
  );
}

main();
