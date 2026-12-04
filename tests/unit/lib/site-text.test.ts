import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import enSite from '@/locales/en/site.json';

const SRC = path.resolve(__dirname, '../../../src');

/** useSiteText 를 쓰는 파일에서 tx("...") 의 한국어 원문을 모은다 */
function collectKeys(): Map<string, string> {
  const keys = new Map<string, string>();
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.tsx?$/.test(entry.name)) {
        const source = fs.readFileSync(full, 'utf-8');
        if (!/useSiteText|SiteTextFn/.test(source)) continue;
        const literal = /\btx\(\s*(?:"((?:[^"\\]|\\.)*)"|'((?:[^'\\]|\\.)*)')/g;
        for (const match of source.matchAll(literal)) {
          const raw = match[1] !== undefined ? `"${match[1]}"` : `"${match[2].replace(/\\'/g, "'").replace(/"/g, '\\"')}"`;
          keys.set(JSON.parse(raw), path.relative(SRC, full));
        }
      }
    }
  };
  walk(SRC);
  return keys;
}

describe('화면 문구 영어 번역', () => {
  const translations = enSite as Record<string, string>;
  const keys = collectKeys();

  it('tx() 로 감싼 원문을 실제로 찾았다', () => {
    expect(keys.size).toBeGreaterThan(100);
  });

  it('tx() 로 감싼 원문마다 영어 번역이 있다', () => {
    const missing = [...keys].filter(([key]) => !translations[key]).map(([key, file]) => `${file}: ${key}`);
    expect(missing).toEqual([]);
  });

  it('번역이 원문의 변수와 강조 표시를 그대로 갖고 있다', () => {
    const markers = (text: string) => (text.match(/\{\w+\}|<\/?1>/g) ?? []).sort();
    for (const [key, value] of Object.entries(translations)) {
      expect(markers(value), key).toEqual(markers(key));
    }
  });

  it('번역에 한글이 남아 있지 않다(회사 한글 이름 병기는 예외)', () => {
    for (const [key, value] of Object.entries(translations)) {
      expect(value.replace('(생각과행동)', ''), key).not.toMatch(/[가-힣]/);
    }
  });
});
