// 화면 순수 로직 시험 (Design Ref: §5.4 · §5.5 · §6.1 · G4 · FR-16).
// scout-console `test/web-logic.test.ts` 에서 옮겼다. 컴포넌트가 쓰는 판정(버튼 활성·요청 본문·라벨)만 본다.

import { test } from "vitest";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { STAGE_KEYS } from "@/lib/outsourcing/contract";
import type { Badge, ItemDetail, Lane, RowState, Stage } from "@/lib/outsourcing/contract";
import {
  EMPTY_SHA,
  SITE_ONLY,
  approveBody,
  approveConfirmText,
  buttonStates,
  canRecordResult,
  chunk,
  formatRate,
  isStale,
  outcomeTone,
  parseWon,
  pivotCounts,
  sortAudit,
} from "@/lib/outsourcing/logic";
import type { Caps } from "@/lib/outsourcing/logic";
import {
  AUDIT_SOURCE_LABELS,
  BADGE_LABELS,
  LANE_LABELS,
  LOCK_LABELS,
  REASON_LABELS,
  RESULT_LABELS,
  STAGE_LABELS,
  badgeLabel,
  reasonLabel,
} from "@/lib/outsourcing/labels";

const ALL = new Set([
  "contractVersion", "recordUsage", "listItems", "getItem", "recordStages", "stageCounts", "audit",
  "saveDraft", "regenerate", "setAmount", "approve", "confirm", "cancel",
]);
const CAPS: Caps = { unavailable: false, methods: ALL };
const APPROVED = "2026-10-31 23:10:05";

function row(over: Partial<RowState> = {}): RowState {
  return {
    approved_at: null,
    confirmed_at: null,
    prepared_at: null,
    submit_attempted_at: null,
    applied: 0,
    route: null,
    remote_status: null,
    remote_instance_id: null,
    ...over,
  };
}
type It = Pick<ItemDetail, "writable" | "lock" | "row" | "draft">;
const item = (over: Partial<It> = {}): It => ({ writable: true, lock: null, row: row(), draft: "초안", ...over });

// ---------- 버튼 활성 ----------

test("초안 건(미승인): 저장·재생성·금액·승인 켜짐, 확정·취소 꺼짐", () => {
  const b = buttonStates(item(), CAPS);
  assert.equal(b.saveDraft.enabled, true);
  assert.equal(b.regenerate.enabled, true);
  assert.equal(b.setAmount.enabled, true);
  assert.equal(b.approve.enabled, true);
  assert.equal(b.confirm.enabled, false);
  assert.equal(b.cancel.enabled, false);
});

test("크몽(writable=false): 모든 쓰기 버튼 꺼짐 + 「사이트에서 직접」", () => {
  const b = buttonStates(item({ writable: false, row: row({ approved_at: APPROVED, prepared_at: APPROVED }) }), CAPS);
  for (const k of Object.keys(b) as (keyof typeof b)[]) {
    assert.equal(b[k].enabled, false, k);
    assert.equal(b[k].why, SITE_ONLY, k);
  }
});

test("워커 응답 없음(unavailable): 모든 쓰기 버튼 꺼짐", () => {
  const b = buttonStates(item(), { unavailable: true, methods: ALL });
  assert.ok(Object.values(b).every((s) => !s.enabled));
});

test("구 워커(methods 에 approve 없음): 승인만 꺼지고 이유가 붙는다", () => {
  const methods = new Set([...ALL].filter((m) => m !== "approve"));
  const b = buttonStates(item(), { unavailable: false, methods });
  assert.equal(b.approve.enabled, false);
  assert.match(b.approve.why ?? "", /지원하지 않습니다/);
  assert.equal(b.saveDraft.enabled, true);
});

test("잠긴 초안: 저장·재생성 꺼짐", () => {
  const b = buttonStates(item({ lock: "locked_approved", row: row({ approved_at: APPROVED }) }), CAPS);
  assert.equal(b.saveDraft.enabled, false);
  assert.equal(b.regenerate.enabled, false);
});

