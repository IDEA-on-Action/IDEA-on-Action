// scout-console `src/web/labels.ts` 에서 옮겼다(문체만 홈페이지 관리자에 맞춤).
// 사람이 읽는 한국어 라벨 (Design Ref: §5.5 표의 이름, prd §5 M4 결과 단계 이름).
// 코드 값(snake_case)은 화면에 그대로 내보내지 않는다(§10.1).

import type { Badge, Lane, Stage, StageKey, StageSource, ItemDetail } from "./contract";

export const LANE_ORDER: readonly Lane[] = ["L1", "L2", "L3", "L4", "L5", "L6", "L7", "L8"];

export const LANE_LABELS: Record<Lane, string> = {
  L1: "확정 대기",
  L2: "답변 대기",
  L3: "금액·재지원·초안 대기",
  L4: "실패/멈춤/만료",
  L5: "초안 점검 실패",
  L6: "제출 여부 불명",
  L7: "마감 임박",
  L8: "결과 미기록",
};

/** 보드 열 순서. 진행 방향(수집 → 결과)으로 둔다. 4b 는 회색 「정리 필요」 묶음(사용자 결정 2026-10-29) */
export const STAGE_ORDER: readonly Stage[] = [
  "collected",
  "draft",
  "approved_open",
  "submitting",
  "submit_unknown",
  "applied",
  "result",
  "approved_closed",
];

export const STAGE_LABELS: Record<Stage, string> = {
  result: "결과",
  applied: "제출",
  submitting: "제출 중",
  submit_unknown: "제출 여부 불명",
  approved_open: "승인",
  approved_closed: "정리 필요(마감 지난 승인)",
  draft: "초안",
  collected: "수집",
};

export const BADGE_LABELS: Record<Badge, string> = {
  batch_wait: "일괄 차례 대기",
  remote_running: "원격 진행",
  grace_submitting: "유예·제출 중",
  confirm_wait: "확정 대기",
  confirmed_local: "확정됨(로컬 제출 대기)",
  local_preparing: "로컬 준비 중",
  answers_wait: "답변 대기",
  amount_wait: "금액 대기",
  draft_wait: "초안 대기",
  failed_stopped: "실패/멈춤/만료",
  reapply_needed: "다시 지원 필요",
  dry_run_done: "시험 끝",
  prep_wait: "준비 대기",
};

/** 답변 대기는 answers_draft 유무로 「작성」·「확인」 을 가른다(§5.5). 카드에는 그 칸이 없어 상세에서만 가른다 */
export function badgeLabel(badge: Badge | null, detail?: Pick<ItemDetail, "answers_draft"> | null): string | null {
  if (!badge) return null;
  if (badge === "answers_wait" && detail) return detail.answers_draft ? "답변 대기(답변 확인)" : "답변 대기(답변 작성)";
  return BADGE_LABELS[badge] ?? badge;
}

export const RESULT_LABELS: Record<StageKey, string> = {
  viewed: "열람",
  meeting: "미팅 예정",
  negotiating: "계약 논의",
  lost: "계약 실패",
  in_progress: "진행",
  done: "완료",
  no_response: "무응답",
};

export const SOURCE_LABELS: Record<StageSource, string> = {
  manual: "사람",
  auto: "자동",
  observed: "관측",
};

export const LOCK_LABELS: Record<NonNullable<ItemDetail["lock"]>, string> = {
  locked_approved: "승인된 건이라 초안을 고칠 수 없습니다",
  locked_live: "원격 제출이 진행 중이라 초안을 고칠 수 없습니다",
  locked_attempted: "제출을 시도한 건이라 초안을 고칠 수 없습니다",
  locked_applied: "이미 제출된 건입니다",
  locked_regenerating: "초안을 다시 만드는 중입니다",
};

const CHANNEL_LABELS: Record<string, string> = {
  wishket: "위시켓",
  kmong: "크몽",
  wanted: "원티드긱스",
  upwork: "Upwork",
  toptal: "Toptal",
};

export function channelLabel(ch: string): string {
  return CHANNEL_LABELS[ch] ?? ch;
}

/**
 * 거절·결과 사유 코드 → 한국어 문구 (Design Ref: §6.1 · §4.3 CoreReason · 워커 writes.ts·stages.ts·console-api.ts).
 * 워커가 message 를 함께 주면 화면은 그 문구를 우선한다. 이 표는 message 가 없을 때와 사유 표시줄에 쓴다.
 */
