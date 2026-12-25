

/**
 * 원화를 축약 형식으로 변환 (한국식)
 * @example formatKoreanCurrency(12345678) → "₩1,234만"
 * @example formatKoreanCurrency(123456789) → "₩1억 2,345만"
 */
export function formatKoreanCurrency(value: number): string {
  if (value >= 100_000_000) {
    // 1억 이상
    const eok = Math.floor(value / 100_000_000)
    const man = Math.floor((value % 100_000_000) / 10_000)
    if (man === 0) {
      return `₩${eok}억`
    }
    return `₩${eok}억 ${man.toLocaleString()}만`
  }
  if (value >= 10_000) {
    // 1만 이상
    const man = Math.floor(value / 10_000)
    const remainder = value % 10_000
    if (remainder === 0) {
      return `₩${man.toLocaleString()}만`
    }
    return `₩${man.toLocaleString()}만 ${remainder.toLocaleString()}`
  }
  return `₩${value.toLocaleString()}`
}
