import { describe, expect, it } from 'vitest';
import { allowedRoutes, checkEngagement, isRestricted, restrictionEnd } from '@/lib/outsourcing/engagements';

const base = {
  source: 'wishket',
  scout_gid: '159311',
  title_internal: '문서 검색 A',
  posted_on: '2026-10-01',
  delivery_status: 'in_progress',
  consent_status: 'none',
  ops_offer_status: 'none',
};
const reason = (over: Record<string, unknown>) => {
  const r = checkEngagement({ ...base, ...over });
  return r.ok ? 'ok' : r.reason;
};

describe('수주 건 저장 규칙', () => {
  it('위시켓 직거래 제한 종료일은 공고 등록일에 1년을 더한 날이고 크몽과 직접 문의는 계산하지 않는다', () => {
    expect(restrictionEnd('wishket', '2026-10-01')).toBe('2027-10-01');
    expect(restrictionEnd('wishket', '2024-02-29')).toBe('2025-03-01');
    expect(restrictionEnd('wishket', null)).toBeNull();
    expect(restrictionEnd('kmong', '2026-10-01')).toBeNull();
    expect(restrictionEnd('direct', '2026-10-01')).toBeNull();
  });

  it('제한 기간 판단: 위시켓은 종료일 전과 등록일 미상, 크몽은 항상', () => {
    expect(isRestricted('wishket', '2026-10-01', '2027-09-30')).toBe(true);
    expect(isRestricted('wishket', '2026-10-01', '2027-10-01')).toBe(false);
    expect(isRestricted('wishket', null, '2030-01-01')).toBe(true);
    expect(isRestricted('kmong', null, '2030-01-01')).toBe(true);
    expect(isRestricted('direct', null, '2026-12-01')).toBe(false);
    expect(allowedRoutes('kmong', null, null)).toEqual(['in_platform']);
    expect(allowedRoutes('wishket', '2026-10-01', '2026-12-01')).toEqual(['in_platform', 'platform_consent']);
    expect(allowedRoutes('wishket', '2026-10-01', '2028-01-01')).toContain('direct');
  });

  it('기본 입력은 통과하고 빈 문자열은 비운 값으로 저장한다', () => {
    const r = checkEngagement({ ...base, note: '  ', contract_from: '' });
    expect(r.ok && r.value.note).toBeNull();
    expect(r.ok && r.value.contract_from).toBeNull();
  });

  it('형식 오류를 거절한다', () => {
    expect(reason({ source: 'wanted' })).toBe('bad_source');
    expect(reason({ title_internal: ' ' })).toBe('bad_title');
    expect(reason({ posted_on: '2026-02-30' })).toBe('bad_date');
    expect(reason({ contract_from: '2026-12-10', contract_to: '2026-12-01' })).toBe('contract_range');
    expect(reason({ delivery_status: 'done' })).toBe('bad_status');
    expect(reason({ scout_gid: 'a b' })).toBe('bad_gid');
  });

  it('서면 동의는 받은 날짜와 문서번호가 있어야 하고, 그 건만 사례 주소를 연결한다', () => {
    expect(reason({ consent_status: 'written', consent_on: '2026-12-01' })).toBe('consent_incomplete');
    expect(reason({ consent_status: 'requested', case_slug: 'some-case' })).toBe('case_needs_consent');
    const w = { consent_status: 'written', consent_on: '2026-12-01', consent_doc_no: 'IOA-RCV-501' };
    expect(reason({ ...w, case_slug: 'Some Case' })).toBe('bad_case_slug');
    expect(reason({ ...w, case_slug: 'some-case' })).toBe('ok');
  });

  it('위시켓 건의 제한 기간 안 운영 제안은 플랫폼 경로를 골라야 한다', () => {
    const o = { ops_offer_status: 'offered', ops_offer_on: '2026-12-01' };
    expect(reason({ ops_offer_status: 'offered' })).toBe('ops_date_required');
    expect(reason(o)).toBe('ops_route_required');
    expect(reason({ ...o, ops_offer_route: 'direct' })).toBe('ops_route_required');
    expect(reason({ ...o, ops_offer_route: 'in_platform' })).toBe('ok');
    expect(reason({ ...o, ops_offer_route: 'platform_consent' })).toBe('ok');
    expect(reason({ ...o, ops_offer_on: '2027-10-01', ops_offer_route: 'direct' })).toBe('ok');
    expect(reason({ ...o, posted_on: null, ops_offer_on: '2030-01-01', ops_offer_route: 'direct' })).toBe('ops_route_required');
  });

  it('크몽 건의 운영 제안은 플랫폼 안에서 진행만 받는다', () => {
    const o = { source: 'kmong', ops_offer_status: 'offered', ops_offer_on: '2030-01-01' };
    expect(reason({ ...o, ops_offer_route: 'platform_consent' })).toBe('kmong_route');
    expect(reason({ ...o, ops_offer_route: 'in_platform' })).toBe('ok');
  });

  it('직접 문의 건의 운영 제안 경로는 직접 계약으로 저장하고, 미제안이면 날짜와 경로를 비운다', () => {
    const d = checkEngagement({ ...base, source: 'direct', scout_gid: null, ops_offer_status: 'accepted', ops_offer_on: '2026-12-01' });
    expect(d.ok && d.value.ops_offer_route).toBe('direct');
    const n = checkEngagement({ ...base, ops_offer_on: '2026-12-01', ops_offer_route: 'in_platform' });
    expect(n.ok && n.value.ops_offer_on).toBeNull();
    expect(n.ok && n.value.ops_offer_route).toBeNull();
  });
});
