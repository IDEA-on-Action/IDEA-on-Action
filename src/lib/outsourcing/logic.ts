// 화면의 순수 판정 로직. DOM 과 React 를 쓰지 않는다(scout-console `src/web/logic.ts` 에서 옮김).
// Design Ref: §5.4 「상세」 · §6.1 · FR-16. 버튼 활성은 사용성 판정일 뿐이고 안전 가드는 워커에 있다(§1.1).
// 여기서 켠 버튼이 워커에서 거절되는 것은 정상이다. 반대로 여기서 꺼야 하는 경우만 엄격하게 본다:
// 크몽(쓰기 불가 채널) · 워커가 그 메서드를 알리지 않음 · 저장 안 한 편집이 있음.

import type { AuditEntry, ItemDetail, Outcome, RowState } from "./contract";
import { formatWon, parseUtc } from "./time";

/** sha256("") - 초안이 없는 건의 기준 해시. 워커는 sha256Hex(draft ?? "") 와 대조한다(writes.ts) */
export const EMPTY_SHA = "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855";

export interface Caps {
  /** 워커 응답 없음(502) 또는 아직 확인 전 */
  unavailable: boolean;
  /** contractVersion().methods */
  methods: ReadonlySet<string>;
}

export type ActionKey = "saveDraft" | "regenerate" | "setAmount" | "approve" | "confirm" | "cancel";

export interface ButtonState {
  enabled: boolean;
  /** 꺼진 이유(사람이 읽는 문구). 켜졌으면 null */
  why: string | null;
}

const on: ButtonState = { enabled: true, why: null };
const off = (why: string): ButtonState => ({ enabled: false, why });

export const SITE_ONLY = "사이트에서 직접 처리해 주세요(이 화면은 보기 전용).";

/**
 * 쓰기 버튼 활성 판정. 위에서부터 처음 맞는 이유로 끈다.
 * dirty: 초안 편집기에 저장하지 않은 변경이 있는가. 승인은 저장된 초안의 해시로 대조되므로 편집 중에는 끈다.
 */
export function buttonStates(item: Pick<ItemDetail, "writable" | "lock" | "row" | "draft">, caps: Caps, dirty = false): Record<ActionKey, ButtonState> {
  const common = (m: string): ButtonState | null => {
    if (!item.writable) return off(SITE_ONLY);
    if (caps.unavailable) return off("워커 응답이 없어 쓰기를 막았습니다.");
    if (!caps.methods.has(m)) return off("연결된 워커가 이 기능을 아직 지원하지 않습니다.");
    return null;
  };
  const r: RowState = item.row;
  const submitted = r.applied === 1;
  const attempted = r.submit_attempted_at !== null;
  const approved = r.approved_at !== null;

  const pick = (m: ActionKey, rest: () => ButtonState): ButtonState => common(m) ?? rest();

  return {
    saveDraft: pick("saveDraft", () => (item.lock ? off("잠긴 초안입니다.") : on)),
    regenerate: pick("regenerate", () => (item.lock ? off("잠긴 초안입니다.") : dirty ? off("편집 중인 초안을 먼저 저장하거나 되돌려 주세요.") : on)),
    setAmount: pick("setAmount", () => (submitted ? off("이미 제출된 건입니다.") : attempted ? off("제출을 시도한 건입니다.") : on)),
    approve: pick("approve", () => {
      if (submitted) return off("이미 제출된 건입니다.");
      if (attempted) return off("제출을 시도한 건입니다.");
      if (dirty) return off("편집 중인 초안을 먼저 저장해 주세요(승인은 저장된 초안 기준).");
      return on;
    }),
    confirm: pick("confirm", () => {
      if (!approved) return off("승인되지 않은 건입니다.");
      if (submitted) return off("이미 제출된 건입니다.");
      if (r.confirmed_at !== null) return off("이미 확정했습니다.");
      if (r.prepared_at === null) return off("준비가 끝나야 확정할 수 있습니다.");
      return on;
    }),
    cancel: pick("cancel", () => {
      if (!approved) return off("승인되지 않은 건입니다.");
      if (submitted) return off("이미 제출된 건입니다.");
      return on;
    }),
  };
}

/** 결과 기록은 제출된 건(applied=1)만 받는다(워커 recordStages 의 not_submitted 와 같은 기준) */
export function canRecordResult(item: Pick<ItemDetail, "row">, caps: Caps): ButtonState {
  if (caps.unavailable) return off("워커 응답이 없어 쓰기를 막았습니다.");
  if (!caps.methods.has("recordStages")) return off("연결된 워커가 이 기능을 아직 지원하지 않습니다.");
  if (item.row.applied !== 1) return off("제출된 건만 결과를 기록할 수 있습니다.");
  return on;
}

