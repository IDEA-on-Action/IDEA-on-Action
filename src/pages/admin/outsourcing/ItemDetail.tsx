/**
 * 건 상세 (/admin/outsourcing/items/:gid)
 * 공고 정보, 제안서 초안, 사전 질문과 답변, 결과 이력, 통합 이력을 보여 준다(보기 전용).
 * 제안서 본문과 금액은 화면에만 표시하고 브라우저 저장소에 저장하지 않는다.
 */

import type { ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { getAudit, getItem } from '@/lib/outsourcing/api';
import type { AuditEntry, ItemDetail as Detail } from '@/lib/outsourcing/contract';
import {
  AUDIT_SOURCE_LABELS,
  LANE_LABELS,
  LOCK_LABELS,
  OUTCOME_LABELS,
  RESULT_LABELS,
  SOURCE_LABELS,
  STAGE_LABELS,
  badgeLabel,
  channelLabel,
  reasonLabel,
} from '@/lib/outsourcing/labels';
import { sortAudit } from '@/lib/outsourcing/logic';
import { deadlineHint, formatKst, formatWon } from '@/lib/outsourcing/time';
import { useLoad } from '@/lib/outsourcing/useLoad';
import { safeExternalUrl } from '@/lib/outsourcing/url';
import { StatusBanner } from './components';
import { OUTSOURCING_BASE, useOutsourcing } from './context';

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="flex flex-wrap items-center gap-1.5">{children}</dd>
    </>
  );
}

const pre = 'whitespace-pre-wrap break-words rounded-md bg-muted/50 p-4 text-sm leading-relaxed';

