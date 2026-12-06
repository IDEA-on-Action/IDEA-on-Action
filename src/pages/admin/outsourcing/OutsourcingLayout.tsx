/**
 * 외주 지원 (/admin/outsourcing/*)
 *
 * 위시켓, 크몽 지원 건을 관리하는 화면의 틀이다. 자료와 판정은 scout-worker 에 있고 이 화면은 요청만 보낸다.
 * 제안서 본문과 금액은 브라우저 저장소에 저장하지 않는다.
 */

import { useEffect, useMemo, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { health } from '@/lib/outsourcing/api';
import type { Caps } from '@/lib/outsourcing/logic';
import { trackEntry } from '@/lib/outsourcing/usage';
import { cn } from '@/lib/utils';
import { OUTSOURCING_BASE, OutsourcingContext } from './context';

const TABS = [
  { to: OUTSOURCING_BASE, label: '조치 필요', end: true },
  { to: `${OUTSOURCING_BASE}/board`, label: '단계 보드', end: false },
  { to: `${OUTSOURCING_BASE}/results`, label: '결과와 건수', end: false },
  { to: `${OUTSOURCING_BASE}/engagements`, label: '수주 건 대장', end: false },
];

const NO_CAPS: Caps = { unavailable: true, methods: new Set() };

export default function OutsourcingLayout() {
  const [reloadKey, setReloadKey] = useState(0);
  const [caps, setCaps] = useState<Caps>(NO_CAPS);

  useEffect(() => {
    // 접속 기록은 첫 화면에서 한 번만 남긴다. 실패해도 화면은 그대로 쓴다
    trackEntry().catch(() => undefined);
  }, []);

  useEffect(() => {
    let alive = true;
    health().then((h) => {
      if (!alive) return;
      setCaps(h.kind === 'ok' ? { unavailable: false, methods: new Set(h.health.methods) } : NO_CAPS);
    });
    return () => {
      alive = false;
    };
  }, [reloadKey]);

  const value = useMemo(() => ({ reloadKey, caps }), [reloadKey, caps]);

  return (
    <OutsourcingContext.Provider value={value}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">외주 지원</h1>
            <p className="text-muted-foreground">위시켓과 크몽 지원 건의 진행 상태를 확인하고 초안 수정, 승인, 확정, 결과 기록, 수주 건 관리를 합니다.</p>
          </div>
          <Button variant="outline" onClick={() => setReloadKey((k) => k + 1)}>
            <RefreshCw className="mr-2 h-4 w-4" aria-hidden="true" />
            새로고침
          </Button>
        </div>
        <nav aria-label="외주 지원 화면" className="flex flex-wrap gap-1 border-b">
          {TABS.map((tab) => (
            <NavLink
              key={tab.to}
              to={tab.to}
              end={tab.end}
              className={({ isActive }) =>
                cn(
                  '-mb-px border-b-2 px-4 py-2 text-sm font-medium transition-colors',
                  isActive ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground',
                )
              }
            >
              {tab.label}
            </NavLink>
          ))}
        </nav>
        <Outlet />
      </div>
    </OutsourcingContext.Provider>
  );
}
