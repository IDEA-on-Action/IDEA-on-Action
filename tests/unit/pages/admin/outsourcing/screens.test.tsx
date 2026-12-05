// 외주 지원 읽기 화면: 중계 API 응답을 흉내 내어 화면이 그리는 내용과 저장하지 않는 내용을 확인한다.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import OutsourcingLayout from '@/pages/admin/outsourcing/OutsourcingLayout';
import ActionLane from '@/pages/admin/outsourcing/ActionLane';
import ItemDetail from '@/pages/admin/outsourcing/ItemDetail';
import { safeExternalUrl } from '@/lib/outsourcing/url';

const SECRET_DRAFT = '안녕하세요. 제안서 본문 비밀 문장입니다.';
const card = {
  gid: '159311',
  channel: 'wishket',
  title: '사내 문서 검색 시스템 구축',
  url: 'https://www.wishket.com/project/159311/',
  grade: 'A',
  total: 82,
  amount: 12000000,
  stage: 'draft',
  badge: null,
  lanes: ['L3'],
  deadline: null,
  result: null,
  applied_at: null,
  seen_at: '2026-12-01 01:00:00',
  writable: true,
};
const row = {
  approved_at: null,
  confirmed_at: null,
  prepared_at: null,
  submit_attempted_at: null,
  applied: 0,
  route: null,
  remote_status: null,
  remote_instance_id: null,
};
const ok = (data: unknown) => ({ api_version: 1, outcome: 'ok', data });
const laneCounts = { L1: 0, L2: 0, L3: 1, L4: 0, L5: 0, L6: 0, L7: 0, L8: 0 };

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
}

let calls: { url: string; method: string }[] = [];
function mockApi(routes: (path: string) => Response) {
  calls = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      calls.push({ url, method: init?.method ?? 'GET' });
      return routes(url);
    }),
  );
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/admin/outsourcing" element={<OutsourcingLayout />}>
          <Route index element={<ActionLane />} />
          <Route path="items/:gid" element={<ItemDetail />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

const defaultRoutes = (url: string): Response => {
  if (url.endsWith('/health')) return json({ api_version: 1, methods: ['listItems', 'getItem', 'audit'] });
  if (url.endsWith('/usage')) return json(ok(undefined));
  if (url.includes('/items?')) return json(ok({ items: [card], nextCursor: null, laneCounts, stageCounts: {}, now: '2026-12-05T00:00:00Z' }));
  if (url.endsWith('/audit')) return json(ok([]));
  if (url.includes('/items/159311'))
    return json(
      ok({ ...card, draft: SECRET_DRAFT, draft_issues: null, draft_sha: 'x', draft_edited_by: null, draft_edited_at: null, questions: null, answers: null, answers_draft: null, lock: null, row, stages: [] }),
    );
  return json({ ok: false, error: 'not_found' }, 404);
};

describe('외주 지원 읽기 화면', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.unstubAllGlobals());

  it('조치 필요 화면이 건 카드를 그리고 중계 경로만 부른다', async () => {
    mockApi(defaultRoutes);
    renderAt('/admin/outsourcing');
    expect(await screen.findByText('사내 문서 검색 시스템 구축')).toBeInTheDocument();
    expect(screen.getByText('12,000,000원')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /사내 문서 검색 시스템 구축/ })).toHaveAttribute('href', '/admin/outsourcing/items/159311');
    expect(calls.every((c) => c.url.startsWith('/admin/outsourcing/api/'))).toBe(true);
    // 읽기 단계에서 보내는 POST 는 접속 기록 하나뿐이다
    expect(calls.filter((c) => c.method !== 'GET').map((c) => c.url)).toEqual(['/admin/outsourcing/api/usage']);
  });

  it('건 상세가 제안서 본문을 보여 주되 브라우저 저장소에는 남기지 않는다', async () => {
    mockApi(defaultRoutes);
    renderAt('/admin/outsourcing/items/159311');
    expect(await screen.findByText(SECRET_DRAFT)).toBeInTheDocument();
    await waitFor(() => expect(localStorage.length).toBeGreaterThan(0));
    const stored = Object.keys(localStorage).map((k) => `${k}=${localStorage.getItem(k)}`).join('\n');
    expect(stored).not.toContain('제안서');
    expect(stored).not.toContain('12000000');
    expect(sessionStorage.length).toBe(0);
  });

  it('연결 설정이 없으면(503) 설정 안내를 보여 주고 건을 그리지 않는다', async () => {
    mockApi(() => json({ ok: false, error: 'scout_binding_missing' }, 503));
    renderAt('/admin/outsourcing');
    expect(await screen.findByText('연결 설정 필요')).toBeInTheDocument();
    expect(screen.getByText(/scout_binding_missing/)).toBeInTheDocument();
    expect(screen.queryByText('사내 문서 검색 시스템 구축')).not.toBeInTheDocument();
  });

  it('계약 버전이 다른 응답은 워커 응답 없음으로 처리한다', async () => {
    mockApi((url) => (url.includes('/items?') ? json({ api_version: 2, outcome: 'ok', data: { items: [card] } }) : defaultRoutes(url)));
    renderAt('/admin/outsourcing');
    expect(await screen.findByText('워커 응답 없음')).toBeInTheDocument();
  });

  it('원문 링크는 http(s) 주소만 허용한다', () => {
    expect(safeExternalUrl('https://www.wishket.com/project/1/')).toBe('https://www.wishket.com/project/1/');
    expect(safeExternalUrl('javascript:alert(1)')).toBeNull();
    expect(safeExternalUrl('')).toBeNull();
  });
});
