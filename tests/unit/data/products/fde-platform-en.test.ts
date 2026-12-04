import { describe, it, expect } from 'vitest';
import { fdePlatformCopy } from '@/data/products/fde-platform';
import { fdePlatformCopyEn, getFdePlatformCopy } from '@/data/products/fde-platform.en';

/** 값은 지우고 구조(키 이름, 배열 길이)만 남긴다 */
const shapeOf = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(shapeOf);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, item]) => [key, shapeOf(item)]),
    );
  }
  return typeof value;
};

const stringsOf = (value: unknown): string[] => {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(stringsOf);
  if (value && typeof value === 'object') return Object.values(value).flatMap(stringsOf);
  return [];
};

describe('FDE Platform 영어 문구', () => {
  it('원문과 구조와 항목 수가 같다', () => {
    expect(shapeOf(fdePlatformCopyEn)).toEqual(shapeOf(fdePlatformCopy));
  });

  it('한글과 긴 줄표가 남아 있지 않다', () => {
    for (const text of stringsOf(fdePlatformCopyEn)) {
      expect(text).not.toMatch(/[가-힣—―]/);
    }
  });

  it('언어에 맞는 문구를 돌려준다', () => {
    expect(getFdePlatformCopy('ko')).toBe(fdePlatformCopy);
    expect(getFdePlatformCopy('en')).toBe(fdePlatformCopyEn);
  });
});
