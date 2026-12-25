/**
 * 자동 공개 가능 여부 검사
 *
 * 대표 승인 없이 병합해도 되는 변경은 기술 동향과 개발 소식 글뿐이다(2026-12-25 결정).
 * 기준 커밋과 비교해 바뀐 파일을 모두 보고, 하나라도 범위를 벗어나면 종료 코드 1 로 끝낸다.
 * 연락처와 금액은 모양으로 찾는다. 고객 이름은 여기서 거르지 못하므로 올리기 전에 사람이나 에이전트가 읽어 확인한다.
 *
 * 실행: npx tsx scripts/guards/check-auto-publish.ts [기준, 기본값 origin/main]
 */

import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { isAutoPublishCategory, parseFrontMatter, parseSitePost } from '../../src/lib/site-content'

export interface Change {
  /** git 의 상태 글자(A 추가, M 수정, D 삭제 등) */
  status: string
  file: string
  before: string | null
  after: string | null
}

const BLOCKED_PATTERNS: [string, RegExp][] = [
  ['긴 줄표', /[—―]/],
  ['표', /^\s*\|/m],
  ['HTML 태그', /<[a-z!/][^>]*>/i],
  ['전화번호', /(?<!\d)0\d{1,2}[-. ]?\d{3,4}[-. ]?\d{4}(?!\d)/],
  ['메일 주소', /[\w.+-]+@[\w-]+\.[\w.]+/],
  ['금액', /\d[\d,.]*\s*(?:천|만|백만|천만|억|조)?\s*원(?![가-힣])|\d[\d,.]*\s*(?:천|만|백만|천만|억|조)\s*원|₩\s*\d/],
  ['비밀값', /(?:sk-|ghp_|github_pat_|AKIA)[A-Za-z0-9_-]{8,}/],
]

/** 자동 공개를 막는 이유를 돌려준다. 빈 목록이면 자동 공개할 수 있다 */
export function autoPublishProblems(changes: Change[]): string[] {
  if (changes.length === 0) return ['바뀐 파일이 없습니다']
  return changes.flatMap(({ status, file, before, after }) => {
    if (!/^content\/posts\/[^/]+\.md$/.test(file)) return [`${file}: 글이 아닌 파일은 대표가 병합합니다`]
    if ((status !== 'A' && status !== 'M') || after === null) return [`${file}: 글을 지우거나 이름을 바꾸는 변경은 대표가 병합합니다`]

    const { post, errors } = parseSitePost(path.basename(file), after)
    if (!post) return errors.map((error) => `${file}: ${error}`)

    const problems: string[] = []
    if (!isAutoPublishCategory(post.categoryName)) problems.push(`분류가 ${post.categoryName} 인 글은 대표가 병합합니다`)
    const beforeCategory = before === null ? null : parseFrontMatter(before)?.data.category
    if (before !== null && (typeof beforeCategory !== 'string' || !isAutoPublishCategory(beforeCategory))) {
      problems.push('다른 분류였던 글을 바꾸는 변경은 대표가 병합합니다')
    }
    for (const [name, pattern] of BLOCKED_PATTERNS) {
      if (pattern.test(after)) problems.push(`본문에 ${name}이(가) 있습니다`)
    }
    return problems.map((problem) => `${file}: ${problem}`)
  })
}

const git = (...args: string[]) => execFileSync('git', args, { encoding: 'utf-8' })

function readChanges(base: string): Change[] {
  const mergeBase = git('merge-base', base, 'HEAD').trim()
  const fields = git('diff', '--name-status', '--no-renames', '-z', mergeBase, 'HEAD').split('\0').filter(Boolean)
  const changes: Change[] = []
  for (let index = 0; index < fields.length; index += 2) {
    const [status, file] = [fields[index], fields[index + 1]]
    changes.push({
      status,
      file,
      before: status === 'A' ? null : git('show', `${mergeBase}:${file}`),
      after: status === 'D' ? null : git('show', `HEAD:${file}`),
    })
  }
  return changes
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const problems = autoPublishProblems(readChanges(process.argv[2] ?? 'origin/main'))
  if (problems.length) {
    console.error(`대표 병합 필요\n${problems.map((problem) => `- ${problem}`).join('\n')}`)
    process.exit(1)
  }
  console.log('자동 공개 가능')
}
