// 계약 사본 대조. 홈페이지 CI 에는 scout-worker 저장소가 없어서 바이트 대조를 항상 할 수는 없다.
// - 항상: 사본 본문의 sha256 을 고정값과 비교한다(홈페이지 쪽 사본만 고친 변경을 잡는다).
// - SCOUT_WORKER_DIR 이 있으면: scout-worker 원본과 본문을 바이트 단위로 비교한다.
// 한계: scout-worker 쪽만 바뀐 변경은 이 저장소 CI 가 잡지 못한다. 실행 시점에는 `contractVersion` 확인이 막는다.
import { test } from "vitest";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const LOCAL = resolve(process.cwd(), "functions/_shared/outsourcing/contract.ts");
/** scout-worker main `src/console/contract.ts` 본문 해시 (2026-12-05 대조) */
const PINNED_SHA256 = "acffc2b0818786a07ca82795d60e9f4d0fa903d51fa61c3c81d35cca4ec12875";

/** 파일 첫머리의 연속된 `//` 주석 줄과 그 뒤 빈 줄을 뗀 본문 */
function contractBody(text: string): string {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  let i = 0;
  while (i < lines.length && /^\s*\/\//.test(lines[i]!)) i++;
  while (i < lines.length && lines[i]!.trim() === "") i++;
  return lines.slice(i).join("\n");
}

const sha = (s: string) => createHash("sha256").update(s).digest("hex");

test("본문 추출 양성 대조군: 계약 본문이 비어 있지 않다", () => {
  const body = contractBody(readFileSync(LOCAL, "utf8"));
  assert.ok(body.startsWith("export const API_VERSION"));
  assert.ok(body.includes("export interface ConsoleApiSurface"));
  assert.ok(body.length > 2000);
});

test("계약 사본 본문이 고정 해시와 같다", () => {
  assert.equal(sha(contractBody(readFileSync(LOCAL, "utf8"))), PINNED_SHA256);
});

test("본문을 한 글자 바꾸면 해시가 달라진다(음성 대조군)", () => {
  const body = contractBody(readFileSync(LOCAL, "utf8"));
  assert.notEqual(sha(body.replace("API_VERSION = 1", "API_VERSION = 2")), PINNED_SHA256);
});

const workerDir = process.env.SCOUT_WORKER_DIR;
test.skipIf(!workerDir)("SCOUT_WORKER_DIR 이 있으면 scout-worker 원본과 본문이 같다", () => {
  const path = resolve(workerDir!, "src/console/contract.ts");
  assert.ok(existsSync(path), `계약 원본이 없다: ${path}`);
  assert.equal(contractBody(readFileSync(path, "utf8")), contractBody(readFileSync(LOCAL, "utf8")));
});
