/**
 * cloudflare-workers/ 변경을 배포 관점으로 나누는 도우미.
 * check-worker-changes.mjs(이번 push 범위)와 check-worker-deploy-drift.mjs(운영 배포본 대비)가 함께 쓴다.
 */

import { git } from './git-base.mjs';

export const WORKER_DIR = 'cloudflare-workers/';
const MIGRATION_RE = /^cloudflare-workers\/migrations\/.+\.sql$/;
// 배포 결과를 바꾸지 않는다고 확실히 아는 것만 여기 둔다. 모르는 파일은 배포 영향으로 본다(보수적 기본값).
const NON_DEPLOY_RE = /(^cloudflare-workers\/(test|tests|docs)\/|\.test\.[cm]?[jt]sx?$|\.md$|^cloudflare-workers\/vitest\.config\.[cm]?[jt]s$)/;

/**
 * @param {{status: string, file: string}[]} entries  git diff --name-status 결과(A/M/D/R...)
 */
export function classify(entries) {
  const deploy = [];
  const other = [];
  const migrationsAdded = [];
  const migrationsChanged = [];
  for (const { status, file } of entries) {
    if (MIGRATION_RE.test(file)) {
      if (status.startsWith('A')) migrationsAdded.push(file);
      else migrationsChanged.push(`${file} (${status})`);
    }
    if (NON_DEPLOY_RE.test(file)) other.push(file);
    else deploy.push(file);
  }
  return { deploy, other, migrationsAdded, migrationsChanged };
}

/**
 * base..HEAD 사이의 cloudflare-workers/ 변경.
 * @returns {{ entries, deploy, other, migrationsAdded, migrationsChanged, commits: string } | { error: string }}
 */
export function workerDiff(base, head = 'HEAD') {
  const diff = git(['diff', '--name-status', '--no-renames', base, head, '--', WORKER_DIR]);
  if (diff.status !== 0) return { error: `git diff 실패 (${diff.err})` };
  const entries = diff.out
    .split('\n')
    .filter(Boolean)
    .map((line) => {
      const [status, ...rest] = line.split('\t');
      return { status, file: rest[rest.length - 1] };
    });
  const log = git(['log', '--format=%h %s', `${base}..${head}`, '--', WORKER_DIR]);
  return { entries, ...classify(entries), commits: log.out };
}

/** 배포 순서 안내. 새 마이그레이션이 있을 때만 원격 적용을 앞에 둔다. */
export function deploySteps(migrationsAdded) {
  return [
    ...(migrationsAdded.length > 0
      ? ['cd cloudflare-workers && npx wrangler d1 migrations apply idea-on-action-db --remote']
      : []),
    'npm run deploy:worker   # 루트에서 실행. 배포 기록에 커밋을 남긴다',
  ];
}

/** 이미 적용된 마이그레이션 파일을 고친 경우의 경고 문구. */
export function changedMigrationWarning(list) {
  return (
    `이미 있던 마이그레이션 파일이 바뀌었습니다: ${list.join(', ')}. ` +
    '원격에 이미 적용된 마이그레이션은 다시 실행되지 않으므로, 스키마를 바꾸려면 새 번호의 마이그레이션 파일을 추가해야 합니다. 주석만 바꿨다면 무시해도 됩니다.'
  );
}
