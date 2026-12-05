// scout-worker ConsoleApi 계약 (scout-console SCON-SPEC 설계 §4.1·§4.2·§5.5).
// scout-worker `src/console/contract.ts` 와 본문이 같은 사본이다(scout-console `src/shared/contract.ts` 가 둘째 사본).
// tests/unit/functions/outsourcing/contract-drift.test.ts 가 본문 해시를 고정한다. 계약이 바뀌면 세 저장소를 함께 고친다.

export const API_VERSION = 1 as const;

/** 단계(설계 §5.5). 위에서부터 처음 맞는 것 */
export type Stage = "result" | "applied" | "submitting" | "submit_unknown" | "approved_open" | "approved_closed" | "draft" | "collected";

/** 단계 4(승인) 하위 배지(설계 §5.5 표). 단계 4 밖에서는 null */
export type Badge =
  | "batch_wait"
  | "remote_running"
  | "grace_submitting"
  | "confirm_wait"
  | "confirmed_local"
  | "local_preparing"
  | "answers_wait"
  | "amount_wait"
  | "draft_wait"
  | "failed_stopped"
  | "reapply_needed"
  | "dry_run_done"
  | "prep_wait";

/** 조치 필요 레인(설계 §5.5). L1~L8 */
export type Lane = "L1" | "L2" | "L3" | "L4" | "L5" | "L6" | "L7" | "L8";

export type StageKey = "viewed" | "meeting" | "negotiating" | "lost" | "in_progress" | "done" | "no_response";
export const STAGE_KEYS: readonly StageKey[] = ["viewed", "meeting", "negotiating", "lost", "in_progress", "done", "no_response"];
export type StageSource = "manual" | "auto" | "observed";

export type Outcome = "ok" | "accepted" | "deferred" | "rejected" | "unknown" | "error";

export interface Actor {
  email: string;
  reqId: string;
  via?: "link" | "direct";
}

export interface RowState {
  approved_at: string | null;
  confirmed_at: string | null;
  prepared_at: string | null;
  submit_attempted_at: string | null;
  applied: 0 | 1;
  route: string | null;
  remote_status: string | null;
  remote_instance_id: string | null;
}

export interface Result<T = undefined> {
  api_version: typeof API_VERSION;
  outcome: Outcome;
  reason?: string;
  message?: string;
  messages?: string[];
  next?: string | null;
  gid?: string;
  row?: RowState;
  data?: T;
}

export interface ItemCard {
  gid: string;
  channel: "wishket" | "kmong" | string;
  title: string;
  url: string;
  grade: string;
  total: number;
  amount: number | null;
  stage: Stage;
  badge: Badge | null;
  lanes: Lane[];
  /** 추정 마감(UTC ISO). 해석할 수 없으면 null */
  deadline: string | null;
  /** 단계 「결과」 의 유효 단계 라벨 */
  result: StageKey | null;
  applied_at: string | null;
  seen_at: string | null;
  /** 콘솔 쓰기 가능 채널인가(FR-16: 위시켓만) */
  writable: boolean;
}

export interface ItemDetail extends ItemCard {
  draft: string | null;
  draft_issues: string | null;
  draft_sha: string | null;
  draft_edited_by: string | null;
  draft_edited_at: string | null;
  questions: string | null;
  answers: string | null;
  answers_draft: string | null;
  /** 잠금 사유(쓰기 불가 이유). 잠기지 않았으면 null */
  lock: "locked_approved" | "locked_live" | "locked_attempted" | "locked_applied" | "locked_regenerating" | null;
  row: RowState;
  stages: { stage: StageKey; source: StageSource; observed_at: string; actor: string | null; note: string | null }[];
}

export interface ListFilter {
  view: "action" | "board";
  channel?: string;
  grade?: string;
  minScore?: number;
  stage?: Stage;
  lane?: Lane;
  cursor?: string;
  limit?: number;
}

export interface ListData {
  items: ItemCard[];
  nextCursor: string | null;
  laneCounts: Record<Lane, number>;
  stageCounts: Record<Stage, number>;
  /** 계산 기준 시각(UTC ISO) */
  now: string;
}

export interface StageEntry {
  gid: string;
  stage: StageKey;
  observedAt?: string;
  note?: string;
}
export interface RecordStagesData {
  written: number;
  rejected: { gid: string; reason: "not_found" | "not_submitted" | "bad_stage" }[];
}

export interface CountsQuery {
  period: "week" | "month";
  channel?: string;
  from?: string;
  to?: string;
}
export interface CountsData {
  rows: { bucket: string; channel: string; stage: string; n: number }[];
  conversion: { from: string; to: string; rate: number | null }[];
}

export interface AuditEntry {
  at: string;
  source: "console" | "telegram" | "admin";
  action: string;
  actor: string | null;
  outcome: string | null;
  reason: string | null;
  detail: string | null;
}

/** ConsoleApi RPC 표면(설계 §4.1). 콘솔 Worker 는 이 메서드만 부른다 */
export interface ConsoleApiSurface {
  contractVersion(): Promise<{ api_version: typeof API_VERSION; methods: string[] }>;
  recordUsage(actor: Actor, via: "link" | "direct"): Promise<Result>;
  listItems(actor: Actor, filter: ListFilter): Promise<Result<ListData>>;
  getItem(actor: Actor, gid: string): Promise<Result<ItemDetail>>;
  recordStages(actor: Actor, entries: StageEntry[]): Promise<Result<RecordStagesData>>;
  stageCounts(actor: Actor, q: CountsQuery): Promise<Result<CountsData>>;
  audit(actor: Actor, gid: string): Promise<Result<AuditEntry[]>>;
  saveDraft(actor: Actor, gid: string, body: string, baseHash: string): Promise<Result<{ draft_sha: string; draft_issues: string }>>;
  regenerate(actor: Actor, gid: string): Promise<Result>;
  setAmount(actor: Actor, gid: string, won: number): Promise<Result>;
  approve(actor: Actor, gid: string, opts: { baseDraftSha: string; seenApprovedAt: string | null; won?: number }): Promise<Result>;
  confirm(actor: Actor, gid: string, opts: { seenApprovedAt: string }): Promise<Result>;
  cancel(actor: Actor, gid: string, opts: { seenApprovedAt: string }): Promise<Result>;
}
