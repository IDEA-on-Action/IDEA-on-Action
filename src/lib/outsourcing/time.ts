// scout-console `src/web/time.ts` 에서 옮겼다.
// 시각 표시 (Design Ref: §10.4 - 저장은 UTC, 화면은 KST).
// 워커가 주는 시각은 두 형식이 섞여 있다: ISO(`...Z`)와 D1 의 `YYYY-MM-DD HH:MM:SS`(UTC, 접미사 없음, §5.5).

export function parseUtc(v: string | null | undefined): Date | null {
  if (!v) return null;
  let s = v.trim();
  // D1 형식은 시간대 표시가 없지만 UTC 다. 그대로 Date 에 넣으면 브라우저 현지 시각으로 읽힌다
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(s)) s = s.replace(" ", "T") + "Z";
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

const KST_FMT = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  month: "numeric",
  day: "numeric",
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});

const KST_DATE = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" });

export function formatKst(v: string | null | undefined): string {
  const d = parseUtc(v);
  return d ? `${KST_FMT.format(d)} KST` : "-";
}

/** KST 기준 날짜 키(YYYY-MM-DD). 하루 첫 화면 판정에 쓴다 */
export function kstDateKey(d: Date = new Date()): string {
  return KST_DATE.format(d);
}

/** 추정 마감까지 남은 시간. 마감 정보가 없으면 null */
export function deadlineHint(deadline: string | null, nowIso?: string | null): string | null {
  const d = parseUtc(deadline);
  if (!d) return null;
  const now = parseUtc(nowIso ?? null) ?? new Date();
  const diffH = (d.getTime() - now.getTime()) / 3_600_000;
  if (diffH < 0) return "마감 지남";
  if (diffH < 1) return "1시간 안에 마감";
  if (diffH < 48) return `${Math.floor(diffH)}시간 남음`;
  return `${Math.floor(diffH / 24)}일 남음`;
}

export function formatWon(n: number | null): string {
  if (n == null) return "금액 미정";
  return `${n.toLocaleString("ko-KR")}원`;
}
