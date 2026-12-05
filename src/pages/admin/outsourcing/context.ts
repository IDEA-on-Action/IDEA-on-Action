import { createContext, useContext } from 'react';
import type { Caps } from '@/lib/outsourcing/logic';

export interface OutsourcingContextValue {
  /** 「새로고침」을 누를 때마다 커진다. 화면은 이 값이 바뀌면 다시 읽는다 */
  reloadKey: number;
  /** scout-worker 가 알린 기능 목록. 확인 전이나 응답이 없으면 unavailable */
  caps: Caps;
}

export const OutsourcingContext = createContext<OutsourcingContextValue>({
  reloadKey: 0,
  caps: { unavailable: true, methods: new Set() },
});

export const useOutsourcing = () => useContext(OutsourcingContext);

export const OUTSOURCING_BASE = '/admin/outsourcing';
export const itemPath = (gid: string) => `${OUTSOURCING_BASE}/items/${encodeURIComponent(gid)}`;
