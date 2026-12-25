/**
 * AI(Claude) 호출 비용 상한
 *
 * 가입만 하면 누구나 로그인 토큰을 받을 수 있어서, 클라이언트가 보낸 모델·응답 길이를 그대로
 * Anthropic 에 넘기면 비용에 상한이 없다. 서버에서 다음 세 가지를 강제한다.
 *   1. 모델: 허용 목록 밖이면 기본 모델로 바꾼다(사용 기록에는 실제로 쓴 모델이 남는다)
 *   2. 응답 길이(max_tokens): MAX_TOKENS_CAP 을 넘지 않게 자른다
 *   3. 사용자별 하루 호출 수: DAILY_LIMIT_PER_USER (KST 자정 기준으로 초기화)
 * 분당 제한(RATE_LIMIT_MAX_REQUESTS)은 claude.ts 에 따로 있다.
 */

export const DEFAULT_MODEL = 'claude-sonnet-5-6';
// 이전 기본 모델(claude-sonnet-5-5)은 이미 그 이름을 지정해 보내는 호출이 기본값으로 바뀌지 않도록 남겨 둔다.
export const ALLOWED_MODELS: readonly string[] = ['claude-sonnet-5-6', 'claude-sonnet-5-5', 'claude-haiku-5-5'];
export const MAX_TOKENS_CAP = 2048;
export const DAILY_LIMIT_PER_USER = 50;

const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

/** 허용 목록에 있으면 그대로, 없거나 비었으면 기본 모델 */
export function resolveModel(requested?: string | null): string {
  return requested && ALLOWED_MODELS.includes(requested) ? requested : DEFAULT_MODEL;
}

/** 1 이상 MAX_TOKENS_CAP 이하의 정수로 맞춘다. 값이 없거나 잘못되면 상한값 */
export function clampMaxTokens(requested?: number | null): number {
  if (typeof requested !== 'number' || !Number.isFinite(requested) || requested < 1) return MAX_TOKENS_CAP;
  return Math.min(Math.floor(requested), MAX_TOKENS_CAP);
}

/** KST 날짜 키 (YYYY-MM-DD) */
export function kstDateKey(nowMs: number): string {
  return new Date(nowMs + KST_OFFSET_MS).toISOString().slice(0, 10);
}

/** 다음 KST 자정의 epoch ms */
export function nextKstMidnight(nowMs: number): number {
  const kst = new Date(nowMs + KST_OFFSET_MS);
  const midnightKstAsUtc = Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate() + 1);
  return midnightKstAsUtc - KST_OFFSET_MS;
}

/**
 * 응답 길이 상한(max_tokens)에 걸려 텍스트 없이 끝난 응답인가.
 * thinking 분량도 max_tokens 에 들어가므로, 상한을 thinking 에 다 쓰면 텍스트가 비어 온다.
 * 이때 빈 답변을 성공으로 돌려주지 않고 오류로 알린다.
 */
export function isTruncatedEmpty(text: string, stopReason: string | null | undefined): boolean {
  return stopReason === 'max_tokens' && text.trim() === '';
}

export const TRUNCATED_EMPTY_ERROR_CODE = 'output_truncated';
export const TRUNCATED_EMPTY_MESSAGE =
  '응답이 길이 제한에 걸려 내용 없이 끝났습니다. 질문을 나누거나 짧게 바꿔 다시 시도해 주세요.';
