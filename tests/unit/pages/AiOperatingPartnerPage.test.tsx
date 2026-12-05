import { render, screen, within } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import type { ReactNode } from 'react';
import AiOperatingPartnerPage from '@/pages/services-platform/AiOperatingPartnerPage';
import { aiOperatingPartnerCopy as copy } from '@/data/services/ai-operating-partner';

vi.mock('@/components/layouts/PageLayout', () => ({
  default: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

vi.mock('@/components/shared/SEO', () => ({
  SEO: () => null,
}));

const renderPage = () =>
  render(
    <MemoryRouter>
      <AiOperatingPartnerPage />
    </MemoryRouter>
  );

describe('AiOperatingPartnerPage', () => {
  it('첫 화면에 제목과 한 줄 소개를 보여 준다', () => {
    renderPage();

    expect(screen.getByRole('heading', { level: 1, name: copy.title })).toBeInTheDocument();
    expect(screen.getByText(copy.tagline)).toBeInTheDocument();
  });

  it('구역 제목을 문구 문서의 순서대로 보여 준다', () => {
    renderPage();

    const headings = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);
    expect(headings).toEqual([
      '이런 회사에 맞습니다',
      '하는 일',
      '가격',
      '진행 순서',
      '자료 취급과 승인 원칙',
      '자주 묻는 질문',
      '어떤 업무부터 시작할지 함께 정해 보시죠',
    ]);
  });

  it('가격표에 상품 4종의 금액을 상품표와 같게 보여 준다', () => {
    renderPage();

    const table = screen.getByRole('table', { name: '가격' });
    const rows = Array.from(table.querySelectorAll('tbody tr')).map((tr) => [
      tr.querySelector('th')?.textContent,
      tr.querySelectorAll('td')[0]?.textContent,
    ]);
    expect(rows).toEqual([
      ['사전 상담', '20만 원'],
      ['AI 업무 진단', '150만 원'],
      ['시범 구축', '600만 원'],
      ['월 운영', '월 100만 원'],
    ]);
  });

  it('문의 버튼 두 개가 문의 양식으로 연결되고 가격 버튼은 가격 구역으로 이동한다', () => {
    renderPage();

    const inquiryLinks = screen.getAllByRole('link', { name: /문의하기/ });
    expect(inquiryLinks).toHaveLength(2);
    inquiryLinks.forEach((link) => {
      expect(link).toHaveAttribute('href', '/connect/inquiry');
    });
    expect(screen.getByRole('link', { name: '가격 보기' })).toHaveAttribute('href', '#aop-pricing');
    expect(document.getElementById('aop-pricing')).not.toBeNull();
  });

  it('진행 순서 5단계와 질문 7개를 보여 준다', () => {
    renderPage();

    const process = screen.getByRole('region', { name: '진행 순서' });
    expect(within(process).getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(
      copy.process.steps.map((step) => step.title)
    );
    copy.faq.items.forEach((item) => {
      expect(screen.getByRole('button', { name: item.question })).toBeInTheDocument();
    });
  });

  it('화면 문구에 긴 줄표가 없다', () => {
    const { container } = renderPage();

    expect(container.textContent).not.toMatch(/[—―]/);
  });
});
