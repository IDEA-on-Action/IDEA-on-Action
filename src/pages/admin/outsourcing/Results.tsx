/**
 * 결과와 건수 (/admin/outsourcing/results)
 * 제출한 건의 단계별 건수와 전환율을 보여 주고, 제출 건을 골라 결과 단계를 한 번에 기록한다.
 */

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { getCounts, listItems, recordStages, type ApiState } from '@/lib/outsourcing/api';
import { STAGE_KEYS } from '@/lib/outsourcing/contract';
import type { ItemCard, RecordStagesData, StageEntry, StageKey } from '@/lib/outsourcing/contract';
import { COUNT_STAGES, RESULT_LABELS, channelLabel, countStageLabel, reasonLabel } from '@/lib/outsourcing/labels';
import { chunk, failText, formatRate, pivotCounts } from '@/lib/outsourcing/logic';
import { formatKst, formatWon } from '@/lib/outsourcing/time';
import { useLoad } from '@/lib/outsourcing/useLoad';
import { StatusBanner } from './components';
import { itemPath, useOutsourcing } from './context';

const ALL = 'all';
/** 한 단계에서 읽는 최대 쪽 수(200건씩). 제출 건이 그보다 많으면 안내한다 */
const MAX_PAGES = 10;
const WISHKET_PROPOSALS = 'https://www.wishket.com/partners/proposal/';

interface Summary {
  written: number;
  rejected: RecordStagesData['rejected'];
  failures: string[];
}

async function loadAll(stage: 'applied' | 'result'): Promise<{ items: ItemCard[]; truncated: boolean; fail: ApiState<unknown> | null }> {
  const items: ItemCard[] = [];
  let cursor: string | undefined;
  for (let i = 0; i < MAX_PAGES; i++) {
    const s = await listItems({ view: 'board', stage, limit: 200, cursor });
    if (s.kind !== 'ok' || !s.result.data) return { items, truncated: false, fail: s };
    items.push(...s.result.data.items);
    if (!s.result.data.nextCursor) return { items, truncated: false, fail: null };
    cursor = s.result.data.nextCursor;
  }
  return { items, truncated: true, fail: null };
}

