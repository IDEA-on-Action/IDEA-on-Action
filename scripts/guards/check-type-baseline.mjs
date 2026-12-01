#!/usr/bin/env node
/**
 * 타입 오류 기준선 검사
 *
 * 저장소에는 이미 타입 오류가 많아서 tsc 를 그대로 CI 에 걸면 매번 실패합니다.
 * 그래서 현재 오류 수를 파일별로 기준선(type-baseline.json)에 적어 두고,
 * 어느 파일이든 기준선보다 오류가 늘면 실패시킵니다. 줄어드는 것은 통과입니다.
 *
 * 검사 대상 프로젝트: tsconfig.app.json, tsconfig.node.json
 *   루트 tsconfig.json 은 "files": [] 에 references 만 있어서 `tsc --noEmit` 으로는
 *   파일을 하나도 검사하지 않습니다(오류 0, 검사 파일 0). 그래서 각 설정을 직접 지정합니다.
 *
 * 사용법
 *   node scripts/guards/check-type-baseline.mjs           검사
 *   node scripts/guards/check-type-baseline.mjs --update  기준선 갱신(오류를 고친 뒤 실행)
 *
 * 결과
 *   - 통과: 종료 코드 0
 *   - 위반(기준선보다 오류 증가): 종료 코드 1
 *   - 미측정: 종료 코드 2. 검사한 소스 파일이 0개이거나, tsc 가 실행되지 않았거나,
 *     양성 대조군이 실패한 경우입니다. 미측정은 통과가 아닙니다.
 *
 * 양성 대조군: 실행할 때마다 일부러 타입 오류를 넣은 임시 파일을 같은 tsc 로 검사해
 * 오류 파서가 그 오류를 잡는지 확인합니다. 잡지 못하면 이후의 "0건" 은 믿을 수 없으므로 미측정입니다.
 */

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const BASELINE_PATH = path.join(ROOT, 'scripts', 'guards', 'type-baseline.json');
const TSC = path.join(ROOT, 'node_modules', 'typescript', 'bin', 'tsc');
const PROJECTS = ['tsconfig.app.json', 'tsconfig.node.json'];
const GLOBAL_KEY = '<global>';

const ERROR_RE = /^(.+?)\((\d+),(\d+)\): error (TS\d+):/;
const GLOBAL_ERROR_RE = /^error (TS\d+):/;

function runTsc(args) {
  const res = spawnSync(process.execPath, [TSC, ...args], {
    cwd: ROOT,
    encoding: 'utf8',
    maxBuffer: 256 * 1024 * 1024,
  });
  if (res.error) throw res.error;
  return { status: res.status, out: `${res.stdout ?? ''}${res.stderr ?? ''}` };
}

/** tsc 출력에서 파일별 오류 수와 검사한 소스 파일 수를 뽑는다. */
export function parseTscOutput(out) {
  const files = {};
  let total = 0;
  let checked = 0;
  for (const raw of out.split(/\r?\n/)) {
    const line = raw.trimEnd();
    if (!line || line.startsWith(' ')) continue; // 오류 설명의 이어지는 줄
    const m = line.match(ERROR_RE);
    if (m) {
      const rel = path.relative(ROOT, path.resolve(ROOT, m[1])).split(path.sep).join('/');
      files[rel] = (files[rel] ?? 0) + 1;
      total += 1;
      continue;
    }
    if (GLOBAL_ERROR_RE.test(line)) {
      files[GLOBAL_KEY] = (files[GLOBAL_KEY] ?? 0) + 1;
      total += 1;
      continue;
    }
    // --listFiles 가 내는 파일 경로 줄. node_modules 와 선언 라이브러리는 세지 않는다.
    if (path.isAbsolute(line) && !line.includes('/node_modules/')) checked += 1;
  }
  return { files, total, checked };
}

