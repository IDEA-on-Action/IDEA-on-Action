/**
 * 화면 문구 번역
 *
 * 한국어 원문을 그대로 키로 쓴다. 한국어 화면에서는 원문이 그대로 나오고,
 * 다른 언어 화면에서는 src/locales/<언어 코드>/site.json 에서 같은 원문을 찾아 바꾼다.
 * 번역이 없는 문구는 한국어 원문으로 보인다.
 *
 * 변수는 `{이름}` 으로 적는다: tx("총 {count}개의 서비스", { count: 3 })
 */

import { useCallback } from "react";
import { useTranslation } from "react-i18next";
import { DEFAULT_LOCALE, isLocale, type Locale } from "@/lib/locale";

export const SITE_TEXT_NAMESPACE = "site";

type Vars = Record<string, string | number>;

export type SiteTextFn = (ko: string, vars?: Vars) => string;

function fill(text: string, vars?: Vars): string {
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match,
  );
}

export function useSiteText(): { tx: SiteTextFn; locale: Locale } {
  const { t, i18n } = useTranslation();
  const language = i18n?.language;

  const tx = useCallback<SiteTextFn>(
    (ko, vars) => {
      // 원문에 들어 있는 마침표와 쌍점을 키 구분자로 읽지 않게 한다
      const translated = t(ko, {
        ns: SITE_TEXT_NAMESPACE,
        keySeparator: false,
        nsSeparator: false,
        defaultValue: ko,
      });
      return fill(typeof translated === "string" && translated ? translated : ko, vars);
    },
    [t],
  );

  return { tx, locale: language && isLocale(language) ? language : DEFAULT_LOCALE };
}