function AuditTrail({ gid, reloadKey, enabled }: { gid: string; reloadKey: number; enabled: boolean }) {
  const { state, loading } = useLoad<AuditEntry[]>(
    () => (enabled ? getAudit(gid) : Promise.resolve({ kind: 'error', message: '연결된 워커가 통합 이력을 아직 지원하지 않습니다.' })),
    [gid, reloadKey, enabled],
  );
  const list = state?.kind === 'ok' ? sortAudit(state.result.data ?? []) : [];
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">통합 이력</CardTitle>
        <CardDescription>웹 화면, 텔레그램, 원격 실행 기록을 시간 역순으로 합쳐서 보여 줍니다.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <StatusBanner state={state} loading={loading} />
        {state?.kind === 'ok' && list.length === 0 && <p className="text-muted-foreground">이력이 없습니다.</p>}
        {list.length > 0 && (
          <ol className="space-y-3">
            {list.map((e, i) => (
              <li key={`${e.at}-${e.action}-${i}`} className="border-l-2 pl-3 text-sm">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant="outline">{AUDIT_SOURCE_LABELS[e.source] ?? e.source}</Badge>
                  <span>{e.action}</span>
                  {e.outcome && <Badge variant="secondary">{OUTCOME_LABELS[e.outcome] ?? e.outcome}</Badge>}
                  <span className="text-muted-foreground">
                    {formatKst(e.at)}
                    {e.actor ? ` · ${e.actor}` : ''}
                  </span>
                </div>
                {e.reason && <p className="mt-1">{reasonLabel(e.reason)}</p>}
                {e.detail && (
                  <details className="mt-1">
                    <summary className="cursor-pointer text-muted-foreground">자세히</summary>
                    <pre className={pre}>{e.detail}</pre>
                  </details>
                )}
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}

function DetailBody({ it, reloadKey }: { it: Detail; reloadKey: number }) {
  const { caps } = useOutsourcing();
  const ext = safeExternalUrl(it.url);
  const badge = badgeLabel(it.badge, it);
  const hint = deadlineHint(it.deadline);
  const stages = [...it.stages].sort((a, b) => (a.observed_at < b.observed_at ? 1 : -1));

  return (
    <article className="space-y-6">
      <header className="space-y-2">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <Badge variant="outline">{channelLabel(it.channel)}</Badge>
          <span className="text-muted-foreground">
            {it.grade} · {it.total}점
          </span>
          {!it.writable && <Badge variant="secondary">보기 전용</Badge>}
        </div>
        <h2 className="text-2xl font-bold leading-snug">{it.title}</h2>
        {ext && (
          <a href={ext} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm text-primary hover:underline">
            {channelLabel(it.channel)}에서 원문 보기
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        )}
      </header>

      <Card>
        <CardContent className="pt-6">
          <dl className="grid grid-cols-[7rem_1fr] gap-x-4 gap-y-3 text-sm">
            <Row label="단계">
              <Badge variant="emphasis">{STAGE_LABELS[it.stage] ?? it.stage}</Badge>
              {badge && <Badge variant="secondary">{badge}</Badge>}
            </Row>
            {it.lanes.length > 0 && (
              <Row label="조치 필요">
                {it.lanes.map((l) => (
                  <Badge key={l} variant="outline">
                    {LANE_LABELS[l] ?? l}
                  </Badge>
                ))}
              </Row>
            )}
            <Row label="추정 마감">
              {it.deadline ? (
                <>
                  {formatKst(it.deadline)}
                  {hint && <span className="text-muted-foreground">({hint})</span>}
                </>
              ) : (
                '알 수 없음'
              )}
            </Row>
            <Row label="금액">{formatWon(it.amount)}</Row>
            {it.result && <Row label="결과">{RESULT_LABELS[it.result] ?? it.result}</Row>}
            <Row label="초안 잠금">{it.lock ? LOCK_LABELS[it.lock] ?? it.lock : '잠기지 않음'}</Row>
          </dl>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">제안서 초안</CardTitle>
          <CardDescription>
            {it.draft_edited_at
              ? `사람이 수정함: ${formatKst(it.draft_edited_at)}${it.draft_edited_by ? ` · ${it.draft_edited_by}` : ''}`
              : '수정, 승인, 확정은 다음 단계에서 이 화면에 추가됩니다. 그때까지는 텔레그램에서 처리합니다.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {it.draft ? <pre className={pre}>{it.draft}</pre> : <p className="text-muted-foreground">초안이 없습니다.</p>}
          {it.draft_issues && (
            <div>
              <h3 className="mb-1 text-sm font-semibold">초안 점검 결과</h3>
              <pre className={pre}>{it.draft_issues}</pre>
            </div>
          )}
        </CardContent>
      </Card>

      {(it.questions || it.answers || it.answers_draft) && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">사전 질문과 답변</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {(
              [
                ['질문', it.questions],
                ['답변', it.answers],
                ['답변 초안', it.answers_draft],
              ] as const
            ).map(
              ([label, text]) =>
                text && (
                  <div key={label}>
                    <h3 className="mb-1 text-sm font-semibold">{label}</h3>
                    <pre className={pre}>{text}</pre>
                  </div>
                ),
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">결과 단계 이력</CardTitle>
        </CardHeader>
        <CardContent>
          {stages.length === 0 ? (
            <p className="text-muted-foreground">기록된 결과 단계가 없습니다.</p>
          ) : (
            <ol className="space-y-3">
              {stages.map((s) => (
                <li key={`${s.observed_at}-${s.stage}-${s.source}`} className="border-l-2 pl-3 text-sm">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="outline">{RESULT_LABELS[s.stage] ?? s.stage}</Badge>
                    <span className="text-muted-foreground">
                      {formatKst(s.observed_at)} · {SOURCE_LABELS[s.source] ?? s.source}
                      {s.actor ? ` · ${s.actor}` : ''}
                    </span>
                  </div>
                  {s.note && <p className="mt-1">{s.note}</p>}
                </li>
              ))}
            </ol>
          )}
        </CardContent>
      </Card>

      <AuditTrail gid={it.gid} reloadKey={reloadKey} enabled={!caps.unavailable && caps.methods.has('audit')} />

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">처리 시각</CardTitle>
          <CardDescription>모든 시각은 한국 시간(KST)입니다.</CardDescription>
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-[7rem_1fr] gap-x-4 gap-y-2 text-sm">
            <Row label="수집">{formatKst(it.seen_at)}</Row>
            <Row label="승인">{formatKst(it.row.approved_at)}</Row>
            <Row label="준비">{formatKst(it.row.prepared_at)}</Row>
            <Row label="확정">{formatKst(it.row.confirmed_at)}</Row>
            <Row label="제출 시도">{formatKst(it.row.submit_attempted_at)}</Row>
            <Row label="제출">{it.row.applied ? formatKst(it.applied_at) : '아니요'}</Row>
            <Row label="경로">{it.row.route === 'remote' ? '원격' : it.row.route === 'local' ? '로컬(PC)' : '-'}</Row>
            <Row label="원격 상태">{it.row.remote_status ?? '-'}</Row>
          </dl>
        </CardContent>
      </Card>
    </article>
  );
}

export default function ItemDetail() {
  const { gid = '' } = useParams<{ gid: string }>();
  const { reloadKey } = useOutsourcing();
  const { state, loading } = useLoad(() => getItem(gid), [gid, reloadKey]);
  const it = state?.kind === 'ok' ? state.result.data : undefined;

  return (
    <section className="space-y-4" aria-label="건 상세">
      <Link to={OUTSOURCING_BASE} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        조치 필요로 돌아가기
      </Link>
      <StatusBanner state={state} loading={loading} />
      {it && <DetailBody it={it} reloadKey={reloadKey} />}
    </section>
  );
}
