import { useTranslation } from "react-i18next";
import { useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Languages } from "lucide-react";
import { LOCALE_META, SUPPORTED_LOCALES, localizePath, type Locale } from "@/lib/locale";

export function LanguageSwitcher() {
  const { i18n } = useTranslation("common");
  // 라우터의 basename 이 언어 접두를 맡으므로 여기서 받는 경로에는 접두가 없다.
  const { pathname, search, hash } = useLocation();

  // 주소가 언어를 정하므로 언어를 바꾸면 같은 화면의 그 언어 주소로 이동한다.
  // 라우터의 basename 이 바뀌어야 하므로 전체 화면을 다시 불러온다.
  const changeLanguage = (locale: Locale) => {
    if (locale === i18n.language) return;
    window.location.assign(localizePath(`${pathname}${search}${hash}`, locale));
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="언어 전환 / Change Language">
          <Languages className="h-5 w-5" aria-hidden="true" />
          <span className="sr-only">언어 전환 / Change Language</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {SUPPORTED_LOCALES.map((locale) => (
          <DropdownMenuItem
            key={locale}
            lang={LOCALE_META[locale].hreflang}
            onClick={() => changeLanguage(locale)}
            className={i18n.language === locale ? "bg-accent" : ""}
          >
            {LOCALE_META[locale].label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
