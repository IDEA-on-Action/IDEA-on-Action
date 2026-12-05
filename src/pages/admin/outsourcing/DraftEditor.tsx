/**
 * 제안서 초안 편집 (건 상세 안)
 * 저장할 때 화면이 본 초안 해시(baseHash)를 함께 보낸다. 워커의 지금 초안과 다르면 stale_base 로 멈춘다.
 * 편집 중인 본문은 화면 상태에만 두고 브라우저 저장소에 저장하지 않는다.
 */

import { useEffect, useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { saveDraft } from '@/lib/outsourcing/api';
import type { ItemDetail, Result } from '@/lib/outsourcing/contract';
import { LOCK_LABELS } from '@/lib/outsourcing/labels';
import { EMPTY_SHA, failText } from '@/lib/outsourcing/logic';
import type { ButtonState } from '@/lib/outsourcing/logic';
import { formatKst } from '@/lib/outsourcing/time';
import { OutcomeAlert } from './components';

function Issues({ text, hasDraft }: { text: string | null; hasDraft: boolean }) {
  const list = (text ?? '')
    .split('\n')
    .map((x) => x.trim())
    .filter(Boolean);
  if (!hasDraft) return <p className="text-sm text-muted-foreground">초안이 아직 없습니다.</p>;
  if (list.length === 0) return <p className="text-sm text-muted-foreground">점검에서 걸린 항목이 없습니다.</p>;
  return (
    <ul className="list-disc space-y-1 pl-5 text-sm">
      {list.map((x) => (
        <li key={x}>{x}</li>
      ))}
    </ul>
  );
}

export function DraftEditor({
  item: it,
  save,
  onDirty,
  onSaved,
}: {
  item: ItemDetail;
  save: ButtonState;
  onDirty: (dirty: boolean) => void;
  onSaved: () => void;
}) {
  const original = it.draft ?? '';
  const [text, setText] = useState(original);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result<{ draft_sha: string; draft_issues: string }> | null>(null);
  const [error, setError] = useState<string | null>(null);
  // 저장 직후 응답에 실린 점검 결과. 상세를 다시 읽기 전에도 바로 보여 준다
  const [freshIssues, setFreshIssues] = useState<string | null>(null);

  // 다시 읽어서 초안이 바뀌면 편집 칸을 새 본문으로 맞춘다
  useEffect(() => {
    setText(original);
    setFreshIssues(null);
    onDirty(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [it.draft_sha]);

  const dirty = text !== original;
  const editable = save.enabled;

  async function onSave() {
    setBusy(true);
    setError(null);
    const s = await saveDraft(it.gid, text, it.draft_sha ?? EMPTY_SHA);
    setBusy(false);
    if (s.kind === 'ok') {
      setResult(s.result);
      setFreshIssues(s.result.data?.draft_issues ?? '');
      onSaved();
    } else if (s.kind === 'outcome') {
      setResult(s.result);
    } else {
      setError(failText(s.kind, '초안 저장', s.kind === 'error' ? s.message : undefined));
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">제안서 초안</CardTitle>
        <CardDescription>
          {it.lock
            ? LOCK_LABELS[it.lock] ?? it.lock
            : !editable && save.why
              ? save.why
              : it.draft_edited_at
                ? `사람이 수정함: ${formatKst(it.draft_edited_at)}${it.draft_edited_by ? ` · ${it.draft_edited_by}` : ''}`
                : '고친 뒤 「저장하고 점검」을 누르면 점검 결과가 바로 표시됩니다.'}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        <Textarea
          value={text}
          rows={16}
          readOnly={!editable}
          aria-label="초안 본문"
          className="font-mono text-sm leading-relaxed"
          onChange={(e) => {
            setText(e.target.value);
            onDirty(e.target.value !== original);
          }}
        />
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-auto text-sm text-muted-foreground">{text.length.toLocaleString('ko-KR')}자</span>
          {dirty && (
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => {
                setText(original);
                onDirty(false);
              }}
            >
              되돌리기
            </Button>
          )}
          <Button disabled={!editable || !dirty || busy} onClick={onSave}>
            {busy ? '저장 중입니다' : '저장하고 점검'}
          </Button>
        </div>
        <div>
          <h3 className="mb-1 text-sm font-semibold">초안 점검 결과</h3>
          <Issues text={freshIssues ?? it.draft_issues} hasDraft={it.draft !== null || freshIssues !== null} />
        </div>
        {error && (
          <Alert variant="destructive" role="alert">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        {result && <OutcomeAlert result={result} title="초안 저장" onReload={onSaved} />}
      </CardContent>
    </Card>
  );
}
