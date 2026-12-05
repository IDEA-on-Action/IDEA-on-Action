// 접속 기록(주당 접속일 지표). scout-console `src/web/usage.ts` 에서 옮겼다.
// 텔레그램 링크(?via=tg)로 들어오면 link 를 남긴 뒤 주소에서 via 를 지운다. 그 밖의 진입은 KST 하루 첫 화면에서 한 번만 남긴다.
// 브라우저 저장소에는 날짜 하나만 둔다. 건 정보(제목, 본문, 금액)는 저장하지 않는다.

import { recordUsage } from "./api";
import { kstDateKey } from "./time";

const DIRECT_KEY = "ioa.outsourcing.usage.direct";

function readKey(): string | null {
  try {
    return localStorage.getItem(DIRECT_KEY);
  } catch {
    return null;
  }
}
function writeKey(v: string): void {
  try {
    localStorage.setItem(DIRECT_KEY, v);
  } catch {
    // 저장소가 막힌 브라우저에서는 페이지를 열 때마다 한 번 남는다. 화면 동작에는 영향이 없다
  }
}

export async function trackEntry(): Promise<void> {
  const url = new URL(location.href);
  if (url.searchParams.get("via") === "tg") {
    try {
      await recordUsage("link");
    } finally {
      url.searchParams.delete("via");
      history.replaceState(history.state, "", url.pathname + url.search + url.hash);
    }
    return;
  }
  const today = kstDateKey();
  if (readKey() === today) return;
  const r = await recordUsage("direct");
  if (r.kind === "ok") writeKey(today);
}
