/**
 * 수주 건 대장 (/admin/outsourcing/engagements)
 * 수주한 뒤의 계약 구간, 납품 상태, 사례 공개 동의, 운영 제안, 수행 사례 연결을 적는다.
 * 자료는 홈페이지 D1 에 있다. 고객사 실명, 담당자 연락처, 계약 금액은 적지 않는다.
 */

import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { caseStudies } from '@/data/case-studies';
import {
  CONSENT_STATUSES,
  DELIVERY_STATUSES,
  DOC_NO_MAX,
  ENGAGEMENT_SOURCES,
  NOTE_MAX,
  OPS_OFFER_STATUSES,
  TITLE_MAX,
  allowedRoutes,
  checkEngagement,
  createEngagement,
  isRestricted,
  listEngagements,
  restrictionEnd,
  updateEngagement,
} from '@/lib/outsourcing/engagements';
import type { ConsentStatus, DeliveryStatus, Engagement, EngagementSource, OpsOfferRoute, OpsOfferStatus } from '@/lib/outsourcing/engagements';
import { failText } from '@/lib/outsourcing/logic';
import { useLoad } from '@/lib/outsourcing/useLoad';
import { StatusBanner } from './components';
import { itemPath, useOutsourcing } from './context';

const SOURCE_LABELS: Record<EngagementSource, string> = { wishket: '위시켓', kmong: '크몽', direct: '직접 문의', other: '그 밖의 경로' };
const DELIVERY_LABELS: Record<DeliveryStatus, string> = { in_progress: '진행', delivered: '납품', accepted: '검수 완료' };
const CONSENT_LABELS: Record<ConsentStatus, string> = { none: '없음', requested: '요청함', written: '서면으로 받음' };
const OPS_LABELS: Record<OpsOfferStatus, string> = { none: '미제안', offered: '제안함', accepted: '수락', declined: '거절' };
const ROUTE_LABELS: Record<OpsOfferRoute, string> = { in_platform: '플랫폼 안에서 진행', platform_consent: '플랫폼 사전 동의 받음', direct: '직접 계약' };
const NO_CASE = 'none';
const NO_ROUTE = 'unset';

/** 오늘 날짜(KST, YYYY-MM-DD) */
const todayKst = () => new Date(Date.now() + 9 * 3600_000).toISOString().slice(0, 10);

interface Form {
  source: EngagementSource;
  scout_gid: string;
  title_internal: string;
  posted_on: string;
  contract_from: string;
  contract_to: string;
  delivery_status: DeliveryStatus;
  consent_status: ConsentStatus;
  consent_on: string;
  consent_doc_no: string;
  ops_offer_status: OpsOfferStatus;
  ops_offer_on: string;
  ops_offer_route: OpsOfferRoute | '';
  case_slug: string;
  note: string;
}

const emptyForm = (source: EngagementSource = 'wishket', gid = ''): Form => ({
  source,
  scout_gid: gid,
  title_internal: '',
  posted_on: '',
  contract_from: '',
  contract_to: '',
  delivery_status: 'in_progress',
  consent_status: 'none',
  consent_on: '',
  consent_doc_no: '',
  ops_offer_status: 'none',
  ops_offer_on: '',
  ops_offer_route: '',
  case_slug: '',
  note: '',
});

const toForm = (e: Engagement): Form => ({
  source: e.source,
  scout_gid: e.scout_gid ?? '',
  title_internal: e.title_internal,
  posted_on: e.posted_on ?? '',
  contract_from: e.contract_from ?? '',
  contract_to: e.contract_to ?? '',
  delivery_status: e.delivery_status,
  consent_status: e.consent_status,
  consent_on: e.consent_on ?? '',
  consent_doc_no: e.consent_doc_no ?? '',
  ops_offer_status: e.ops_offer_status,
  ops_offer_on: e.ops_offer_on ?? '',
  ops_offer_route: e.ops_offer_route ?? '',
  case_slug: e.case_slug ?? '',
  note: e.note ?? '',
});

function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
    </div>
  );
}

