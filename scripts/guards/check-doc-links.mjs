#!/usr/bin/env node
/**
 * 현행 문서의 상대 링크가 가리키는 파일이 저장소에 있는지 검사한다.
 *
 * 대상: git 이 추적하는 *.md 가운데 docs/archive/ 와 content/ 밖의 문서.
 * archive 는 옮겨 온 옛 문서라 링크를 고치지 않으므로 검사하지 않는다.
 * content/ 는 사이트에 올리는 글이라 링크가 저장소 경로가 아니라 사이트 주소다.
 * 깨진 링크가 하나라도 있으면 종료 코드 1 로 끝난다.
 *
 * 사용: node scripts/guards/check-doc-links.mjs
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, normalize } from 'node:path';

const EXCLUDED = [/^docs\/archive\//, /^content\//];

const files = execFileSync('git', ['ls-files', '-z', '*.md'], { encoding: 'utf8' })
  .split('\0')
  .filter((f) => f && !EXCLUDED.some((re) => re.test(f)));

// 문서를 하나도 못 찾았다면 검사가 아니라 목록 조회가 고장 난 것이다.
if (files.length === 0) {
  console.error('검사할 문서를 찾지 못했습니다. git ls-files 결과를 확인하세요.');
  process.exit(2);
}

const LINK = /!?\[[^\]]*\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"]*")?\s*\)/g;
const broken = [];
let checked = 0;

for (const file of files) {
  let inFence = false;
  const lines = readFileSync(file, 'utf8').split('\n');
  lines.forEach((line, i) => {
    if (/^\s*(```|~~~)/.test(line)) {
      inFence = !inFence;
      return;
    }
    if (inFence) return;
    // 인라인 코드 안의 대괄호·괄호는 링크가 아니다.
    const text = line.replace(/`[^`]*`/g, '');
    for (const m of text.matchAll(LINK)) {
      const raw = m[1];
      if (/^(https?:|mailto:|tel:|#)/i.test(raw)) continue;
      let target = raw.split('#')[0].split('?')[0];
      if (!target) continue;
      try {
        target = decodeURIComponent(target);
      } catch {
        // 퍼센트 인코딩이 아닌 경로는 그대로 쓴다.
      }
      const resolved = target.startsWith('/') ? normalize(target.slice(1)) : normalize(join(dirname(file), target));
      checked += 1;
      if (!existsSync(resolved)) broken.push(`${file}:${i + 1}  ${raw}`);
    }
  });
}

if (broken.length > 0) {
  console.error(`깨진 문서 링크 ${broken.length}건 (문서 ${files.length}개, 링크 ${checked}개 검사)`);
  for (const b of broken) console.error(`  ${b}`);
  console.error('\n링크를 고치거나, 옮긴 문서라면 새 경로로 바꿔 주세요.');
  process.exit(1);
}

console.log(`문서 링크 검사 통과: 문서 ${files.length}개, 링크 ${checked}개`);
