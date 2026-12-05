/**
 * 금액, 승인, 확정, 취소, 초안 다시 만들기 (건 상세 안)
 * 버튼을 켜고 끄는 것은 사용 편의를 위한 판정이고 안전 판정은 scout-worker 가 한다.
 * 승인은 되돌리기 어려워서(위시켓은 180초 유예 뒤 제출) 누르기 전에 확인 창을 한 번 띄운다.
 * 쓰기 뒤에는 상세를 다시 읽는다. 자동 재시도는 하지 않는다.
 */

import { useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import * as api from '@/lib/outsourcing/api';
import type { ApiState } from '@/lib/outsourcing/api';
import type { ItemDetail, Result } from '@/lib/outsourcing/contract';
import { SITE_ONLY, approveBody, approveConfirmText, failText, parseWon } from '@/lib/outsourcing/logic';
import type { ActionKey, ButtonState } from '@/lib/outsourcing/logic';
import { formatWon } from '@/lib/outsourcing/time';
import { OutcomeAlert } from './components';
import { ConfirmDialog } from './ConfirmDialog';

const TITLES: Record<ActionKey, string> = {
  saveDraft: '초안 저장',
  regenerate: '초안 다시 만들기',
  setAmount: '금액 기록',
  approve: '승인',
  confirm: '확정',
  cancel: '취소',
};

type Pending = 'approve' | 'cancel' | 'regenerate' | null;

export function ApproveBar({
  item: it,
  buttons: b,
  onDone,
}: {
  item: ItemDetail;
  buttons: Record<ActionKey, ButtonState>;
  onDone: () => void;
}) {
  const [busy, setBusy] = useState<ActionKey | null>(null);
  const [last, setLast] = useState<{ action: ActionKey; result: Result<unknown> } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [wonText, setWonText] = useState('');
  const [pending, setPending] = useState<Pending>(null);
  const won = wonText.trim() ? parseWon(wonText) : null;
  const wonBad = wonText.trim() !== '' && won === null;

  async function run(action: ActionKey, f: () => Promise<ApiState<unknown>>) {
    setBusy(action);
    setError(null);
    const s = await f();
    setBusy(null);
    if (s.kind === 'ok' || s.kind === 'outcome') {
      setLast({ action, result: s.result });
      // 결과와 상관없이 지금 상태를 다시 읽는다(거절이어도 그 사이에 바뀌었을 수 있다)
      onDone();
    } else {
      setLast(null);
      setError(failText(s.kind, TITLES[action], s.kind === 'error' ? s.message : undefined));
    }
  }

  function confirmPending() {
    const action = pending;
    setPending(null);
    const seen = it.row.approved_at;
    if (action === 'approve') void run('approve', () => api.approve(it.gid, approveBody(it, won ?? undefined)));
    if (action === 'cancel' && seen) void run('cancel', () => api.cancel(it.gid, seen));
    if (action === 'regenerate') void run('regenerate', () => api.regenerate(it.gid));
  }

  const btn = (k: ActionKey, onClick: () => void, opts: { primary?: boolean; disabled?: boolean } = {}) => (
    <Button
      variant={opts.primary ? 'default' : 'outline'}
      disabled={!b[k].enabled || busy !== null || opts.disabled}
      title={b[k].why ?? undefined}
      onClick={onClick}
    >
      {busy === k ? '처리 중입니다' : TITLES[k]}
    </Button>
  );

  // 꺼진 이유는 버튼마다 다르다. 같은 문구는 한 번만 보여 준다
  const reasons = [...new Set((['approve', 'confirm', 'cancel'] as ActionKey[]).map((k) => b[k].why).filter((x): x is string => !!x))];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">금액, 승인, 확정, 취소</CardTitle>
        <CardDescription>
          {it.writable ? '승인하면 위시켓은 180초 유예 뒤 실제로 제출됩니다. 유예 중에는 취소할 수 있습니다.' : SITE_ONLY}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1">
            <Label htmlFor="outsourcing-amount">금액(원)</Label>
            <Input
              id="outsourcing-amount"
              inputMode="numeric"
              className="w-64"
              placeholder={it.amount ? formatWon(it.amount) : '예: 3000000 또는 300만'}
              value={wonText}
              disabled={!b.setAmount.enabled && !b.approve.enabled}
              aria-invalid={wonBad}
              onChange={(e) => setWonText(e.target.value)}
            />
          </div>
          {btn('setAmount', () => won !== null && void run('setAmount', () => api.setAmount(it.gid, won)), { disabled: won === null })}
        </div>
        {wonBad && <p className="text-sm text-destructive">금액을 읽지 못했습니다. 숫자(예: 3000000) 또는 「300만」 형식으로 적어 주세요.</p>}
        {won !== null && b.approve.enabled && (
          <p className="text-sm text-muted-foreground">승인할 때도 이 금액({formatWon(won)})을 함께 보냅니다.</p>
        )}
        <div className="flex flex-wrap gap-2">
          {btn('approve', () => setPending('approve'), { primary: true })}
          {btn('confirm', () => {
            const seen = it.row.approved_at;
            if (seen) void run('confirm', () => api.confirm(it.gid, seen));
          })}
          {btn('cancel', () => setPending('cancel'))}
          {btn('regenerate', () => setPending('regenerate'))}
        </div>
        {it.writable && reasons.length > 0 && (
          <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            {reasons.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        )}
        {error && (
          <Alert variant="destructive" role="alert">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        {last && <OutcomeAlert result={last.result} title={TITLES[last.action]} onReload={onDone} />}
      </CardContent>
      <ConfirmDialog
        open={pending !== null}
        title={pending === 'approve' ? '승인 확인' : pending === 'cancel' ? '승인 취소 확인' : '초안 다시 만들기 확인'}
        actionLabel={pending === 'approve' ? '승인' : pending === 'cancel' ? '승인 취소' : '다시 만들기'}
        onConfirm={confirmPending}
        onClose={() => setPending(null)}
      >
        {pending === 'approve'
          ? approveConfirmText(it, won)
          : pending === 'cancel'
            ? '승인을 취소할까요?'
            : '초안을 다시 만들까요? 지금 초안은 새 초안으로 바뀝니다.'}
      </ConfirmDialog>
    </Card>
  );
}
