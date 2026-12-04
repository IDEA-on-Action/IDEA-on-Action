/**
 * 언어별 공통 head 태그
 *
 * 모든 화면에 `<html lang>`, og:locale, 그 화면 자신의 주소를 가리키는 canonical 을 내보낸다.
 * 화면이 자체 canonical 이나 robots 를 내보내면 그 값이 이 기본값을 덮는다.
 * index.html 의 고정 robots·canonical 은 `data-rh` 표지가 있어 이 컴포넌트가 넘겨받는다
 * (표지가 없으면 모든 화면에 홈 주소 canonical 이 남는다).
 * 번역을 마친 경로에는 hreflang 대체 주소를 내보내고,
 * 번역 전 경로의 비기본 언어 주소는 noindex 로 둔다(본문이 아직 한국어이기 때문이다).
 */

import { Helmet } from "react-helmet-async";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router-dom";
import {
  DEFAULT_LOCALE,
  LOCALE_META,
  SITE_URL,
  buildAlternates,
  isIndexableInLocale,
  isLocale,
  localizePath,
} from "@/lib/locale";

export function LocaleHead() {
  const { i18n } = useTranslation();
  const { pathname } = useLocation();

  const locale = isLocale(i18n.language) ? i18n.language : DEFAULT_LOCALE;
  const alternates = buildAlternates(pathname);
  const indexable = isIndexableInLocale(pathname, locale);
  const selfUrl = `${SITE_URL}${localizePath(pathname, locale)}`;

  return (
    <Helmet>
      <html lang={LOCALE_META[locale].hreflang} />
      <meta property="og:locale" content={LOCALE_META[locale].ogLocale} />
      <meta name="robots" content={indexable ? "index, follow" : "noindex, follow"} />
      <link rel="canonical" href={selfUrl} />
      {alternates.map(({ hreflang, href }) => (
        <link key={hreflang} rel="alternate" hrefLang={hreflang} href={href} />
      ))}
    </Helmet>
  );
}

export default LocaleHead;