function Pick<T extends string>({
  id,
  value,
  options,
  labels,
  onChange,
  disabled,
  placeholder,
}: {
  id: string;
  value: T | '';
  options: readonly T[];
  labels: Record<string, string>;
  onChange: (v: T) => void;
  disabled?: boolean;
  placeholder?: string;
}) {
  return (
    <Select value={value} onValueChange={(v) => onChange(v as T)} disabled={disabled}>
      <SelectTrigger id={id}>
        <SelectValue placeholder={placeholder ?? '선택'} />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o} value={o}>
            {labels[o] ?? o}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function EngagementForm({ target, initial, onClose, onSaved }: { target: Engagement | null; initial: Form; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState<Form>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((cur) => ({ ...cur, [k]: v }));

  const end = restrictionEnd(f.source, f.posted_on || null);
  const routes = allowedRoutes(f.source, f.posted_on || null, f.ops_offer_on || null);
  const opsOn = f.ops_offer_status !== 'none';
  const viaPlatform = f.source === 'wishket' || f.source === 'kmong';
  const written = f.consent_status === 'written';

  async function save() {
    setError(null);
    const checked = checkEngagement({ ...f, case_slug: written ? f.case_slug : '' });
    if (!checked.ok) {
      setError(checked.message);
      return;
    }
    setBusy(true);
    const s = target ? await updateEngagement(target.id, checked.value, target.updated_at) : await createEngagement(checked.value);
    setBusy(false);
    if (s.kind === 'ok') {
      onSaved();
    } else if (s.kind === 'outcome') {
      setError(s.result.message ?? '저장하지 못했습니다.');
    } else if (s.kind === 'auth' && s.status === 503) {
      setError('수주 건 대장의 저장소 연결 설정이 비어 있습니다. Cloudflare Pages 의 D1 바인딩을 확인해 주세요.');
    } else {
      setError(failText(s.kind, '저장', s.kind === 'error' ? s.message : undefined));
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">{target ? '수주 건 수정' : '수주 건 등록'}</CardTitle>
        <CardDescription>고객사 실명, 담당자 연락처, 계약 금액은 적지 않습니다. 건 이름에는 사내 코드명을 씁니다.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid gap-4 md:grid-cols-2">
          <Field id="eng-title" label="사내용 건 이름">
            <Input id="eng-title" value={f.title_internal} maxLength={TITLE_MAX} onChange={(e) => set('title_internal', e.target.value)} />
          </Field>
          <Field id="eng-source" label="들어온 경로">
            <Pick id="eng-source" value={f.source} options={ENGAGEMENT_SOURCES} labels={SOURCE_LABELS} onChange={(v) => setF((c) => ({ ...c, source: v, ops_offer_route: '' }))} />
          </Field>
          <Field id="eng-gid" label="지원 건 번호" hint="외주 지원 목록에 있는 건이면 그 번호를 적습니다. 없으면 비워 둡니다.">
            <Input id="eng-gid" value={f.scout_gid} maxLength={80} onChange={(e) => set('scout_gid', e.target.value)} />
          </Field>
          <Field
            id="eng-posted"
            label="공고 등록일"
            hint={
              f.source === 'wishket'
                ? end
                  ? `직거래 제한 종료일은 ${end}입니다.`
                  : '위시켓 건은 공고 등록일에 1년을 더한 날까지 직거래가 제한됩니다.'
                : f.source === 'kmong'
                  ? '크몽은 약관에 제한 기간이 적혀 있지 않아 종료일을 계산하지 않습니다.'
                  : undefined
            }
          >
            <Input id="eng-posted" type="date" value={f.posted_on} onChange={(e) => set('posted_on', e.target.value)} />
          </Field>
          <Field id="eng-from" label="계약 시작일">
            <Input id="eng-from" type="date" value={f.contract_from} onChange={(e) => set('contract_from', e.target.value)} />
          </Field>
          <Field id="eng-to" label="계약 종료일">
            <Input id="eng-to" type="date" value={f.contract_to} onChange={(e) => set('contract_to', e.target.value)} />
          </Field>
          <Field id="eng-delivery" label="납품 상태">
            <Pick id="eng-delivery" value={f.delivery_status} options={DELIVERY_STATUSES} labels={DELIVERY_LABELS} onChange={(v) => set('delivery_status', v)} />
          </Field>
        </div>

        <fieldset className="space-y-4">
          <legend className="text-sm font-semibold">사례 공개 동의</legend>
          <div className="grid gap-4 md:grid-cols-3">
            <Field id="eng-consent" label="동의 상태">
              <Pick id="eng-consent" value={f.consent_status} options={CONSENT_STATUSES} labels={CONSENT_LABELS} onChange={(v) => set('consent_status', v)} />
            </Field>
            <Field id="eng-consent-on" label="받은 날짜">
              <Input id="eng-consent-on" type="date" value={f.consent_on} disabled={f.consent_status === 'none'} onChange={(e) => set('consent_on', e.target.value)} />
            </Field>
            <Field id="eng-consent-doc" label="동의서 문서번호" hint="문서관리대장의 받은 문서 번호를 적습니다.">
              <Input id="eng-consent-doc" value={f.consent_doc_no} maxLength={DOC_NO_MAX} disabled={!written} onChange={(e) => set('consent_doc_no', e.target.value)} />
            </Field>
          </div>
          <Field id="eng-case" label="수행 사례 주소" hint={written ? '공개는 익명이 기본입니다.' : '동의를 서면으로 받은 건만 수행 사례를 연결할 수 있습니다.'}>
            <Select value={written ? f.case_slug || NO_CASE : NO_CASE} onValueChange={(v) => set('case_slug', v === NO_CASE ? '' : v)} disabled={!written}>
              <SelectTrigger id="eng-case">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_CASE}>연결하지 않음</SelectItem>
                {caseStudies.map((c) => (
                  <SelectItem key={c.slug} value={c.slug}>
                    {c.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </fieldset>

        <fieldset className="space-y-4">
          <legend className="text-sm font-semibold">납품 뒤 운영 제안</legend>
          <div className="grid gap-4 md:grid-cols-3">
            <Field id="eng-ops" label="제안 상태">
              <Pick id="eng-ops" value={f.ops_offer_status} options={OPS_OFFER_STATUSES} labels={OPS_LABELS} onChange={(v) => set('ops_offer_status', v)} />
            </Field>
            <Field id="eng-ops-on" label="제안한 날짜">
              <Input id="eng-ops-on" type="date" value={f.ops_offer_on} disabled={!opsOn} onChange={(e) => set('ops_offer_on', e.target.value)} />
            </Field>
            {viaPlatform && (
              <Field id="eng-ops-route" label="진행 경로">
                <Select
                  value={opsOn && f.ops_offer_route && routes.includes(f.ops_offer_route) ? f.ops_offer_route : NO_ROUTE}
                  onValueChange={(v) => set('ops_offer_route', v === NO_ROUTE ? '' : (v as OpsOfferRoute))}
                  disabled={!opsOn}
                >
                  <SelectTrigger id="eng-ops-route">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={NO_ROUTE}>선택</SelectItem>
                    {routes.map((r) => (
                      <SelectItem key={r} value={r}>
                        {ROUTE_LABELS[r]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            )}
          </div>
          {viaPlatform && opsOn && isRestricted(f.source, f.posted_on || null, f.ops_offer_on || null) && (
            <p className="text-sm text-muted-foreground">
              {f.source === 'kmong'
                ? '크몽 건의 운영 제안은 크몽 안에서 진행합니다.'
                : '직거래 제한 기간의 운영 제안은 위시켓 안에서 진행하거나 위시켓의 사전 동의를 받아야 합니다.'}
            </p>
          )}
        </fieldset>

        <Field id="eng-note" label="메모">
          <Textarea id="eng-note" value={f.note} maxLength={NOTE_MAX} rows={3} onChange={(e) => set('note', e.target.value)} />
        </Field>

        {error && (
          <Alert variant="destructive" role="alert">
            <AlertTitle>저장하지 못했습니다</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose} disabled={busy}>
            닫기
          </Button>
          <Button onClick={save} disabled={busy}>
            {busy ? '저장 중입니다' : target ? '수정 저장' : '등록'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

function period(from: string | null, to: string | null): string {
  if (!from && !to) return '-';
  return `${from ?? '미정'} ~ ${to ?? '미정'}`;
}

export default function Engagements() {
  const { reloadKey } = useOutsourcing();
  const [params, setParams] = useSearchParams();
  const [localKey, setLocalKey] = useState(0);
  const { state, loading } = useLoad(() => listEngagements(), [reloadKey, localKey]);
  const items = state?.kind === 'ok' ? (state.result.data?.items ?? []) : [];

  // 건 상세의 「수주 건으로 등록」에서 넘어오면 경로와 건 번호를 채워서 연다
  const presetGid = params.get('gid') ?? '';
  const presetSource = (ENGAGEMENT_SOURCES as readonly string[]).includes(params.get('source') ?? '') ? (params.get('source') as EngagementSource) : 'wishket';
  const [editing, setEditing] = useState<{ target: Engagement | null; initial: Form } | null>(presetGid ? { target: null, initial: emptyForm(presetSource, presetGid) } : null);
  const [formKey, setFormKey] = useState(0);
  const [saved, setSaved] = useState(false);

  function open(target: Engagement | null) {
    setSaved(false);
    setFormKey((k) => k + 1);
    setEditing({ target, initial: target ? toForm(target) : emptyForm() });
  }
  function close() {
    setEditing(null);
    if (params.has('gid')) setParams({}, { replace: true });
  }

  const today = todayKst();
  const dbMissing = state?.kind === 'auth' && state.status === 503 && state.code === 'engagements_db_missing';

  return (
    <section className="space-y-6" aria-label="수주 건 대장">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">결과가 「진행」이 된 건과 직접 들어온 건을 등록해 계약, 납품, 사례 공개 동의, 운영 제안을 관리합니다.</p>
        <Button onClick={() => open(null)} disabled={!!editing}>
          수주 건 등록
        </Button>
      </div>

      {editing && (
        <EngagementForm
          key={formKey}
          target={editing.target}
          initial={editing.initial}
          onClose={close}
          onSaved={() => {
            close();
            setSaved(true);
            setLocalKey((k) => k + 1);
          }}
        />
      )}
      {saved && (
        <p className="text-sm" role="status">
          저장했습니다.
        </p>
      )}

      {dbMissing ? (
        <Alert variant="destructive" role="alert">
          <AlertTitle>연결 설정 필요</AlertTitle>
          <AlertDescription>수주 건 대장의 저장소 연결 설정이 비어 있습니다. Cloudflare Pages 의 D1 바인딩을 확인해 주세요.</AlertDescription>
        </Alert>
      ) : (
        <StatusBanner state={state} loading={loading} />
      )}

      {state?.kind === 'ok' && items.length === 0 && <p className="text-muted-foreground">등록된 수주 건이 없습니다.</p>}
      {items.length > 0 && (
        <Card>
          <CardContent className="pt-6">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>건 이름</TableHead>
                  <TableHead>계약 구간</TableHead>
                  <TableHead>납품</TableHead>
                  <TableHead>사례 공개 동의</TableHead>
                  <TableHead>운영 제안</TableHead>
                  <TableHead className="whitespace-nowrap">직거래 제한 종료일</TableHead>
                  <TableHead>수행 사례</TableHead>
                  <TableHead className="text-right">관리</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((e) => {
                  const end = restrictionEnd(e.source, e.posted_on);
                  const restricted = isRestricted(e.source, e.posted_on, today);
                  return (
                    <TableRow key={e.id}>
                      <TableCell>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant="outline">{SOURCE_LABELS[e.source] ?? e.source}</Badge>
                          <span className="font-medium">{e.title_internal}</span>
                        </div>
                        {e.scout_gid && (
                          <Link to={itemPath(e.scout_gid)} className="text-sm text-primary hover:underline">
                            지원 건 {e.scout_gid} 보기
                          </Link>
                        )}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">{period(e.contract_from, e.contract_to)}</TableCell>
                      <TableCell className="whitespace-nowrap">{DELIVERY_LABELS[e.delivery_status] ?? e.delivery_status}</TableCell>
                      <TableCell>
                        {CONSENT_LABELS[e.consent_status] ?? e.consent_status}
                        {e.consent_status === 'written' && (
                          <span className="block text-sm text-muted-foreground">
                            {e.consent_on} · {e.consent_doc_no}
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {OPS_LABELS[e.ops_offer_status] ?? e.ops_offer_status}
                          {e.ops_offer_route ? (
                            <Badge variant="secondary">{ROUTE_LABELS[e.ops_offer_route]}</Badge>
                          ) : (
                            restricted && <Badge variant="secondary">플랫폼 안에서 진행</Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {e.source === 'wishket' ? (end ?? '공고 등록일 필요') : e.source === 'kmong' ? '기간 정함 없음' : '해당 없음'}
                      </TableCell>
                      <TableCell>
                        {e.case_slug ? (
                          <Link to={`/cases/${e.case_slug}`} className="text-primary hover:underline">
                            {e.case_slug}
                          </Link>
                        ) : (
                          '-'
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button size="sm" variant="outline" onClick={() => open(e)} disabled={!!editing} aria-label={`${e.title_internal} 수정`}>
                          수정
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </section>
  );
}
