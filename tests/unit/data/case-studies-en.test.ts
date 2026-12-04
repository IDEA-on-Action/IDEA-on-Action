import { describe, it, expect } from 'vitest';
import { caseStudies } from '@/data/case-studies';
import { caseStudiesEn, localizeCaseStudy } from '@/data/case-studies.en';

const numbersOf = (texts: string[]) => new Set(texts.join('\n').match(/\d+/g) ?? []);

describe('수행 사례 영어 번역', () => {
  it('모든 사례에 번역이 있고 남는 번역이 없다', () => {
    expect(Object.keys(caseStudiesEn).sort()).toEqual(caseStudies.map((c) => c.slug).sort());
  });

  it('한 일과 결과의 항목 수가 원문과 같다', () => {
    for (const c of caseStudies) {
      expect(caseStudiesEn[c.slug].highlights, c.slug).toHaveLength(c.highlights.length);
    }
  });

  it('수행 시기는 원문에 있을 때만 있다', () => {
    for (const c of caseStudies) {
      expect(Boolean(caseStudiesEn[c.slug].period), c.slug).toBe(Boolean(c.period));
    }
  });

  it('번역에 한글이 남아 있지 않다', () => {
    for (const [slug, t] of Object.entries(caseStudiesEn)) {
      const body = [t.title, t.stageNote, t.role, t.period ?? '', t.summary, t.challenge, ...t.highlights];
      expect(body.join('\n'), slug).not.toMatch(/[가-힣]/);
    }
  });

  it('번역 본문의 숫자는 모두 원문 본문에 있는 숫자다', () => {
    for (const c of caseStudies) {
      const t = caseStudiesEn[c.slug];
      const source = numbersOf([c.title, c.stageNote, c.summary, c.challenge, ...c.highlights]);
      const translated = numbersOf([t.title, t.stageNote, t.summary, t.challenge, ...t.highlights]);
      for (const n of translated) {
        expect(source.has(n), `${c.slug}: ${n}`).toBe(true);
      }
    }
  });

  it('영어 화면에서만 번역으로 바꾸고 번역하지 않는 값은 그대로 둔다', () => {
    const source = caseStudies[0];
    expect(localizeCaseStudy(source, 'ko')).toBe(source);
    const en = localizeCaseStudy(source, 'en');
    expect(en.title).toBe(caseStudiesEn[source.slug].title);
    expect(en.slug).toBe(source.slug);
    expect(en.stage).toBe(source.stage);
    expect(en.tech).toBe(source.tech);
  });
});
