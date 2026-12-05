/**
 * 다국어 주소 체계
 *
 * 주소가 언어를 정한다. 기본 언어(한국어)는 접두 없이 기존 주소를 그대로 쓰고,
 * 그 밖의 언어는 `/<언어 코드>` 접두 아래에 둔다(예: `/en/services`).
 *
 * 이 파일은 브라우저 API 와 경로 별칭(`@/`)을 쓰지 않는다.
 * 사이트맵 생성 스크립트(scripts/deploy/generate-sitemap.ts)가 같은 규칙을 가져다 쓴다.
 *
 * 언어를 추가하는 절차:
 * 1. SUPPORTED_LOCALES 와 LOCALE_META 에 언어를 더한다.
 * 2. src/locales/<언어 코드>/ 에 번역 파일을 두고 src/lib/i18n.ts 의 resources 에 잇는다.
 * 3. 번역을 마친 경로를 TRANSLATED_PATHS 에 더한다.
 */

export const SITE_URL = "https://www.ideaonaction.ai";

/** 지원 언어. 순서가 언어 전환 메뉴의 순서다. */
export const SUPPORTED_LOCALES = ["ko", "en"] as const;

export type Locale = (typeof SUPPORTED_LOCALES)[number];

/** 접두 없이 제공하는 기본 언어 */
export const DEFAULT_LOCALE: Locale = "ko";

interface LocaleMeta {
  /** 언어 전환 메뉴에 그 언어로 적는 이름 */
  label: string;
  /** hreflang 과 `<html lang>` 에 쓰는 값 */
  hreflang: string;
  /** og:locale 에 쓰는 값 */
  ogLocale: string;
}

export const LOCALE_META: Record<Locale, LocaleMeta> = {
  ko: { label: "한국어", hreflang: "ko", ogLocale: "ko_KR" },
  en: { label: "English", hreflang: "en", ogLocale: "en_US" },
};

/**
 * 번역을 마친 경로 목록(언어 접두를 뺀 경로).
 *
 * 여기에 있는 경로만 hreflang 과 사이트맵 대체 주소를 내보내고 검색에 노출한다.
 * 목록에 없는 경로의 비기본 언어 주소는 본문이 아직 한국어이므로 noindex 로 둔다.
 * 끝이 `/*` 인 항목은 그 아래 경로 전체를 뜻한다.
 */
export const TRANSLATED_PATHS: readonly string[] = [
  "/",
  "/services",
  "/services/fde-platform",
  "/cases/*",
  "/connect/inquiry",
  "/about",
];

export function isLocale(value: string): value is Locale {
  return (SUPPORTED_LOCALES as readonly string[]).includes(value);
}

/** 경로의 첫 마디가 비기본 언어 코드이면 그 언어를, 아니면 기본 언어를 돌려준다. */
export function getLocaleFromPath(pathname: string): Locale {
  const first = pathname.split("/")[1] ?? "";
  return isLocale(first) && first !== DEFAULT_LOCALE ? first : DEFAULT_LOCALE;
}

/** 언어 접두를 뗀 경로를 돌려준다. `/en` 은 `/` 가 된다. */
export function stripLocalePrefix(pathname: string): string {
  const locale = getLocaleFromPath(pathname);
  if (locale === DEFAULT_LOCALE) return pathname || "/";
  const rest = pathname.slice(locale.length + 1);
  return rest.startsWith("/") ? rest : `/${rest}`;
}

/** 언어 접두가 없는 경로를 지정한 언어의 주소로 바꾼다. */
export function localizePath(path: string, locale: Locale): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  if (locale === DEFAULT_LOCALE) return normalized;
  return normalized === "/" ? `/${locale}` : `/${locale}${normalized}`;
}

/** React Router 의 basename. 기본 언어는 접두가 없다. */
export function getRouterBasename(locale: Locale): string | undefined {
  return locale === DEFAULT_LOCALE ? undefined : `/${locale}`;
}

/** 언어 접두를 뺀 경로가 번역을 마친 경로인지 판정한다. */
export function isTranslatedPath(
  path: string,
  translated: readonly string[] = TRANSLATED_PATHS,
): boolean {
  const target = path.length > 1 ? path.replace(/\/+$/, "") : path || "/";
  return translated.some((entry) => {
    if (entry.endsWith("/*")) {
      const base = entry.slice(0, -2);
      return target === base || target.startsWith(`${base}/`);
    }
    return target === entry;
  });
}

/** 지정한 언어에서 이 경로를 검색에 노출해도 되는지 판정한다. */
export function isIndexableInLocale(
  path: string,
  locale: Locale,
  translated: readonly string[] = TRANSLATED_PATHS,
): boolean {
  return locale === DEFAULT_LOCALE || isTranslatedPath(path, translated);
}

export interface AlternateLink {
  hreflang: string;
  href: string;
}

/**
 * 번역을 마친 경로의 hreflang 대체 주소 목록을 돌려준다.
 * 언어별 주소와 x-default(기본 언어 주소)를 포함한다. 번역 전 경로는 빈 목록이다.
 */
export function buildAlternates(
  path: string,
  translated: readonly string[] = TRANSLATED_PATHS,
): AlternateLink[] {
  if (!isTranslatedPath(path, translated)) return [];
  const toUrl = (locale: Locale) => {
    const localized = localizePath(path, locale);
    return `${SITE_URL}${localized === "/" ? "" : localized}`;
  };
  return [
    ...SUPPORTED_LOCALES.map((locale) => ({
      hreflang: LOCALE_META[locale].hreflang,
      href: toUrl(locale),
    })),
    { hreflang: "x-default", href: toUrl(DEFAULT_LOCALE) },
  ];
}