function positiveControl() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'type-baseline-'));
  const file = path.join(dir, 'control.ts');
  fs.writeFileSync(file, "const n: number = 'not a number';\nexport { n };\n");
  try {
    const { out } = runTsc(['--noEmit', '--pretty', 'false', '--skipLibCheck', file]);
    const lines = out.split(/\r?\n/).filter((l) => ERROR_RE.test(l));
    return lines.length === 1 && lines[0].includes('TS2322');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

function measure() {
  const result = {};
  for (const project of PROJECTS) {
    const { status, out } = runTsc(['--noEmit', '-p', project, '--pretty', 'false', '--listFiles']);
    const parsed = parseTscOutput(out);
    result[project] = { status, ...parsed };
  }
  return result;
}

function sortObject(obj) {
  return Object.fromEntries(Object.entries(obj).sort(([a], [b]) => a.localeCompare(b)));
}

function main() {
  const update = process.argv.includes('--update');

  if (!fs.existsSync(TSC)) {
    console.error(`미측정: TypeScript 컴파일러가 없습니다 (${path.relative(ROOT, TSC)}). npm ci 를 먼저 실행하세요.`);
    process.exit(2);
  }
  if (!positiveControl()) {
    console.error('미측정: 양성 대조군 실패. 일부러 넣은 타입 오류를 파서가 잡지 못했습니다.');
    process.exit(2);
  }

  const measured = measure();
  for (const [project, r] of Object.entries(measured)) {
    console.log(`${project}: 검사 파일 ${r.checked}개, 타입 오류 ${r.total}건 (tsc 종료 코드 ${r.status})`);
    if (r.checked === 0) {
      console.error(`미측정: ${project} 가 소스 파일을 하나도 검사하지 않았습니다. 설정을 확인하세요.`);
      process.exit(2);
    }
    if (r.status !== 0 && r.total === 0) {
      console.error(`미측정: ${project} 에서 tsc 가 실패했는데 오류를 읽지 못했습니다.`);
      process.exit(2);
    }
  }

  if (update) {
    const baseline = {
      note: '타입 오류 기준선. 오류를 고친 뒤 `npm run typecheck:baseline -- --update` 로 갱신합니다. 손으로 수를 늘리지 마세요.',
      typescript: JSON.parse(fs.readFileSync(path.join(ROOT, 'node_modules', 'typescript', 'package.json'), 'utf8')).version,
      projects: Object.fromEntries(
        Object.entries(measured).map(([p, r]) => [p, { total: r.total, files: sortObject(r.files) }]),
      ),
    };
    fs.writeFileSync(BASELINE_PATH, `${JSON.stringify(baseline, null, 2)}\n`);
    console.log(`기준선을 갱신했습니다: ${path.relative(ROOT, BASELINE_PATH)}`);
    return;
  }

  if (!fs.existsSync(BASELINE_PATH)) {
    console.error(`미측정: 기준선 파일이 없습니다 (${path.relative(ROOT, BASELINE_PATH)}). --update 로 만드세요.`);
    process.exit(2);
  }
  const baseline = JSON.parse(fs.readFileSync(BASELINE_PATH, 'utf8'));

  const increases = [];
  let decreased = 0;
  for (const [project, r] of Object.entries(measured)) {
    const base = baseline.projects?.[project]?.files ?? {};
    for (const [file, count] of Object.entries(r.files)) {
      const allowed = base[file] ?? 0;
      if (count > allowed) increases.push({ project, file, allowed, count });
    }
    for (const [file, allowed] of Object.entries(base)) {
      if ((r.files[file] ?? 0) < allowed) decreased += allowed - (r.files[file] ?? 0);
    }
  }

  if (increases.length > 0) {
    console.error(`\n위반: 기준선보다 타입 오류가 늘어난 파일 ${increases.length}개`);
    for (const i of increases) {
      console.error(`  ${i.file}: ${i.allowed} -> ${i.count} (${i.project})`);
    }
    console.error('\n늘어난 오류를 고치세요. 오류 목록은 `npx tsc --noEmit -p <설정>` 으로 볼 수 있습니다.');
    process.exit(1);
  }

  console.log('통과: 기준선보다 타입 오류가 늘어난 파일이 없습니다.');
  if (decreased > 0) {
    console.log(`줄어든 오류 ${decreased}건이 있습니다. \`npm run typecheck:baseline -- --update\` 로 기준선을 낮춰 두면 다시 늘어나는 것을 막을 수 있습니다.`);
  }
}

main();
