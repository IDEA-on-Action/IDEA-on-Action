/**
 * 조치 필요 (/admin/outsourcing)
 * 사람이 손을 대야 하는 건을 구분(L1~L8)별로 보여 준다.
 */

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import type { Lane } from '@/lib/outsourcing/contract';
import { LANE_LABELS, LANE_ORDER } from '@/lib/outsourcing/labels';
import { formatKst } from '@/lib/outsourcing/time';
import { ItemCardLink, StatusBanner } from './components';
import { useOutsourcing } from './context';
import { useItemList } from './useItemList';

export default function ActionLane() {
  const { reloadKey } = useOutsourcing();
  const [lane, setLane] = useState<Lane | null>(null);
  const { state, loading, data, items, hasMore, moreLoading, loadMore } = useItemList(
    { view: 'action', lane: lane ?? undefined },
    reloadKey,
  );
  const total = data ? LANE_ORDER.reduce((n, l) => n + (data.laneCounts[l] ?? 0), 0) : 0;

  return (
    <section className="space-y-4" aria-label="조치 필요">
      <StatusBanner state={state} loading={loading} />
      {data && (
        <>
          <div className="flex flex-wrap gap-2" role="group" aria-label="구분">
            <Button size="sm" variant={lane === null ? 'default' : 'outline'} aria-pressed={lane === null} onClick={() => setLane(null)}>
              전체 {total}
            </Button>
            {LANE_ORDER.map((l) => {
              const n = data.laneCounts[l] ?? 0;
              return (
                <Button
                  key={l}
                  size="sm"
                  variant={lane === l ? 'default' : 'outline'}
                  aria-pressed={lane === l}
                  className={n === 0 && lane !== l ? 'text-muted-foreground' : undefined}
                  onClick={() => setLane(lane === l ? null : l)}
                >
                  {LANE_LABELS[l]} {n}
                </Button>
              );
            })}
          </div>
          <p className="text-sm text-muted-foreground">
            기준 시각 {formatKst(data.now)}. 한 건이 여러 구분에 들어갈 수 있어서 구분별 건수의 합은 전체 건수보다 클 수 있습니다.
          </p>
          {items.length === 0 ? (
            <p className="rounded-lg border border-dashed p-8 text-center text-muted-foreground">
              {lane ? `「${LANE_LABELS[lane]}」에 해당하는 건이 없습니다.` : '지금 조치할 건이 없습니다.'}
            </p>
          ) : (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {items.map((it) => (
                <ItemCardLink key={it.gid} item={it} now={data.now} />
              ))}
            </div>
          )}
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
