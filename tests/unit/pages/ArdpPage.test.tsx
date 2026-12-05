import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import type { ReactNode } from 'react';
import ArdpPage from '@/pages/services-platform/ArdpPage';
import { ardpCopy as copy } from '@/data/products/ardp';

vi.mock('@/components/layouts/PageLayout', () => ({
  default: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

vi.mock('@/components/shared/SEO', () => ({
  SEO: () => null,
}));

const renderPage = () =>
  render(
    <MemoryRouter>
      <ArdpPage />
    </MemoryRouter>
  );

describe('ArdpPage', () => {
  it('히어로에 헤드카피, 보조 문구, Closed Beta 배지, 제공 표기를 보여 준다', () => {
    renderPage();

    expect(
      screen.getByRole('heading', { level: 1, name: 'AI가 믿고 쓸 수 있는 데이터를 만듭니다' })
    ).toBeInTheDocument();
    expect(screen.getByText(copy.hero.body)).toBeInTheDocument();
    expect(screen.getByText('Closed Beta')).toBeInTheDocument();
    expect(screen.getAllByText('제공: 생각과 행동').length).toBeGreaterThan(0);
  });

  it('게시 자료의 구역 제목을 권장 순서대로 보여 준다', () => {
    renderPage();

    const headings = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);
    expect(headings).toEqual([
      'AI를 도입해도 데이터가 준비되어 있지 않으면 답을 믿기 어렵습니다',
      'ARDP가 제공하는 네 가지',
      '데이터가 AI에 닿기까지의 전 과정',
      '도입 효과와 대상 고객',
      '도입 방식',
      '자주 묻는 질문',
      'ARDP Beta에 참여해 보시겠습니까?',
    ]);
  });

  it('모듈 여덟 개마다 Beta 상태를 보여 주고 제공 예정 기능을 구분한다', () => {
    renderPage();

    const modules = screen.getAllByTestId('ardp-module');
    expect(modules).toHaveLength(8);
    copy.features.modules.forEach((module, index) => {
      expect(modules[index]).toHaveTextContent(module.name);
      expect(modules[index]).toHaveTextContent(module.status);
      if (module.planned) {
        expect(modules[index]).toHaveTextContent(`제공 예정: ${module.planned}`);
      }
    });
    expect(screen.getByText(copy.features.note)).toBeInTheDocument();
  });

  it('질문 아홉 개와 기대 효과가 측정값이 아니라는 안내를 보여 준다', () => {
    renderPage();

    expect(copy.faq.items).toHaveLength(9);
    copy.faq.items.forEach((item) => {
      expect(screen.getByText(item.question)).toBeInTheDocument();
    });
    expect(screen.getByText(copy.effects.effectsNote)).toBeInTheDocument();
  });

  it('Beta 참여 문의 버튼 두 개가 문의 화면으로, 기능 살펴보기 버튼이 기능 구역으로 연결된다', () => {
    renderPage();

    const links = screen.getAllByRole('link', { name: /Beta 참여 문의/ });
    expect(links).toHaveLength(2);
    links.forEach((link) => {
      expect(link).toHaveAttribute('href', '/connect/inquiry');
    });
    expect(screen.getByRole('link', { name: '기능 살펴보기' })).toHaveAttribute('href', '#ardp-features');
  });

  it('이메일 주소, 가격, 긴 줄표를 싣지 않는다', () => {
    const { container } = renderPage();

    expect(container.textContent).not.toMatch(/[\w.+-]+@[\w-]+\.[\w.]+/);
    expect(container.innerHTML).not.toMatch(/mailto:/);
    expect(container.textContent).not.toMatch(/₩|원\/월|만원/);
    expect(container.textContent).not.toMatch(/[—―]/);
  });
});
