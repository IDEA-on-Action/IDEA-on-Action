// 수주 건 대장 화면: 목록 표시, 등록 요청 본문, 저장 전 규칙 안내를 확인한다.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import OutsourcingLayout from '@/pages/admin/outsourcing/OutsourcingLayout';
import Engagements from '@/pages/admin/outsourcing/Engagements';

const ok = (data: unknown) => ({ api_version: 1, outcome: 'ok', data });
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

const row = {
  id: 'e1',
  source: 'wishket',
  scout_gid: '159311',
  title_internal: '문서 검색 A',
  posted_on: '2026-10-01',
  contract_from: '2026-11-01',
  contract_to: '2027-01-31',
  delivery_status: 'delivered',
  consent_status: 'requested',
  consent_on: null,
  consent_doc_no: null,
  ops_offer_status: 'offered',
  ops_offer_on: '2026-12-01',
  ops_offer_route: 'in_platform',
  case_slug: null,
  note: null,
  created_at: '2026-12-01T00:00:00.000Z',
  updated_at: '2026-12-02T00:00:00.000Z',
};

let calls: { url: string; method: string; body?: Record<string, unknown> }[] = [];
function mockApi(list: Response, write: Response = json(ok({ item: row }))) {
  calls = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const method = init?.method ?? 'GET';
      calls.push({ url, method, body: typeof init?.body === 'string' ? JSON.parse(init.body) : undefined });
      if (url.endsWith('/health')) return json({ api_version: 1, methods: [] });
      if (url.endsWith('/usage')) return json(ok(undefined));
      if (url.includes('/engagements')) return method === 'GET' ? list.clone() : write.clone();
      return json({ error: 'not_found' }, 404);
    }),
  );
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/admin/outsourcing" element={<OutsourcingLayout />}>
          <Route path="engagements" element={<Engagements />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}
const writes = () => calls.filter((c) => c.url.includes('/engagements') && c.method !== 'GET');

describe('수주 건 대장 화면', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('등록된 건의 계약 구간, 동의 상태, 운영 제안 경로, 직거래 제한 종료일을 보여 준다', async () => {
    mockApi(json(ok({ items: [row] })));
    renderAt('/admin/outsourcing/engagements');
    expect(await screen.findByText('문서 검색 A')).toBeInTheDocument();
    expect(screen.getByText('2026-11-01 ~ 2027-01-31')).toBeInTheDocument();
    expect(screen.getByText('요청함')).toBeInTheDocument();
    expect(screen.getByText('플랫폼 안에서 진행')).toBeInTheDocument();
    expect(screen.getByText('2027-10-01')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '지원 건 159311 보기' })).toHaveAttribute('href', '/admin/outsourcing/items/159311');
  });

  it('건 상세에서 넘어오면 경로와 건 번호를 채우고, 등록 요청에 번호와 시각을 넣지 않는다', async () => {
    mockApi(json(ok({ items: [] })));
    renderAt('/admin/outsourcing/engagements?gid=159311&source=wishket');
    const user = userEvent.setup();
    expect(await screen.findByLabelText('지원 건 번호')).toHaveValue('159311');
    await user.type(screen.getByLabelText('사내용 건 이름'), '문서 검색 A');
    await user.click(screen.getByRole('button', { name: '등록' }));
    await waitFor(() => expect(writes()).toHaveLength(1));
    const sent = writes()[0]!;
    expect(sent.method).toBe('POST');
    expect(sent.url).toBe('/admin/outsourcing/api/engagements');
    expect(sent.body).toMatchObject({ source: 'wishket', scout_gid: '159311', title_internal: '문서 검색 A', consent_status: 'none', case_slug: null });
    expect(sent.body).not.toHaveProperty('id');
    expect(sent.body).not.toHaveProperty('created_at');
    expect(await screen.findByText('저장했습니다.')).toBeInTheDocument();
  });

  it('건 이름이 비어 있으면 요청을 보내지 않고 안내한다', async () => {
    mockApi(json(ok({ items: [] })));
    renderAt('/admin/outsourcing/engagements');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: '수주 건 등록' }));
    await user.click(screen.getByRole('button', { name: '등록' }));
    expect(await screen.findByText(/사내용 건 이름을 1자 이상/)).toBeInTheDocument();
    expect(writes()).toHaveLength(0);
  });

  it('수정은 읽은 시각을 함께 보내고, 그 사이 바뀌었으면 서버의 안내를 보여 준다', async () => {
    mockApi(json(ok({ items: [row] })), json({ api_version: 1, outcome: 'rejected', reason: 'stale', message: '그 사이 다른 곳에서 이 건이 수정되었습니다. 다시 읽은 뒤 고쳐 주세요.' }));
    renderAt('/admin/outsourcing/engagements');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: '문서 검색 A 수정' }));
    await user.click(screen.getByRole('button', { name: '수정 저장' }));
    await waitFor(() => expect(writes()).toHaveLength(1));
    expect(writes()[0]).toMatchObject({ method: 'PUT', url: '/admin/outsourcing/api/engagements/e1' });
    expect(writes()[0]!.body).toMatchObject({ baseUpdatedAt: '2026-12-02T00:00:00.000Z', ops_offer_route: 'in_platform' });
    expect(await screen.findByText(/그 사이 다른 곳에서/)).toBeInTheDocument();
  });

  it('D1 바인딩이 없으면 0건으로 보이지 않고 설정 안내를 보여 준다', async () => {
    mockApi(json({ error: 'engagements_db_missing' }, 503));
    renderAt('/admin/outsourcing/engagements');
    expect(await screen.findByText(/D1 바인딩을 확인해 주세요/)).toBeInTheDocument();
    expect(screen.queryByText('등록된 수주 건이 없습니다.')).not.toBeInTheDocument();
  });
});
