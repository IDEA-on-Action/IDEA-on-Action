/**
 * 결과 기록 (건 상세 안). 제출된 건만 받는다(워커의 not_submitted 와 같은 기준).
 */

import { useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { recordStages } from '@/lib/outsourcing/api';
import { STAGE_KEYS } from '@/lib/outsourcing/contract';
import type { ItemDetail, RecordStagesData, Result, StageKey } from '@/lib/outsourcing/contract';
import { RESULT_LABELS, reasonLabel } from '@/lib/outsourcing/labels';
import { failText } from '@/lib/outsourcing/logic';
import type { ButtonState } from '@/lib/outsourcing/logic';
import { OutcomeAlert } from './components';

export function ResultPicker({ item: it, state, onDone }: { item: ItemDetail; state: ButtonState; onDone: () => void }) {
  const [stage, setStage] = useState<StageKey | ''>('');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<Result<RecordStagesData> | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    if (!stage) return;
    setBusy(true);
    setError(null);
    const entry = note.trim() ? { gid: it.gid, stage, note: note.trim().slice(0, 500) } : { gid: it.gid, stage };
    const s = await recordStages([entry]);
    setBusy(false);
    if (s.kind === 'ok' || s.kind === 'outcome') {
      setRes(s.result);
      if (s.kind === 'ok' && (s.result.data?.written ?? 0) > 0) {
        setStage('');
        setNote('');
      }
      onDone();
    } else {
      setError(failText(s.kind, '결과 기록', s.kind === 'error' ? s.message : undefined));
    }
  }

  if (!state.enabled) return <p className="text-sm text-muted-foreground">{state.why}</p>;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Select value={stage} onValueChange={(v) => setStage(v as StageKey)}>
          <SelectTrigger className="w-[160px]" aria-label="결과 단계">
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
        <Input
          className="w-72"
          placeholder="메모(선택)"
          aria-label="결과 메모"
          value={note}
          maxLength={500}
          onChange={(e) => setNote(e.target.value)}
        />
        <Button disabled={!stage || busy} onClick={save}>
          {busy ? '기록 중입니다' : '결과 기록'}
        </Button>
      </div>
      {error && (
        <Alert variant="destructive" role="alert">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {res && res.outcome !== 'ok' && <OutcomeAlert result={res} title="결과 기록" />}
      {res && res.outcome === 'ok' && res.data && (
        <p className="text-sm" role="status">
          {res.data.written > 0
            ? '기록했습니다.'
            : `기록하지 못했습니다: ${res.data.rejected.map((r) => reasonLabel(r.reason)).join(' ')}`}
        </p>
      )}
    </div>
  );
}
