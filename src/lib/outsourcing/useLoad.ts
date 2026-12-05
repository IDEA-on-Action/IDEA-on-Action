// 데이터 불러오기 훅. 자동 새로고침은 없고 「새로고침」 버튼으로만 다시 읽는다.
// 늦게 도착한 이전 응답이 새 응답을 덮지 않도록 요청마다 순번을 매긴다.

import { useEffect, useRef, useState } from "react";
import type { ApiState } from "./api";

export function useLoad<T>(load: () => Promise<ApiState<T>>, deps: unknown[]): { state: ApiState<T> | null; loading: boolean } {
  const [state, setState] = useState<ApiState<T> | null>(null);
  const [loading, setLoading] = useState(true);
  const seq = useRef(0);
  useEffect(() => {
    const my = ++seq.current;
    setLoading(true);
    load().then((s) => {
      if (my !== seq.current) return;
      setState(s);
      setLoading(false);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return { state, loading };
}
