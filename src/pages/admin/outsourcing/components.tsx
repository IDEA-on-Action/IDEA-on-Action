/**
 * 외주 지원 화면 공용 조각: 상태 알림, 건 카드, 결과 알림.
 * scout-console `src/web/components.tsx` 를 홈페이지 관리자 화면 구성 요소로 옮겼다.
 */

import { Link } from 'react-router-dom';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import type { ApiState } from '@/lib/outsourcing/api';
import type { ItemCard, Result } from '@/lib/outsourcing/contract';
import {
  LANE_LABELS,
  NEXT_LABELS,
  OUTCOME_LABELS,
  STAGE_LABELS,
  badgeLabel,
  channelLabel,
  reasonLabel,
} from '@/lib/outsourcing/labels';
import { outcomeTone } from '@/lib/outsourcing/logic';
import { deadlineHint, formatKst, formatWon } from '@/lib/outsourcing/time';
import { itemPath } from './context';

function OutcomeAlert({ result }: { result: Result<unknown> }) {
  const tone = outcomeTone(result.outcome);
  const main = result.message || (result.reason ? reasonLabel(result.reason) : null);
  return (
    <Alert variant={tone === 'error' ? 'destructive' : 'default'} role={tone === 'ok' ? 'status' : 'alert'}>
      <AlertTitle>{OUTCOME_LABELS[result.outcome] ?? result.outcome}</AlertTitle>
      <AlertDescription className="space-y-1">
        {main && <p>{main}</p>}
        {result.messages?.map((m) => <p key={m}>{m}</p>)}
        {result.next && NEXT_LABELS[result.next] && <p className="text-sm">{NEXT_LABELS[result.next]}</p>}
      </AlertDescription>
    </Alert>
  );
}

/** 불러오기 상태 표시. 정상(ok)이면 아무것도 그리지 않는다 */
export function StatusBanner({ state, loading }: { state: ApiState<unknown> | null; loading: boolean }) {
  if (loading && !state) {
    return (
      <div className="space-y-2" aria-label="불러오는 중입니다">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-16 w-full" />
        ))}
      </div>
    );
  }
  if (!state || state.kind === 'ok') return null;
  if (state.kind === 'outcome') return <OutcomeAlert result={state.result} />;

  let title = '오류';
  let message = '';
  if (state.kind === 'unavailable') {
    title = '워커 응답 없음';
    message = 'scout-worker 가 응답하지 않거나 계약 버전을 확인하지 못했습니다. 잠시 뒤 새로고침해 주세요.';
  } else if (state.kind === 'auth') {
    title = state.status === 503 ? '연결 설정 필요' : '접근 거부';
    message =
      state.status === 503
        ? `외주 지원 화면의 연결 설정이 비어 있습니다(${state.code || '사유 없음'}). Cloudflare Pages 설정을 확인해 주세요.`
        : '접근 권한을 확인하지 못했습니다. 페이지를 새로 열어 다시 로그인해 주세요.';
  } else {
    message = state.message;
  }
  return (
    <Alert variant="destructive" role="alert">
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  );
}

export function ItemCardLink({ item, now, showStage = true }: { item: ItemCard; now?: string | null; showStage?: boolean }) {
  const hint = deadlineHint(item.deadline, now);
  const badge = badgeLabel(item.badge);
  return (
    <Link
      to={itemPath(item.gid)}
      className="block rounded-lg border bg-card p-4 text-card-foreground transition-colors hover:border-primary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <Badge variant="outline">{channelLabel(item.channel)}</Badge>
        <span className="text-muted-foreground">
          {item.grade} · {item.total}점
        </span>
        {!item.writable && <Badge variant="secondary">보기 전용</Badge>}
      </div>
      <p className="mt-2 font-medium leading-snug">{item.title}</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {showStage && <Badge variant="emphasis">{STAGE_LABELS[item.stage] ?? item.stage}</Badge>}
        {badge && <Badge variant="secondary">{badge}</Badge>}
        {item.lanes.map((l) => (
          <Badge key={l} variant="outline">
            {LANE_LABELS[l] ?? l}
          </Badge>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
        <span>{item.deadline ? `마감 ${formatKst(item.deadline)}` : '마감 정보 없음'}</span>
        {hint && <span className={hint === '마감 지남' ? '' : 'font-medium text-foreground'}>{hint}</span>}
        <span className="ml-auto font-medium text-foreground">{formatWon(item.amount)}</span>
      </div>
    </Link>
  );
}
