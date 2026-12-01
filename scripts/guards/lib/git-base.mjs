/**
 * CI 검사들이 공통으로 쓰는 git 도우미.
 *
 * 비교 기준 커밋을 정하는 규칙을 한곳에 둡니다. 검사마다 따로 두면 한쪽만 고쳐져 어긋납니다.
 *   - 인자 또는 환경 변수 BASE_SHA 가 있으면 그 커밋(push 는 event.before, PR 은 base.sha)
 *   - 비었거나 0000... (새 브랜치 push) 이면 origin/main 과의 merge-base
 */

import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

export function git(args) {
  const res = spawnSync('git', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  return { status: res.status ?? 1, out: (res.stdout ?? '').trim(), err: (res.stderr ?? '').trim() };
}

/**
 * 비교 기준 커밋을 정한다.
 * @returns {{ sha: string, label: string } | { error: string }}
 */
export function resolveBase(arg) {
  const base = (arg ?? process.env.BASE_SHA ?? '').trim();
  if (!base || /^0+$/.test(base)) {
    const mb = git(['merge-base', 'HEAD', 'origin/main']);
    if (mb.status !== 0 || !mb.out) {
      return { error: `비교 기준을 정하지 못했습니다(BASE_SHA 없음, origin/main merge-base 실패: ${mb.err})` };
    }
    return { sha: mb.out, label: `origin/main 과의 merge-base ${mb.out.slice(0, 7)} (BASE_SHA 가 비었거나 새 브랜치)` };
  }
  const v = git(['rev-parse', '--verify', '--quiet', `${base}^{commit}`]);
  if (v.status !== 0 || !v.out) {
    return { error: `비교 기준 커밋 ${base} 를 저장소에서 찾지 못했습니다. checkout 의 fetch-depth 를 확인하세요.` };
  }
  return { sha: v.out, label: v.out.slice(0, 7) };
}
