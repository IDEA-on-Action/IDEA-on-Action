import { Github, Linkedin, Mail, LucideIcon } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import logoSymbol from "@/assets/logo-symbol.webp";
import { useSiteText } from "@/lib/site-text";
import { features } from "@/config/features";
import { DIRECTION_PATH, LINKS_PATH } from "@/data/direction";
import { ARDP_PATH } from "@/data/products/ardp";
import { FDE_PLATFORM_PATH } from "@/data/products/fde-platform";
import { AI_OPERATING_PARTNER_PATH } from "@/data/services/ai-operating-partner";

// Types
interface FooterProps {
  className?: string;
}

interface SocialLink {
  icon: LucideIcon;
  href: string;
  label: string;
  isExternal?: boolean;
}

interface FooterSection {
  title: string;
  links: Array<{
    label: string;
    href: string;
    isExternal?: boolean;
  }>;
}

// Constants
const BRAND_INFO = {
  name: "IDEA on Action",
  tagline: "생각과행동",
  logo: logoSymbol,
  logoAlt: "IDEA on Action Logo",
  description: "생각과행동으로 미래를 설계하다",
  slogan: "KEEP AWAKE, LIVE PASSIONATE"
} as const;

const SOCIAL_LINKS: SocialLink[] = [
  {
    icon: Github,
    href: "https://github.com/IDEA-on-Action",
    label: "GitHub 프로필 방문하기",
    isExternal: true
  },
  {
    icon: Linkedin,
    href: "https://www.linkedin.com/company/ideaonaction",
    label: "LinkedIn 프로필 방문하기",
    isExternal: true
  },
  {
    icon: Mail,
    href: "mailto:sinclair.seo@ideaonaction.ai",
    label: "이메일 보내기: sinclair.seo@ideaonaction.ai",
    isExternal: false
  }
];

// ARDP, AI 운영 파트너, 진행 방향, 채널 안내는 한국어 화면만 있어서 한국어 화면에서만 보인다
const getFooterSections = (locale: string): FooterSection[] => [
  {
    title: "제품·서비스",
    links: [
      ...(features.fdePlatform ? [{ label: "FDE Platform", href: FDE_PLATFORM_PATH }] : []),
      ...(locale === "ko"
        ? [
            { label: "AI Ready Data Platform", href: ARDP_PATH },
            { label: "AI 운영 파트너", href: AI_OPERATING_PARTNER_PATH }
          ]
        : []),
      { label: "수행 사례", href: "/cases" }
    ]
  },
  {
    title: "회사",
    links: [
      { label: "회사 소개", href: "/about" },
      ...(locale === "ko" ? [{ label: "비전과 진행 방향", href: DIRECTION_PATH }] : []),
      { label: "블로그", href: "/blog" },
      // RSS 는 화면이 아니라 서버가 만드는 문서라서 바깥 링크로 연다
      { label: "블로그 RSS", href: "/rss.xml", isExternal: true },
      ...(locale === "ko" ? [{ label: "채널 안내", href: LINKS_PATH }] : []),
      { label: "문의하기", href: "/connect/inquiry" },
      {
        label: "GitHub",
        href: "https://github.com/IDEA-on-Action",
        isExternal: true
      }
    ]
  },
  {
    title: "법적 정보",
    links: [
      { label: "이용약관", href: "/terms" },
      { label: "개인정보처리방침", href: "/privacy" }
    ]
  }
];

const COPYRIGHT_INFO = {
  year: new Date().getFullYear(),
  company: "생각과 행동 (IDEA on Action)",
  rights: "All rights reserved."
} as const;

