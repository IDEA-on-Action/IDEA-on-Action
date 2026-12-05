import { describe, it, expect } from "vitest";
import {
  buildAlternates,
  getLocaleFromPath,
  getRouterBasename,
  isIndexableInLocale,
  isTranslatedPath,
  localizePath,
  stripLocalePrefix,
} from "@/lib/locale";

describe("다국어 주소 체계", () => {
  describe("getLocaleFromPath", () => {
    it("접두가 없으면 한국어다", () => {
      expect(getLocaleFromPath("/")).toBe("ko");
      expect(getLocaleFromPath("/services/fde-platform")).toBe("ko");
    });

    it("/en 접두는 영어다", () => {
      expect(getLocaleFromPath("/en")).toBe("en");
      expect(getLocaleFromPath("/en/")).toBe("en");
      expect(getLocaleFromPath("/en/services")).toBe("en");
    });

    it("en 으로 시작하는 다른 경로는 영어로 보지 않는다", () => {
      expect(getLocaleFromPath("/enterprise")).toBe("ko");
      expect(getLocaleFromPath("/english/guide")).toBe("ko");
    });

    it("기본 언어 코드는 접두로 인정하지 않는다", () => {
      expect(getLocaleFromPath("/ko/services")).toBe("ko");
      expect(stripLocalePrefix("/ko/services")).toBe("/ko/services");
    });
  });

  describe("stripLocalePrefix 와 localizePath", () => {
    it("접두를 떼면 기본 언어 경로가 된다", () => {
      expect(stripLocalePrefix("/en")).toBe("/");
      expect(stripLocalePrefix("/en/")).toBe("/");
      expect(stripLocalePrefix("/en/cases/abc")).toBe("/cases/abc");
      expect(stripLocalePrefix("/cases/abc")).toBe("/cases/abc");
    });

    it("언어별 주소를 만든다", () => {
      expect(localizePath("/", "ko")).toBe("/");
      expect(localizePath("/", "en")).toBe("/en");
      expect(localizePath("/services", "en")).toBe("/en/services");
      expect(localizePath("/services?tab=a#top", "en")).toBe("/en/services?tab=a#top");
      expect(localizePath("/services", "ko")).toBe("/services");
    });

    it("떼었다가 다시 붙이면 원래 주소다", () => {
      for (const path of ["/en", "/en/services", "/en/cases/abc"]) {
        expect(localizePath(stripLocalePrefix(path), "en")).toBe(path);
      }
    });
  });

  it("라우터 basename 은 기본 언어에서 비어 있다", () => {
    expect(getRouterBasename("ko")).toBeUndefined();
    expect(getRouterBasename("en")).toBe("/en");
  });

  describe("번역 완료 경로 판정", () => {
    const translated = ["/", "/services", "/cases/*"];

    it("정확히 일치하는 경로와 /* 아래 경로만 인정한다", () => {
      expect(isTranslatedPath("/", translated)).toBe(true);
      expect(isTranslatedPath("/services", translated)).toBe(true);
      expect(isTranslatedPath("/services/", translated)).toBe(true);
      expect(isTranslatedPath("/services/mvp", translated)).toBe(false);
      expect(isTranslatedPath("/cases", translated)).toBe(true);
      expect(isTranslatedPath("/cases/abc", translated)).toBe(true);
      expect(isTranslatedPath("/casesx", translated)).toBe(false);
    });

    it("목록이 비어 있으면 어떤 경로도 번역 완료가 아니다", () => {
      expect(isTranslatedPath("/", [])).toBe(false);
    });

    it("한국어는 항상 노출하고 다른 언어는 번역한 경로만 노출한다", () => {
      expect(isIndexableInLocale("/checkout", "ko", translated)).toBe(true);
      expect(isIndexableInLocale("/checkout", "en", translated)).toBe(false);
      expect(isIndexableInLocale("/services", "en", translated)).toBe(true);
    });
  });

  describe("buildAlternates", () => {
    it("번역한 경로는 언어별 주소와 x-default 를 낸다", () => {
      expect(buildAlternates("/services", ["/services"])).toEqual([
        { hreflang: "ko", href: "https://www.ideaonaction.ai/services" },
        { hreflang: "en", href: "https://www.ideaonaction.ai/en/services" },
        { hreflang: "x-default", href: "https://www.ideaonaction.ai/services" },
      ]);
    });

    it("홈은 끝 빗금 없이 낸다", () => {
      expect(buildAlternates("/", ["/"])).toEqual([
        { hreflang: "ko", href: "https://www.ideaonaction.ai" },
        { hreflang: "en", href: "https://www.ideaonaction.ai/en" },
        { hreflang: "x-default", href: "https://www.ideaonaction.ai" },
      ]);
    });

    it("번역 전 경로는 대체 주소를 내지 않는다", () => {
      expect(buildAlternates("/services", [])).toEqual([]);
    });
  });
});