export const REASON_LABELS: Record<string, string> = {
  // 공통 전처리
  forbidden: "이 계정은 이 화면을 쓸 수 없습니다(소유자 이메일 불일치).",
  not_found: "해당 건을 찾을 수 없습니다.",
  console_write_disabled: "웹 화면 쓰기가 꺼져 있습니다(관리자 스위치).",
  channel_console_off: "이 채널은 이 화면에서 쓸 수 없습니다. 사이트에서 직접 처리해 주세요.",
  internal: "워커 내부 오류가 났습니다.",
  exception: "처리 중 오류가 났습니다. 아래 행 상태로 결과를 확인해 주세요.",
  audit_intent_failed: "감사 기록을 쓰지 못해 진행하지 않았습니다.",
  usage_write_failed: "접속 기록을 남기지 못했습니다.",
  // 기준값 대조(G4)
  stale_view: "화면을 연 뒤 바뀌었습니다. 다시 읽어 주세요.",
  stale_base: "화면을 연 뒤 바뀌었습니다. 다시 읽어 주세요.",
  race_lost: "그 사이 다른 승인·제출이 들어와 다시 쓰지 않았습니다. 상태를 확인한 뒤 다시 시도해 주세요.",
  // 초안 잠금
  locked_approved: "승인된 건이라 초안을 고칠 수 없습니다.",
  locked_live: "원격 제출이 진행 중이라 초안을 고칠 수 없습니다.",
  locked_attempted: "제출을 시도한 건이라 초안을 고칠 수 없습니다.",
  locked_applied: "이미 제출된 건입니다.",
  locked_regenerating: "초안을 다시 만드는 중입니다.",
  empty_body: "초안이 비어 있습니다.",
  too_long: "초안이 너무 깁니다(20,000자 이하).",
  // 승인 코어(CoreReason)
  already_applied: "이미 제출된 건입니다.",
  submit_attempted: "제출을 시도한 건이라 다시 승인할 수 없습니다.",
  channel_no_local: "이 채널은 PC 제출 경로가 없어 승인하지 않았습니다.",
  remote_live: "원격 제출이 이미 진행 중입니다.",
  regen_started: "초안을 다시 만들기 시작했습니다.",
  regen_busy: "초안을 이미 다시 만드는 중입니다.",
  regen_start_failed: "초안 재생성을 시작하지 못했습니다.",
  amount_pending: "금액이 정해지지 않았습니다. 금액을 먼저 정해 주세요.",
  amount_set: "금액을 기록했습니다.",
  amount_invalid: "금액이 올바르지 않습니다(1원 이상의 정수).",
  amount_locked: "지금은 금액을 바꿀 수 없습니다.",
  remote_started: "원격 제출을 시작했습니다(유예 뒤 제출).",
  remote_busy: "원격 제출 자리가 차 있습니다. 잠시 뒤 다시 시도해 주세요.",
  remote_start_failed_local: "원격 시작에 실패해 PC 제출로 넘겼습니다.",
  remote_start_failed_no_local: "원격 시작에 실패했고 PC 경로도 없습니다. 취소를 검토해 주세요.",
  local_assigned: "PC 에이전트 제출로 배정했습니다.",
  not_approved: "승인되지 않은 건입니다.",
  not_prepared: "아직 준비가 끝나지 않았습니다.",
  confirm_sent: "확정을 보냈습니다.",
  confirm_no_instance: "확정할 원격 인스턴스가 없습니다.",
  cancelled: "취소했습니다.",
  needs_edit_choice: "사람이 고친 초안이 있습니다. 초안을 그대로 쓸지 다시 만들지 정해 주세요.",
  // 결과 기록·건수 표
  not_submitted: "제출되지 않은 건이라 결과를 기록할 수 없습니다.",
  bad_stage: "결과 단계 값이 올바르지 않습니다.",
  empty_entries: "기록할 건을 고르지 않았습니다.",
  too_many_entries: "한 번에 50건까지 기록할 수 있습니다.",
  bad_period: "기간 값이 올바르지 않습니다.",
};

export function reasonLabel(reason: string | undefined | null): string {
  if (!reason) return "워커가 요청을 거절했습니다.";
  // 프로토타입 체인(toString 등)을 타지 않게 자기 속성만 본다
  return Object.prototype.hasOwnProperty.call(REASON_LABELS, reason) ? REASON_LABELS[reason]! : `처리하지 못했습니다(${reason}).`;
}

export const OUTCOME_LABELS: Record<string, string> = {
  ok: "완료",
  accepted: "접수됨",
  deferred: "보류(다음 동작 필요)",
  rejected: "거절",
  unknown: "결과 불명",
  error: "오류",
};

export const NEXT_LABELS: Record<string, string> = {
  confirm: "다음: 준비가 끝나면 「확정」 을 눌러 주세요.",
  cancel: "다음: 필요하면 「취소」 해 주세요.",
  set_amount: "다음: 금액을 정해 주세요.",
  edit_or_regen: "다음: 초안을 고치거나 다시 만들어 주세요.",
  check_site: "다음: 사이트에서 상태를 확인해 주세요.",
};

export const AUDIT_SOURCE_LABELS: Record<string, string> = {
  console: "웹 화면",
  telegram: "텔레그램",
  admin: "관리·원격",
};

/** 행 상태(RowState) 칸 이름. outcome unknown 일 때 응답의 row 를 표로 보일 때 쓴다 */
export const ROW_LABELS: Record<string, string> = {
  approved_at: "승인 시각",
  confirmed_at: "확정 시각",
  prepared_at: "준비 시각",
  submit_attempted_at: "제출 시도 시각",
  applied: "제출됨",
  route: "경로",
  remote_status: "원격 상태",
  remote_instance_id: "원격 인스턴스",
};

/** 건수 표의 단계 열 순서(워커 stages.ts FUNNEL + 끝 상태 2개) */
export const COUNT_STAGES: readonly string[] = ["applied", "viewed", "meeting", "negotiating", "in_progress", "done", "lost", "no_response"];

export function countStageLabel(s: string): string {
  if (s === "applied") return "제출(기록 없음)";
  return (RESULT_LABELS as Record<string, string>)[s] ?? s;
}