function Counts() {
  const { reloadKey, caps } = useOutsourcing();
  const [period, setPeriod] = useState<'week' | 'month'>('week');
  const [channel, setChannel] = useState(ALL);
  const { state, loading } = useLoad(
    () => getCounts({ period, channel: channel === ALL ? undefined : channel }),
    [period, channel, reloadKey],
  );
  const data = state?.kind === 'ok' ? state.result.data : undefined;
  const pivot = data ? pivotCounts(data.rows, COUNT_STAGES) : null;
  const unsupported = !caps.unavailable && !caps.methods.has('stageCounts');

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-end justify-between gap-4 space-y-0">
        <div>
          <CardTitle className="text-lg">단계 건수와 전환율</CardTitle>
          <CardDescription>제출한 건을 현재 유효한 결과 단계 하나로 셉니다.</CardDescription>
        </div>
        <div className="flex flex-wrap gap-4">
          <div className="space-y-1">
            <Label htmlFor="outsourcing-period">기간</Label>
            <Select value={period} onValueChange={(v) => setPeriod(v as 'week' | 'month')}>
              <SelectTrigger id="outsourcing-period" className="w-[200px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="week">주(월요일 시작, KST)</SelectItem>
                <SelectItem value="month">월(KST)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="outsourcing-count-channel">채널</Label>
            <Select value={channel} onValueChange={setChannel}>
              <SelectTrigger id="outsourcing-count-channel" className="w-[140px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>전체</SelectItem>
                <SelectItem value="wishket">위시켓</SelectItem>
                <SelectItem value="kmong">크몽</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {unsupported && <p className="text-muted-foreground">연결된 워커가 건수 표를 아직 지원하지 않습니다.</p>}
        <StatusBanner state={state} loading={loading} />
        {data && pivot && (
          <>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    {data.conversion.map((c) => (
                      <TableHead key={`${c.from}-${c.to}`}>
                        {countStageLabel(c.from)} → {countStageLabel(c.to)}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  <TableRow>
                    {data.conversion.map((c) => (
                      <TableCell key={`${c.from}-${c.to}`}>{formatRate(c.rate)}</TableCell>
                    ))}
                  </TableRow>
                </TableBody>
              </Table>
            </div>
            <p className="text-sm text-muted-foreground">
              전환율은 그 단계까지 도달한 건수를 앞 단계에 도달한 건수로 나눈 값입니다. 앞 단계가 0건이면 「-」로 표시합니다.
            </p>
            {pivot.rows.length === 0 ? (
              <p className="rounded-lg border border-dashed p-8 text-center text-muted-foreground">제출한 건이 없습니다.</p>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>{period === 'week' ? '주' : '월'}</TableHead>
                      <TableHead>채널</TableHead>
                      {pivot.columns.map((s) => (
                        <TableHead key={s} className="text-right">
                          {countStageLabel(s)}
                        </TableHead>
                      ))}
                      <TableHead className="text-right">합계</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pivot.rows.map((r) => (
                      <TableRow key={`${r.bucket}-${r.channel}`}>
                        <TableCell className="font-medium">{r.bucket}</TableCell>
                        <TableCell>{channelLabel(r.channel)}</TableCell>
                        {pivot.columns.map((s) => (
                          <TableCell key={s} className={r.cells[s] ? 'text-right' : 'text-right text-muted-foreground'}>
                            {r.cells[s] ?? 0}
                          </TableCell>
                        ))}
                        <TableCell className="text-right font-semibold">{r.total}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

function SubmittedList() {
  const { reloadKey, caps } = useOutsourcing();
  const [localKey, setLocalKey] = useState(0);
  const [items, setItems] = useState<ItemCard[] | null>(null);
  const [fail, setFail] = useState<ApiState<unknown> | null>(null);
  const [truncated, setTruncated] = useState(false);
  const [onlyMissing, setOnlyMissing] = useState(true);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [stage, setStage] = useState<StageKey | ''>('');
  const [busy, setBusy] = useState(false);
  const [summary, setSummary] = useState<Summary | null>(null);

  useEffect(() => {
    let alive = true;
    setFail(null);
    Promise.all([loadAll('applied'), loadAll('result')]).then(([a, r]) => {
      if (!alive) return;
      const f = a.fail ?? r.fail;
      setFail(f);
      setTruncated(a.truncated || r.truncated);
      setItems(f ? null : [...a.items, ...r.items].sort((x, y) => ((x.applied_at ?? '') < (y.applied_at ?? '') ? 1 : -1)));
    });
    return () => {
      alive = false;
    };
  }, [reloadKey, localKey]);

  const shown = (items ?? []).filter((it) => !onlyMissing || it.result === null);
  const writable = !caps.unavailable && caps.methods.has('recordStages');
  const allOn = shown.length > 0 && shown.every((it) => selected.has(it.gid));
  const titleOf = (gid: string) => items?.find((i) => i.gid === gid)?.title ?? gid;

  function toggle(gid: string) {
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(gid)) n.delete(gid);
      else n.add(gid);
      return n;
    });
  }

  async function save() {
    if (!stage || selected.size === 0) return;
    setBusy(true);
    const entries: StageEntry[] = [...selected].map((gid) => ({ gid, stage }));
    const sum: Summary = { written: 0, rejected: [], failures: [] };
    for (const part of chunk(entries, 50)) {
      const s = await recordStages(part);
      if (s.kind === 'ok') {
        sum.written += s.result.data?.written ?? 0;
        sum.rejected.push(...(s.result.data?.rejected ?? []));
      } else if (s.kind === 'outcome') {
        sum.failures.push(s.result.message || reasonLabel(s.result.reason));
      } else {
        // 자동 재시도는 하지 않는다. 결과를 알 수 없는 요청 뒤에는 나머지 묶음도 보내지 않는다
        sum.failures.push(failText(s.kind, '이 묶음의 결과 기록', s.kind === 'error' ? s.message : undefined));
        break;
      }
    }
    setBusy(false);
    setSummary(sum);
    setSelected(new Set());
    setLocalKey((k) => k + 1);
  }

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-4 space-y-0">
        <div>
          <CardTitle className="text-lg">제출한 건과 결과 기록</CardTitle>
          <CardDescription>
            {items ? `${shown.length}건. ` : '불러오는 중입니다. '}
            <a href={WISHKET_PROPOSALS} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
              위시켓 지원 내역
            </a>
            에서 열람과 미팅 상태를 확인한 뒤 아래에서 골라 기록합니다.
          </CardDescription>
        </div>
        <div className="flex items-center gap-2">
          <Switch id="outsourcing-only-missing" checked={onlyMissing} onCheckedChange={setOnlyMissing} />
          <Label htmlFor="outsourcing-only-missing">결과를 기록하지 않은 건만 보기</Label>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <StatusBanner state={fail} loading={items === null && fail === null} />
        {summary && (
          <Alert variant={summary.failures.length ? 'destructive' : 'default'} role="status">
            <AlertTitle>{summary.written}건을 기록했습니다</AlertTitle>
            <AlertDescription className="space-y-1">
              {summary.rejected.map((r) => (
                <p key={r.gid}>
                  {titleOf(r.gid)}: {reasonLabel(r.reason)}
                </p>
              ))}
              {summary.failures.map((f) => (
                <p key={f}>{f}</p>
              ))}
            </AlertDescription>
          </Alert>
        )}
        {truncated && <p className="text-sm font-medium">제출한 건이 많아서 일부만 불러왔습니다.</p>}
        {items && (
          <div className="flex flex-wrap items-center gap-2">
            <Select value={stage} onValueChange={(v) => setStage(v as StageKey)} disabled={!writable}>
              <SelectTrigger className="w-[160px]" aria-label="기록할 결과 단계">
                <SelectValue placeholder="단계 선택" />
              </SelectTrigger>
              <SelectContent>
                {STAGE_KEYS.map((k) => (
                  <SelectItem key={k} value={k}>
                    {RESULT_LABELS[k]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button disabled={!writable || !stage || selected.size === 0 || busy} onClick={save}>
              {busy ? '기록 중입니다' : `선택한 ${selected.size}건 기록`}
            </Button>
            {!writable && (
              <span className="text-sm text-muted-foreground">워커가 결과 기록을 지원하지 않거나 응답이 없어서 기록할 수 없습니다.</span>
            )}
          </div>
        )}
        {items && shown.length === 0 && (
          <p className="rounded-lg border border-dashed p-8 text-center text-muted-foreground">
            {onlyMissing ? '결과를 기록하지 않은 제출 건이 없습니다.' : '제출한 건이 없습니다.'}
          </p>
        )}
        {shown.length > 0 && (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10">
                    <Checkbox
                      aria-label="보이는 건 전체 선택"
                      checked={allOn}
                      disabled={!writable}
                      onCheckedChange={() => setSelected(allOn ? new Set() : new Set(shown.map((i) => i.gid)))}
                    />
                  </TableHead>
                  <TableHead>제출 일시</TableHead>
                  <TableHead>채널</TableHead>
                  <TableHead>공고</TableHead>
                  <TableHead className="text-right">금액</TableHead>
                  <TableHead>결과</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {shown.map((it) => (
                  <TableRow key={it.gid}>
                    <TableCell>
                      <Checkbox
                        aria-label={`${it.title} 선택`}
                        checked={selected.has(it.gid)}
                        disabled={!writable}
                        onCheckedChange={() => toggle(it.gid)}
                      />
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{formatKst(it.applied_at)}</TableCell>
                    <TableCell>{channelLabel(it.channel)}</TableCell>
                    <TableCell>
                      <Link to={itemPath(it.gid)} className="font-medium hover:underline">
                        {it.title}
                      </Link>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right">{formatWon(it.amount)}</TableCell>
                    <TableCell>
                      {it.result ? (
                        <Badge variant="outline">{RESULT_LABELS[it.result] ?? it.result}</Badge>
                      ) : (
                        <span className="text-muted-foreground">기록 없음</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function Results() {
  return (
    <section className="space-y-6" aria-label="결과와 건수">
      <Counts />
      <SubmittedList />
    </section>
  );
}