test("편집 중(dirty): 승인·재생성 꺼짐(승인은 저장된 초안 해시 기준)", () => {
  const b = buttonStates(item(), CAPS, true);
  assert.equal(b.approve.enabled, false);
  assert.equal(b.regenerate.enabled, false);
  assert.equal(b.saveDraft.enabled, true);
});

test("확정 대기(승인·준비됨·미확정): 확정·취소 켜짐", () => {
  const b = buttonStates(item({ lock: "locked_approved", row: row({ approved_at: APPROVED, prepared_at: APPROVED, route: "local" }) }), CAPS);
  assert.equal(b.confirm.enabled, true);
  assert.equal(b.cancel.enabled, true);
});

test("준비 전 승인 건: 확정 꺼짐, 취소 켜짐", () => {
  const b = buttonStates(item({ row: row({ approved_at: APPROVED }) }), CAPS);
  assert.equal(b.confirm.enabled, false);
  assert.equal(b.cancel.enabled, true);
});

test("이미 확정: 확정 꺼짐", () => {
  const b = buttonStates(item({ row: row({ approved_at: APPROVED, prepared_at: APPROVED, confirmed_at: APPROVED }) }), CAPS);
  assert.equal(b.confirm.enabled, false);
});

test("제출됨·제출 시도됨: 승인·금액 꺼짐", () => {
  for (const r of [row({ applied: 1, approved_at: APPROVED }), row({ submit_attempted_at: APPROVED, approved_at: APPROVED })]) {
    const b = buttonStates(item({ row: r }), CAPS);
    assert.equal(b.approve.enabled, false);
    assert.equal(b.setAmount.enabled, false);
  }
});

test("결과 기록은 제출된 건만", () => {
  assert.equal(canRecordResult({ row: row({ applied: 1 }) }, CAPS).enabled, true);
  assert.equal(canRecordResult({ row: row() }, CAPS).enabled, false);
  assert.equal(canRecordResult({ row: row({ applied: 1 }) }, { unavailable: true, methods: ALL }).enabled, false);
  assert.equal(canRecordResult({ row: row({ applied: 1 }) }, { unavailable: false, methods: new Set(["getItem"]) }).enabled, false);
});

// ---------- 요청 본문 ----------

test("승인 본문: 화면이 본 approved_at 을 그대로, 미승인이면 null", () => {
  assert.deepEqual(approveBody({ draft_sha: "b".repeat(64), row: row() }), { baseDraftSha: "b".repeat(64), seenApprovedAt: null });
  assert.deepEqual(approveBody({ draft_sha: "b".repeat(64), row: row({ approved_at: APPROVED }) }, 3_000_000), {
    baseDraftSha: "b".repeat(64),
    seenApprovedAt: APPROVED,
    won: 3_000_000,
  });
});

test("승인 본문: 초안이 없으면 sha256('') 을 기준 해시로", async () => {
  assert.equal(approveBody({ draft_sha: null, row: row() }).baseDraftSha, EMPTY_SHA);
  const h = Buffer.from(await crypto.subtle.digest("SHA-256", new Uint8Array())).toString("hex");
  assert.equal(EMPTY_SHA, h);
});

test("금액 입력 해석", () => {
  assert.equal(parseWon("3,000,000"), 3_000_000);
  assert.equal(parseWon("300만"), 3_000_000);
  assert.equal(parseWon("300만원"), 3_000_000);
  assert.equal(parseWon("1.5억"), 150_000_000);
  assert.equal(parseWon(" 2500000 원"), 2_500_000);
  for (const bad of ["", "0", "-5", "abc", "3백만", "1e6"]) assert.equal(parseWon(bad), null, bad);
});

