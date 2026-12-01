#!/usr/bin/env node
/**
 * 타입 오류 기준선 변경 검사
 *
 * check-type-baseline.mjs 는 "현재 오류 수가 기준선을 넘는가" 만 봅니다. 그래서 기준선 파일
 * (scripts/guards/type-baseline.json)을 손으로 고치거나 --allow-increase 로 올리면 늘어난
 * 오류도 통과합니다. 이 검사는 기준선 파일 자체를 이전 커밋과 비교해, 어느 파일의 허용
 * 오류 수든 늘었으면 실패시킵니다.
 *
 * 의도적인 증가는 범위 안의 커밋 메시지 하나에 다음 줄을 적어 허용합니다(사유는 비울 수 없습니다).
 *   Type-Baseline-Increase: <사유>
 *
 * 사용법
 *   node scripts/guards/check-type-baseline-diff.mjs <비교 기준 커밋>
 *   비교 기준 커밋을 인자로 주지 않으면 환경 변수 BASE_SHA 를 씁니다.
 *   값이 비었거나 0000... (새 브랜치 push) 이면 origin/main 과의 merge-base 를 씁니다.
 *
 * 결과
 *   - 통과: 종료 코드 0 (줄었거나 그대로, 또는 사유가 적힌 증가)
 *   - 위반: 종료 코드 1 (사유 없는 증가)
 *   - 미측정: 종료 코드 2. 비교 기준 커밋을 찾지 못했거나, 현재 기준선 파일이 없거나 읽히지 않는 경우입니다.
 *     미측정은 통과가 아닙니다.
 *   비교 기준 커밋에 기준선 파일이 아직 없으면(처음 도입) 비교 대상이 없으므로 그 사실을 출력하고 통과합니다.
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const BASELINE_REL = 'scripts/guards/type-baseline.json';
const MARKER_RE = /^Type-Baseline-Increase:[ \t]*(\S.*)$/m;

function git(args) {
  const res = spawnSync('git', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  return { status: res.status ?? 1, out: (res.stdout ?? '').trim(), err: (res.stderr ?? '').trim() };
}

function unmeasured(msg) {
  console.error(`미측정: ${msg}`);
  process.exit(2);
}

/** 기준선 JSON 을 { "<설정>\t<파일>": 허용 수 } 로 펼친다. */
export function flatten(baseline) {
  const flat = {};
  for (const [project, p] of Object.entries(baseline?.projects ?? {})) {
    for (const [file, count] of Object.entries(p?.files ?? {})) flat[`${project}\t${file}`] = count;
  }
  return flat;
}

/** 이전 기준선 대비 허용 수가 늘어난 항목. 새로 생긴 항목은 0 에서 늘어난 것으로 본다. */
export function findIncreases(before, after) {
  const a = flatten(before);
  const b = flatten(after);
  const out = [];
  for (const [key, count] of Object.entries(b)) {
    const prev = a[key] ?? 0;
    if (count > prev) {
      const [project, file] = key.split('\t');
      out.push({ project, file, prev, count });
    }
  }
  return out;
}

function resolveBase(arg) {
  let base = (arg ?? process.env.BASE_SHA ?? '').trim();
  if (!base || /^0+$/.test(base)) {
    const mb = git(['merge-base', 'HEAD', 'origin/main']);
    if (mb.status !== 0 || !mb.out) unmeasured(`비교 기준을 정하지 못했습니다(BASE_SHA 없음, origin/main merge-base 실패: ${mb.err})`);
    console.log(`비교 기준: origin/main 과의 merge-base ${mb.out.slice(0, 7)} (BASE_SHA 가 비었거나 새 브랜치)`);
    return mb.out;
  }
  const v = git(['rev-parse', '--verify', '--quiet', `${base}^{commit}`]);
  if (v.status !== 0 || !v.out) unmeasured(`비교 기준 커밋 ${base} 를 저장소에서 찾지 못했습니다. checkout 의 fetch-depth 를 확인하세요.`);
  console.log(`비교 기준: ${v.out.slice(0, 7)}`);
  return v.out;
}

function main() {
  const base = resolveBase(process.argv[2]);

  const headPath = path.join(ROOT, BASELINE_REL);
  if (!fs.existsSync(headPath)) unmeasured(`현재 기준선 파일이 없습니다 (${BASELINE_REL}).`);
  let after;
  try {
    after = JSON.parse(fs.readFileSync(headPath, 'utf8'));
  } catch (e) {
    unmeasured(`현재 기준선 파일을 읽지 못했습니다: ${e.message}`);
  }
  if (!after?.projects || typeof after.projects !== 'object') {
    unmeasured('현재 기준선 파일에 projects 가 없습니다.');
  }

  const shown = git(['show', `${base}:${BASELINE_REL}`]);
  if (shown.status !== 0) {
    const exists = git(['cat-file', '-e', `${base}^{commit}`]);
    if (exists.status !== 0) unmeasured(`비교 기준 커밋 ${base} 를 읽지 못했습니다.`);
    console.log(`통과: 비교 기준 커밋에 기준선 파일이 없습니다(처음 도입). 비교할 이전 값이 없습니다.`);
    return;
  }
  let before;
  try {
    before = JSON.parse(shown.out);
  } catch (e) {
    unmeasured(`비교 기준 커밋의 기준선 파일을 읽지 못했습니다: ${e.message}`);
  }

  const increases = findIncreases(before, after);
  const sumBefore = Object.values(flatten(before)).reduce((s, n) => s + n, 0);
  const sumAfter = Object.values(flatten(after)).reduce((s, n) => s + n, 0);
  console.log(`기준선 허용 합계: ${sumBefore} -> ${sumAfter}`);

  if (increases.length === 0) {
    console.log('통과: 기준선에서 허용 오류 수가 늘어난 항목이 없습니다.');
    return;
  }

  const log = git(['log', '--format=%B%x00', `${base}..HEAD`]);
  if (log.status !== 0) unmeasured(`커밋 메시지를 읽지 못했습니다: ${log.err}`);
  const reasons = log.out
    .split('\0')
    .map((m) => m.match(MARKER_RE)?.[1]?.trim())
    .filter(Boolean);

  const list = increases.map((i) => `  ${i.file}: ${i.prev} -> ${i.count} (${i.project})`).join('\n');
  if (reasons.length > 0) {
    console.log(`통과(사유 있는 증가): 기준선에서 늘어난 항목 ${increases.length}개`);
    console.log(list);
    for (const r of reasons) console.log(`  사유: ${r}`);
    console.log('::warning::타입 오류 기준선이 늘어났습니다. 커밋 메시지의 Type-Baseline-Increase 사유를 확인하세요.');
    return;
  }

  console.error(`위반: 기준선에서 허용 오류 수가 늘어난 항목 ${increases.length}개`);
  console.error(list);
  console.error('\n늘어난 오류를 고치고 기준선을 되돌리세요. 의도적인 증가라면 커밋 메시지에');
  console.error('`Type-Baseline-Increase: <사유>` 줄을 넣으세요.');
  process.exit(1);
}

main();