const Footer = ({ className = "" }: FooterProps) => {
  const location = useLocation();
  const { tx, locale } = useSiteText();
  const FOOTER_SECTIONS = getFooterSections(locale);

  return (
    <footer
      role="contentinfo"
      className={`border-t border-border bg-card/30 backdrop-blur-sm ${className}`}
    >
      <div className="container mx-auto px-4 py-12">
        {/* Main Grid: Brand + 3 Sections */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-8">
          {/* Brand Section */}
          <div className="col-span-2 md:col-span-1">
            <Link
              to="/"
              className="flex items-center gap-3 mb-4 hover:opacity-80 transition-opacity"
              aria-label={tx("IDEA on Action 홈페이지로 이동")}
            >
              <img
                src={BRAND_INFO.logo}
                alt={BRAND_INFO.logoAlt}
                className="h-10 w-10"
                width={40}
                height={40}
              />
              <div className="flex flex-col">
                <span className="font-bold text-lg leading-tight">{BRAND_INFO.name}</span>
                <span className="text-xs text-muted-foreground">{tx(BRAND_INFO.tagline)}</span>
              </div>
            </Link>
            <p className="text-sm text-muted-foreground mb-4">
              {tx(BRAND_INFO.description)}
            </p>
            <nav aria-label={tx("소셜 미디어 링크")}>
              <div className="flex items-center gap-3">
                {SOCIAL_LINKS.map((social, index) => {
                  const Icon = social.icon;
                  return (
                    <a
                      key={index}
                      href={social.href}
                      target={social.isExternal ? "_blank" : undefined}
                      rel={social.isExternal ? "noopener noreferrer" : undefined}
                      aria-label={tx(social.label)}
                      className="w-10 h-10 rounded-lg bg-background border border-border flex items-center justify-center hover:border-primary transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20"
                    >
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </a>
                  );
                })}
              </div>
            </nav>
          </div>

          {/* Footer Sections */}
          {FOOTER_SECTIONS.map((section, sectionIndex) => (
            <nav
              key={sectionIndex}
              aria-labelledby={`footer-section-${sectionIndex}`}
            >
              <h3
                id={`footer-section-${sectionIndex}`}
                className="font-semibold mb-4 text-sm"
              >
                {tx(section.title)}
              </h3>
              <ul className="space-y-2 text-sm text-muted-foreground" role="list">
                {section.links.map((link, linkIndex) => {
                  const isActive = !link.isExternal && location.pathname === link.href;
                  const Component = link.isExternal ? 'a' : Link;
                  const props = link.isExternal
                    ? {
                        href: link.href,
                        target: "_blank",
                        rel: "noopener noreferrer"
                      }
                    : { to: link.href };

                  return (
                    <li key={linkIndex}>
                      <Component
                        {...props}
                        className={`hover:text-primary transition-colors focus:outline-none focus:ring-2 focus:ring-primary/20 rounded-sm ${
                          isActive ? 'text-primary font-medium' : ''
                        }`}
                        aria-label={tx("{page} 페이지로 이동", { page: tx(link.label) })}
                        aria-current={isActive ? 'page' : undefined}
                      >
                        {tx(link.label)}
                      </Component>
                    </li>
                  );
                })}
              </ul>
            </nav>
          ))}
        </div>

        {/* Business Information & Copyright */}
        <div className="pt-8 border-t border-border">
          {/* Business Information */}
          <div className="text-center text-xs text-muted-foreground mb-4 space-y-1">
            <p>
              <span className="font-semibold">{tx("생각과 행동 (IDEA on Action)")}</span> | {tx("대표자: 서민원")}
            </p>
            <p>
              {tx("사업자등록번호: 537-05-01511 | 신고번호: 2025-경기시흥-2094")}
            </p>
            <p>
              {tx("주소: 경기도 시흥시 대은로104번길 11 (은행동, 우남아파트) 103동 601호")}
            </p>
            <p>
              {tx("이메일: sinclair.seo@ideaonaction.ai | 전화: 010-4904-2671")}
            </p>
          </div>

          {/* Copyright & Slogan */}
          <div className="text-center text-sm text-muted-foreground">
            <p>
              © {COPYRIGHT_INFO.year} {tx(COPYRIGHT_INFO.company)}. {COPYRIGHT_INFO.rights}
            </p>
            <p className="mt-2 text-accent font-semibold">{BRAND_INFO.slogan}</p>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