test("승인 확인 문구에 금액과 유예가 들어간다", () => {
  const t = approveConfirmText({ title: "앱 개발", amount: null }, 3_000_000);
  assert.match(t, /앱 개발/);
  assert.match(t, /3,000,000원/);
  assert.match(t, /180초/);
});

test("chunk 는 50건씩 자른다", () => {
  const parts = chunk(Array.from({ length: 120 }, (_, i) => i));
  assert.deepEqual(parts.map((p) => p.length), [50, 50, 20]);
});

// ---------- 표·이력 ----------

test("전환율: null 은 「-」, 비율은 퍼센트", () => {
  assert.equal(formatRate(null), "-");
  assert.equal(formatRate(0.5), "50%");
  assert.equal(formatRate(0.034), "3.4%");
  assert.equal(formatRate(0), "0.0%");
});

test("건수 표 피벗: (기간, 채널) 행 × 단계 열, 최근 기간이 위", () => {
  const p = pivotCounts(
    [
      { bucket: "2026-10-19", channel: "wishket", stage: "applied", n: 3 },
      { bucket: "2026-10-26", channel: "wishket", stage: "viewed", n: 2 },
      { bucket: "2026-10-26", channel: "wishket", stage: "applied", n: 5 },
      { bucket: "2026-10-26", channel: "kmong", stage: "weird", n: 1 },
    ],
    ["applied", "viewed"],
  );
  assert.deepEqual(p.columns, ["applied", "viewed", "weird"]);
  assert.deepEqual(p.rows.map((r) => [r.bucket, r.channel, r.total]), [
    ["2026-10-26", "kmong", 1],
    ["2026-10-26", "wishket", 7],
    ["2026-10-19", "wishket", 3],
  ]);
});

test("통합 이력 정렬: ISO 와 D1 시각이 섞여도 최근 것이 위", () => {
  const list = sortAudit([
    { at: "2026-10-30 01:00:00", source: "telegram", action: "a", actor: null, outcome: null, reason: null, detail: null },
    { at: "2026-10-30T02:00:00.000Z", source: "admin", action: "b", actor: null, outcome: null, reason: null, detail: null },
    { at: "2026-10-30 03:00:00", source: "console", action: "c", actor: null, outcome: null, reason: null, detail: null },
  ]);
  assert.deepEqual(list.map((e) => e.action), ["c", "b", "a"]);
});

test("outcome 색조와 stale 판정", () => {
  assert.equal(outcomeTone("ok"), "ok");
  assert.equal(outcomeTone("accepted"), "ok");
  assert.equal(outcomeTone("rejected"), "warn");
  assert.equal(outcomeTone("unknown"), "error");
  assert.equal(isStale("stale_view"), true);
  assert.equal(isStale("stale_base"), true);
  assert.equal(isStale("race_lost"), false);
});

// ---------- 라벨 ----------

test("레인·단계·배지·결과 단계·잠금·출처에 한국어 라벨이 빠짐없이 있다", () => {
  const lanes: Lane[] = ["L1", "L2", "L3", "L4", "L5", "L6", "L7", "L8"];
  const stages: Stage[] = ["result", "applied", "submitting", "submit_unknown", "approved_open", "approved_closed", "draft", "collected"];
  const badges: Badge[] = [
    "batch_wait", "remote_running", "grace_submitting", "confirm_wait", "confirmed_local", "local_preparing",
    "answers_wait", "amount_wait", "draft_wait", "failed_stopped", "reapply_needed", "dry_run_done", "prep_wait",
  ];
  const hangul = /[가-힣]/;
  for (const l of lanes) assert.match(LANE_LABELS[l], hangul, l);
  for (const s of stages) assert.match(STAGE_LABELS[s], hangul, s);
  for (const b of badges) assert.match(BADGE_LABELS[b], hangul, b);
  for (const k of STAGE_KEYS) assert.match(RESULT_LABELS[k], hangul, k);
  for (const k of ["locked_approved", "locked_live", "locked_attempted", "locked_applied", "locked_regenerating"] as const) assert.match(LOCK_LABELS[k], hangul, k);
  for (const k of ["console", "telegram", "admin"]) assert.match(AUDIT_SOURCE_LABELS[k]!, hangul, k);
});

