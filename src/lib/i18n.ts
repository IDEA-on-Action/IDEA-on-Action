import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import { LOCALE_META, SUPPORTED_LOCALES, getLocaleFromPath, isLocale } from "@/lib/locale";

// 한국어 번역
import koCommon from "@/locales/ko/common.json";
import koAuth from "@/locales/ko/auth.json";
import koServices from "@/locales/ko/services.json";
import koEcommerce from "@/locales/ko/ecommerce.json";
import koAdmin from "@/locales/ko/admin.json";
import koSearch from "@/locales/ko/search.json";

// 영어 번역
import enCommon from "@/locales/en/common.json";
import enAuth from "@/locales/en/auth.json";
import enServices from "@/locales/en/services.json";
import enEcommerce from "@/locales/en/ecommerce.json";
import enAdmin from "@/locales/en/admin.json";
import enSearch from "@/locales/en/search.json";
import enSite from "@/locales/en/site.json";

// 주소가 언어를 정한다(접두 없음 = 한국어, /en = 영어).
// 브라우저 언어로 자동 전환하지 않는다. 같은 주소가 방문자마다 다른 언어로 보이면
// 검색 엔진이 주소와 언어를 짝지을 수 없다.
const initialLocale =
  typeof window === "undefined" ? "ko" : getLocaleFromPath(window.location.pathname);

const syncHtmlLang = (lng: string) => {
  if (typeof document === "undefined") return;
  document.documentElement.lang = isLocale(lng) ? LOCALE_META[lng].hreflang : lng;
};

i18n.on("languageChanged", syncHtmlLang);

// 주소가 언어를 정한다(접두 없음 = 한국어, /en = 영어).
// 브라우저 언어로 자동 전환하지 않는다. 같은 주소가 방문자마다 다른 언어로 보이면
// 검색 엔진이 주소와 언어를 짝지을 수 없다.
const initialLocale =
  typeof window === "undefined" ? "ko" : getLocaleFromPath(window.location.pathname);

const syncHtmlLang = (lng: string) => {
  if (typeof document === "undefined") return;
  document.documentElement.lang = isLocale(lng) ? LOCALE_META[lng].hreflang : lng;
};

i18n.on("languageChanged", syncHtmlLang);

// i18n 초기화
i18n
  .use(initReactI18next) // React 통합
  .init({
    resources: {
      ko: {
        common: koCommon,
        auth: koAuth,
        services: koServices,
        ecommerce: koEcommerce,
        admin: koAdmin,
        search: koSearch,
        // 화면 문구는 한국어 원문이 곧 키라서 한국어 번역 파일이 필요 없다(src/lib/site-text.ts)
        site: {},
      },
      en: {
        common: enCommon,
        auth: enAuth,
        services: enServices,
        ecommerce: enEcommerce,
        admin: enAdmin,
        search: enSearch,
        site: enSite,
      },
    },
    lng: initialLocale,
    supportedLngs: [...SUPPORTED_LOCALES],
    fallbackLng: "ko", // 기본 언어: 한국어
    defaultNS: "common", // 기본 네임스페이스
    ns: ["common", "auth", "services", "ecommerce", "admin", "search", "site"],

    interpolation: {
      escapeValue: false, // React가 XSS 방지를 자동 처리
    },


    debug: import.meta.env.DEV, // 개발 모드에서만 디버그
  });

syncHtmlLang(initialLocale);

export default i18n;