/** 승인 요청 본문. seenApprovedAt 은 화면이 본 approved_at 을 그대로(미승인이면 null) 넘긴다(G4) */
export function approveBody(item: Pick<ItemDetail, "draft_sha" | "row">, won?: number): { baseDraftSha: string; seenApprovedAt: string | null; won?: number } {
  const body: { baseDraftSha: string; seenApprovedAt: string | null; won?: number } = {
    baseDraftSha: item.draft_sha ?? EMPTY_SHA,
    seenApprovedAt: item.row.approved_at,
  };
  if (won !== undefined) body.won = won;
  return body;
}

/** 금액 입력 해석. 「3,000,000」·「300만」·「300만원」 을 받는다. 해석할 수 없거나 0 이하면 null */
export function parseWon(input: string): number | null {
  const s = input.replace(/[\s,원]/g, "");
  if (!s) return null;
  const m = /^(\d+(?:\.\d+)?)(만|억)?$/.exec(s);
  if (!m) return null;
  const unit = m[2] === "억" ? 100_000_000 : m[2] === "만" ? 10_000 : 1;
  const n = Math.round(Number(m[1]) * unit);
  return Number.isSafeInteger(n) && n > 0 ? n : null;
}

/** 거절 사유 중 「다시 읽기」 로 풀리는 것(G4 기준값 불일치) */
export function isStale(reason: string | undefined | null): boolean {
  return reason === "stale_view" || reason === "stale_base";
}

/** 전환율 표시. 앞 단계가 0이라 계산할 수 없으면(null) 「-」 */
export function formatRate(rate: number | null): string {
  if (rate === null || !Number.isFinite(rate)) return "-";
  return `${(rate * 100).toFixed(rate * 100 >= 10 ? 0 : 1)}%`;
}

export interface CountsRow {
  bucket: string;
  channel: string;
  stage: string;
  n: number;
}

export interface PivotRow {
  bucket: string;
  channel: string;
  cells: Record<string, number>;
  total: number;
}

/** 건수 표: (기간, 채널) 행 × 단계 열. 단계 열 순서는 호출자가 준다. 모르는 단계는 끝에 붙인다 */
export function pivotCounts(rows: CountsRow[], stageOrder: readonly string[]): { columns: string[]; rows: PivotRow[] } {
  const extra = [...new Set(rows.map((r) => r.stage))].filter((s) => !stageOrder.includes(s)).sort();
  const columns = [...stageOrder, ...extra];
  const map = new Map<string, PivotRow>();
  for (const r of rows) {
    const key = `${r.bucket}\u0000${r.channel}`;
    const row = map.get(key) ?? { bucket: r.bucket, channel: r.channel, cells: {}, total: 0 };
    row.cells[r.stage] = (row.cells[r.stage] ?? 0) + r.n;
    row.total += r.n;
    map.set(key, row);
  }
  const out = [...map.values()].sort((a, b) => (a.bucket === b.bucket ? a.channel.localeCompare(b.channel) : b.bucket.localeCompare(a.bucket)));
  return { columns, rows: out };
}

/** 50건씩 나눈다(워커 recordStages 상한) */
export function chunk<T>(list: readonly T[], size = 50): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}

/** outcome 이 성공 쪽인가(ok·accepted). deferred 는 다음 동작이 필요해 경고로 본다 */
export function outcomeTone(o: Outcome): "ok" | "warn" | "error" {
  if (o === "ok" || o === "accepted") return "ok";
  if (o === "deferred" || o === "rejected") return "warn";
  return "error";
}

/** 승인 확인 대화상자 문구. 승인은 비가역이라 금액과 유예를 함께 보인다 */
export function approveConfirmText(it: Pick<ItemDetail, "title" | "amount">, won: number | null): string {
  const amount = won ?? it.amount;
  return [
    `「${it.title}」 건을 승인할까요?`,
    `금액: ${formatWon(amount)}`,
    "승인하면 위시켓은 180초 유예 뒤 실제로 제출됩니다. 유예 중에는 「취소」할 수 있습니다.",
  ].join("\n");
}

/** 쓰기 요청이 계약 응답을 받지 못했을 때 보일 문구. 결과를 추정하지 않는다 */
export function failText(kind: "unavailable" | "auth" | "error", what: string, message?: string): string {
  if (kind === "unavailable") return `워커 응답 없음: ${what} 요청의 결과를 알 수 없습니다. 새로고침해서 상태를 확인해 주세요.`;
  if (kind === "auth") return "접근 권한을 확인하지 못했습니다. 페이지를 새로 열어 다시 로그인해 주세요.";
  return message ?? "요청이 실패했습니다.";
}

/** 최근 것이 위. 시각 형식이 섞여 있어(ISO·D1) 문자열 비교 대신 해석한 값으로 정렬한다 */
export function sortAudit(list: readonly AuditEntry[]): AuditEntry[] {
  const t = (s: string) => parseUtc(s)?.getTime() ?? 0;
  return [...list].sort((a, b) => t(b.at) - t(a.at));
}