test("답변 대기 배지는 answers_draft 로 작성·확인을 가른다(§5.5)", () => {
  assert.equal(badgeLabel("answers_wait", { answers_draft: "초안" }), "답변 대기(답변 확인)");
  assert.equal(badgeLabel("answers_wait", { answers_draft: null }), "답변 대기(답변 작성)");
  assert.equal(badgeLabel("answers_wait"), "답변 대기");
});

test("모르는 사유 코드는 코드를 괄호에 담고, 프로토타입 이름에 걸리지 않는다", () => {
  assert.equal(reasonLabel("toString"), "처리하지 못했습니다(toString).");
  assert.equal(reasonLabel("brand_new"), "처리하지 못했습니다(brand_new).");
});

// 워커 사본에서 사유 코드를 뽑아 라벨이 모두 있는지 본다. 워커가 사유를 더하면 이 시험이 빨개진다.
// 홈페이지 CI 에는 scout-worker 저장소가 없으므로 SCOUT_WORKER_DIR 이 있을 때만 돈다.
const WORKER = process.env.SCOUT_WORKER_DIR ?? "";

export function workerReasonCodes(dir: string): Set<string> {
  const read = (p: string) => {
    const f = resolve(dir, p);
    if (!existsSync(f)) throw new Error(`워커 파일이 없다: ${f}`);
    return readFileSync(f, "utf8");
  };
  const w = read("src/console/writes.ts");
  const c = read("src/console-api.ts");
  const a = read("src/core/approval.ts");
  const k = read("src/console/contract.ts");
  const lit = (s: string) => [...s.matchAll(/"([a-z][a-z_]*)"/g)].map((m) => m[1]!);
  const set = new Set<string>();
  for (const m of w.matchAll(/out\("\w+", "([a-z_]+)"/g)) set.add(m[1]!);
  for (const m of w.matchAll(/reason: [^\n]*/g)) lit(m[0]).forEach((x) => set.add(x));
  for (const m of w.matchAll(/"(locked_[a-z]+)"/g)) set.add(m[1]!);
  for (const m of c.matchAll(/rejected(?:<[^>]*>)?\(([^;]*?)\)[;,]/g)) lit(m[1]!).forEach((x) => set.add(x));
  for (const m of c.matchAll(/reason: "([a-z_]+)"/g)) set.add(m[1]!);
  const i = a.indexOf("export type CoreReason");
  if (i < 0) throw new Error("CoreReason 을 찾지 못했다");
  lit(a.slice(i, a.indexOf(";", i))).forEach((x) => set.add(x));
  const j = k.indexOf("export interface RecordStagesData");
  lit(k.slice(j, k.indexOf("}", k.indexOf("reason:", j)))).forEach((x) => set.add(x));
  // `r.invalid === "empty"` 비교 리터럴은 사유가 아니다
  set.delete("empty");
  return set;
}

test.skipIf(!WORKER)("워커가 돌려줄 수 있는 사유 코드마다 한국어 라벨이 있다", () => {
  const codes = workerReasonCodes(WORKER);
  // 양성 대조군: 추출이 실제로 일했는지(대표 코드가 잡혔는지)
  for (const must of ["stale_view", "race_lost", "forbidden", "not_submitted", "locked_live", "needs_edit_choice", "empty_entries"]) {
    assert.ok(codes.has(must), `추출 누락: ${must}`);
  }
  assert.ok(codes.size >= 40, `추출 건수가 너무 적다: ${codes.size}`);
  const missing = [...codes].filter((c) => !Object.hasOwn(REASON_LABELS, c));
  assert.deepEqual(missing, [], `라벨 없는 사유: ${missing.join(", ")}`);
});
