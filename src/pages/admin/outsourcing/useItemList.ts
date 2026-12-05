import { useEffect, useState } from 'react';
import { listItems } from '@/lib/outsourcing/api';
import type { ItemCard, ListData, ListFilter } from '@/lib/outsourcing/contract';
import { useLoad } from '@/lib/outsourcing/useLoad';

/** 목록 첫 쪽을 읽고 「더 보기」로 다음 쪽을 이어 붙인다 */
export function useItemList(filter: ListFilter, reloadKey: number) {
  const key = JSON.stringify(filter);
  const { state, loading } = useLoad(() => listItems(filter), [key, reloadKey]);
  const data: ListData | undefined = state?.kind === 'ok' ? state.result.data : undefined;
  const [more, setMore] = useState<ItemCard[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [moreLoading, setMoreLoading] = useState(false);

  useEffect(() => {
    setMore([]);
    setCursor(data?.nextCursor ?? null);
  }, [data]);

  async function loadMore() {
    if (!cursor) return;
    setMoreLoading(true);
    const s = await listItems({ ...filter, cursor });
    setMoreLoading(false);
    if (s.kind === 'ok' && s.result.data) {
      const next = s.result.data;
      setMore((m) => [...m, ...next.items]);
      setCursor(next.nextCursor);
    }
  }

  return { state, loading, data, items: data ? [...data.items, ...more] : [], hasMore: Boolean(cursor), moreLoading, loadMore };
}
