/**
 * MediaFilter 컴포넌트 테스트
 *
 * 파일 종류 선택 목록에 값이 빈 문자열인 항목이 있으면 Radix Select 가 오류를 던져
 * 미디어 화면 전체가 오류 화면으로 바뀐다. 화면이 그려지는지 확인한다.
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MediaFilter } from '@/components/admin/media/MediaFilter';

describe('MediaFilter', () => {
  it('필터가 비어 있어도 오류 없이 그려진다', () => {
    expect(() =>
      render(<MediaFilter filters={{}} onFiltersChange={vi.fn()} />)
    ).not.toThrow();

    expect(screen.getByLabelText('Filter by file type')).toBeInTheDocument();
  });

  it('파일 종류가 선택된 상태로도 그려진다', () => {
    expect(() =>
      render(<MediaFilter filters={{ mime_type: 'image/png' }} onFiltersChange={vi.fn()} />)
    ).not.toThrow();
  });
});
