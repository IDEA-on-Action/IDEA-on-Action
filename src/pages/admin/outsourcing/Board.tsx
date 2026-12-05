/**
 * 단계 보드 (/admin/outsourcing/board)
 * 수집부터 결과까지 단계별 열로 건을 보여 준다. 마감이 지난 승인 건은 맨 끝의 「정리 필요」 열에 둔다.
 */

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { ItemCard, Stage } from '@/lib/outsourcing/contract';
import { STAGE_LABELS, STAGE_ORDER } from '@/lib/outsourcing/labels';
import { formatKst } from '@/lib/outsourcing/time';
import { cn } from '@/lib/utils';
import { ItemCardLink, StatusBanner } from './components';
import { useOutsourcing } from './context';
import { useItemList } from './useItemList';

const ALL = 'all';
const SCORE_STEPS = [0, 60, 70, 80];

function Filter({
  id,
  label,
  value,
  onChange,
  options,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <div className="space-y-1">
      <Label htmlFor={id}>{label}</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={id} className="w-[170px]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export default function Board() {
  const { reloadKey } = useOutsourcing();
  const [channel, setChannel] = useState(ALL);
  const [grade, setGrade] = useState(ALL);
  const [minScore, setMinScore] = useState('0');
  const [stage, setStage] = useState<Stage | typeof ALL>(ALL);
  const [grades, setGrades] = useState<string[]>([]);

  const { state, loading, data, items, hasMore, moreLoading, loadMore } = useItemList(
    {
      view: 'board',
      channel: channel === ALL ? undefined : channel,
      grade: grade === ALL ? undefined : grade,
      minScore: Number(minScore) || undefined,
      stage: stage === ALL ? undefined : stage,
    },
    reloadKey,
  );

  useEffect(() => {
    if (data) setGrades((g) => Array.from(new Set([...g, ...data.items.map((i) => i.grade).filter(Boolean)])).sort());
  }, [data]);

  const byStage = new Map<Stage, ItemCard[]>();
  for (const it of items) byStage.set(it.stage, [...(byStage.get(it.stage) ?? []), it]);
  const columns = STAGE_ORDER.filter((s) => stage === ALL || s === stage);

  return (
    <section className="space-y-4" aria-label="단계 보드">
      <div className="flex flex-wrap gap-4">
        <Filter
          id="outsourcing-channel"
          label="채널"
          value={channel}
          onChange={setChannel}
          options={[
            { value: ALL, label: '전체' },
            { value: 'wishket', label: '위시켓' },
            { value: 'kmong', label: '크몽' },
          ]}
        />
        <Filter
          id="outsourcing-grade"
          label="등급"
          value={grade}
          onChange={setGrade}
          options={[{ value: ALL, label: '전체' }, ...grades.map((g) => ({ value: g, label: g }))]}
        />
        <Filter
          id="outsourcing-score"
          label="점수"
          value={minScore}
          onChange={setMinScore}
          options={SCORE_STEPS.map((s) => ({ value: String(s), label: s === 0 ? '전체' : `${s}점 이상` }))}
        />
        <Filter
          id="outsourcing-stage"
          label="단계"
          value={stage}
          onChange={(v) => setStage(v as Stage | typeof ALL)}
          options={[{ value: ALL, label: '전체' }, ...STAGE_ORDER.map((s) => ({ value: s, label: STAGE_LABELS[s] }))]}
        />
      </div>
      <StatusBanner state={state} loading={loading} />
      {data && (
        <>
          <p className="text-sm text-muted-foreground">
            기준 시각 {formatKst(data.now)}. 열 제목 옆의 수는 필터를 적용한 전체 건수입니다.
          </p>
          <div className="flex gap-4 overflow-x-auto pb-2">
            {columns.map((s) => {
              const list = byStage.get(s) ?? [];
              return (
                <div key={s} className={cn('w-80 shrink-0 space-y-3 rounded-lg bg-muted/40 p-3', s === 'approved_closed' && 'opacity-70')}>
                  <h2 className="flex items-center justify-between text-sm font-semibold">
                    <span>{STAGE_LABELS[s]}</span>
                    <span className="text-muted-foreground">{data.stageCounts?.[s] ?? list.length}</span>
                  </h2>
                  {list.length === 0 ? (
                    <p className="py-4 text-center text-sm text-muted-foreground">없음</p>
                  ) : (
                    list.map((it) => <ItemCardLink key={it.gid} item={it} now={data.now} showStage={false} />)
                  )}
                </div>
              );
            })}
          </div>
          {hasMore && (
            <Button variant="outline" className="w-full" disabled={moreLoading} onClick={loadMore}>
              {moreLoading ? '불러오는 중입니다' : '더 보기'}
            </Button>
          )}
        </>
      )}
    </section>
  );
}
