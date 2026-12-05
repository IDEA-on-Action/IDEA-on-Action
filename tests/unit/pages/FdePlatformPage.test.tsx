import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import type { ReactNode } from 'react';
import FdePlatformPage from '@/pages/services-platform/FdePlatformPage';
import { fdePlatformCopy as copy } from '@/data/products/fde-platform';
import { readFeatures } from '@/config/features';

const featureState = vi.hoisted(() => ({ fdePlatform: true, productInquiry: false }));

vi.mock('@/config/features', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/config/features')>()),
  features: featureState,
}));

vi.mock('@/components/layouts/PageLayout', () => ({
  default: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

vi.mock('@/components/shared/SEO', () => ({
  SEO: () => null,
}));

const renderPage = () =>
  render(
    <MemoryRouter>
      <FdePlatformPage />
    </MemoryRouter>
  );

describe('FdePlatformPage', () => {
  beforeEach(() => {
    featureState.productInquiry = false;
  });

  it('첫 화면에 제품명, 제목, 설명, 현재 단계를 보여 준다', () => {
    renderPage();

    expect(screen.getByRole('heading', { level: 1, name: 'FDE Platform' })).toBeInTheDocument();
    expect(screen.getByText(copy.hero.title)).toBeInTheDocument();
    expect(screen.getByText(copy.hero.body)).toBeInTheDocument();
    expect(screen.getByText('출시 판 준비 중')).toBeInTheDocument();
  });

  it('게시 자료의 구역 제목을 순서대로 보여 준다', () => {
    renderPage();

    const headings = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);
    expect(headings).toEqual([
      'AI 를 업무에 쓰려고 할 때 자주 막히는 지점',
      '현업이 쓰는 말로 업무를 정의합니다',
      '과제 발굴부터 현업 결정까지 다섯 영역으로 이어집니다',
      '데이터를 바꾸는 일은 권한 있는 사람이 승인합니다',
      '데이터와 기록은 고객 환경 안에 남습니다',
      '누가 사용합니까',
      '자주 묻는 질문',
      '도입과 시연을 문의해 주십시오',
    ]);
  });

  it('문제 네 가지, 다섯 영역 표, 사용자 표, 질문 다섯 개를 보여 준다', () => {
    renderPage();

    copy.problems.items.forEach((item) => {
      expect(screen.getByText(item.title)).toBeInTheDocument();
    });
    copy.areas.rows.forEach(([area]) => {
      expect(screen.getByRole('rowheader', { name: area })).toBeInTheDocument();
    });
    copy.users.rows.forEach(([user]) => {
      expect(screen.getByRole('rowheader', { name: user })).toBeInTheDocument();
    });
    expect(copy.faq.items).toHaveLength(5);
    copy.faq.items.forEach((item) => {
      expect(screen.getByText(item.question)).toBeInTheDocument();
    });
  });

  it('그림 12장을 대체 글과 함께 보여 주고 가상 데이터임을 알린다', () => {
    renderPage();

    const images = screen.getAllByRole('img');
    expect(images).toHaveLength(12);
    images.forEach((image) => {
      expect(image.getAttribute('src')).toMatch(/^\/images\/fde-platform\//);
      expect(image.getAttribute('alt')).toBeTruthy();
    });
    expect(screen.getByText(copy.sampleDataNote)).toBeInTheDocument();
  });

  it('소개서 내려받기 버튼 두 개가 PDF 파일로 연결된다', () => {
    renderPage();

    const links = screen.getAllByRole('link', { name: /소개서 내려받기/ });
    expect(links).toHaveLength(2);
    links.forEach((link) => {
      expect(link).toHaveAttribute('href', '/files/fde-platform-brochure-v0.1.pdf');
    });
  });

  it('가격과 문의처 자리 표시를 싣지 않는다', () => {
    const { container } = renderPage();

    expect(container.textContent).not.toMatch(/₩|원\/월|만원/);
    expect(container.textContent).not.toMatch(/\[[^\]]*(주소|전화번호)\]/);
  });

  it('문의 양식 공개 설정이 꺼져 있으면 도입 문의 버튼을 보여 주지 않는다', () => {
    renderPage();

    expect(screen.queryByRole('link', { name: /도입 문의/ })).not.toBeInTheDocument();
  });

  it('문의 양식 공개 설정이 켜져 있으면 도입 문의 버튼 두 개가 문의 양식으로 연결된다', () => {
    featureState.productInquiry = true;
    renderPage();

    const links = screen.getAllByRole('link', { name: /도입 문의/ });
    expect(links).toHaveLength(2);
    links.forEach((link) => {
      expect(link).toHaveAttribute('href', '/connect/inquiry?product=fde-platform');
    });
  });

  it('화면 문구에 긴 줄표가 없다', () => {
    const { container } = renderPage();

    expect(container.textContent).not.toMatch(/[—―]/);
  });
});

describe('readFeatures', () => {
  it("값이 정확히 'true' 일 때만 켜진다", () => {
    expect(readFeatures({})).toEqual({ fdePlatform: false, productInquiry: false });
    expect(readFeatures({ VITE_FEATURE_KFDE_STUDIO: 'false', VITE_FEATURE_PRODUCT_INQUIRY: '1' })).toEqual({
      fdePlatform: false,
      productInquiry: false,
    });
    expect(readFeatures({ VITE_FEATURE_KFDE_STUDIO: 'true', VITE_FEATURE_PRODUCT_INQUIRY: 'true' })).toEqual({
      fdePlatform: true,
      productInquiry: true,
    });
  });
});
