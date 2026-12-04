import { Menu, User as UserIcon, X, Search as SearchIcon } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { LanguageSwitcher } from "@/components/shared/LanguageSwitcher";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAuth } from "@/hooks/auth/useAuth";
import { useIsAdmin } from "@/hooks/auth/useIsAdmin";
import { CartButton } from "@/components/cart";
import { NotificationBell } from "@/components/notifications";
import logoSymbol from "@/assets/logo-symbol.webp";
import { useSiteText } from "@/lib/site-text";

// Types
interface HeaderProps {
  className?: string;
}

interface NavigationItem {
  label: string;
  href: string;
  isExternal?: boolean;
}

// Constants
const BRAND_INFO = {
  name: "IDEA on Action",
  tagline: "생각과행동",
  logo: logoSymbol,
  logoAlt: "IDEA on Action Logo"
} as const;

const NAVIGATION_ITEMS: NavigationItem[] = [
  { label: "홈", href: "/" },
  { label: "서비스", href: "/services" },
  { label: "프로젝트", href: "/projects" },
  { label: "이야기", href: "/stories" },
  { label: "함께하기", href: "/connect" }
];

const Header = ({ className = "" }: HeaderProps) => {
  const { tx } = useSiteText();
  const { t } = useTranslation(['common', 'search']);
  const location = useLocation();
  const navigate = useNavigate();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const isHomePage = location.pathname === "/";
  const { user, signOut } = useAuth();
  const { data: isAdmin } = useIsAdmin();

  // Handle scroll effect
  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 10);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };



  return (
    <header
      role="banner"
      className={`fixed top-0 left-0 right-0 z-50 glass-card border-b transition-all duration-300 ${isScrolled ? 'bg-background/95 backdrop-blur-md' : 'bg-background/80'
        } border-gray-200 dark:border-gray-700 ${className}`}
    >
      <nav
        className="container mx-auto px-4 h-16 flex items-center justify-between"
        aria-label={tx("메인 네비게이션")}
      >
        <Link
          to="/"
          className="flex items-center gap-3 hover:opacity-80 transition-opacity"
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

        {/* Desktop Navigation */}
        <div className="hidden md:flex items-center gap-8">
          {NAVIGATION_ITEMS.map((item, index) => {
            const isExternal = isHomePage && item.href.startsWith('#');
            const isActive = !isExternal && location.pathname === item.href;
            return isExternal ? (
              <a
                key={item.href}
                href={item.href}
                className={`transition-colors ${isActive
                  ? 'text-foreground font-medium border-b-2 border-primary pb-1'
                  : 'text-foreground/80 hover:text-foreground'
                  }`}
                aria-label={tx("{page} 페이지로 이동", { page: tx(item.label) })}
                aria-current={isActive ? 'page' : undefined}
              >
                {tx(item.label)}
              </a>
            ) : (
              <Link
                key={item.href}
                to={item.href}
                className={`transition-colors ${isActive
                  ? 'text-foreground font-medium border-b-2 border-primary pb-1'
                  : 'text-foreground/80 hover:text-foreground'
                  }`}
                aria-label={tx("{page} 페이지로 이동", { page: tx(item.label) })}
                aria-current={isActive ? 'page' : undefined}
              >
                {tx(item.label)}
              </Link>
            );
          })}
        </div>

        <div className="flex items-center gap-3">
          {/* 검색 버튼 */}
          <Button
            variant="ghost"
            size="icon"
            className="hidden md:inline-flex"
            onClick={() => navigate('/search')}
            aria-label={t('search:title')}
          >
            <SearchIcon className="h-5 w-5" />
          </Button>

          <LanguageSwitcher />
          <ThemeToggle />
          <CartButton />
          {user && (
            <NotificationBell />
          )}

          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  className="relative h-10 w-10 rounded-full"
                  aria-label={tx("사용자 메뉴 열기")}
                >
                  <Avatar>
                    <AvatarFallback className="bg-gradient-primary text-white">
                      {user.email?.[0]?.toUpperCase() || <UserIcon className="h-5 w-5" />}
                    </AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuItem
                  onClick={() => navigate('/profile')}
                  aria-label={tx("프로필 페이지로 이동")}
                >
                  {tx("프로필")}
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => navigate('/orders')}
                  aria-label={tx("내 주문 페이지로 이동")}
                >
                  {tx("내 주문")}
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => navigate('/profile/subscriptions')}
                  aria-label={tx("구독 관리 페이지로 이동")}
                >
                  {tx("구독 관리")}
                </DropdownMenuItem>
                {isAdmin && (
                  <>
                    <DropdownMenuItem
                      onClick={() => navigate('/admin/services/new')}
                      aria-label={tx("서비스 등록 페이지로 이동")}
                    >
                      {tx("서비스 등록")}
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => navigate('/admin/services')}
                      aria-label={tx("관리자 페이지로 이동")}
                    >
                      {tx("관리자 대시보드")}
                    </DropdownMenuItem>
                  </>
                )}
                <DropdownMenuItem
                  onClick={signOut}
                  aria-label={tx("로그아웃")}
                >
                  {tx("로그아웃")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button
              variant="default"
              className="hidden md:inline-flex bg-gradient-primary hover:opacity-90"
              onClick={() => navigate('/login')}
              aria-label={tx("로그인 페이지로 이동")}
            >
              {tx("로그인")}
            </Button>
          )}

          {/* Mobile Menu Button */}
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={toggleMobileMenu}
            aria-label={isMobileMenuOpen ? tx("메뉴 닫기") : tx("메뉴 열기")}
            aria-expanded={isMobileMenuOpen}
          >
            {isMobileMenuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </Button>
        </div>
      </nav>

      {/* Mobile Menu */}
      {isMobileMenuOpen && (
        <div
          className="md:hidden absolute top-16 left-0 right-0 bg-background/95 backdrop-blur-md border-b border-gray-200 dark:border-gray-700"
          role="menu"
          aria-label={tx("모바일 메뉴")}
        >
          <div className="container mx-auto px-4 py-4 space-y-4" role="none">
            {/* 모바일 검색 */}
            <Button
              variant="ghost"
              className="w-full justify-start"
              onClick={() => {
                navigate('/search');
                setIsMobileMenuOpen(false);
              }}
              aria-label={t('search:title')}
              role="menuitem"
            >
              <SearchIcon className="h-5 w-5 mr-2" aria-hidden="true" />
              {t('search:title')}
            </Button>

            {NAVIGATION_ITEMS.map((item, index) => {
              const isExternal = isHomePage && item.href.startsWith('#');
              const isActive = !isExternal && location.pathname === item.href;
              return isExternal ? (
                <a
                  key={item.href}
                  href={item.href}
                  className={`block transition-colors py-2 ${isActive
                    ? 'text-primary font-medium'
                    : 'text-foreground/80 hover:text-foreground'
                    }`}
                  aria-label={tx("{page} 페이지로 이동", { page: tx(item.label) })}
                  aria-current={isActive ? 'page' : undefined}
                  role="menuitem"
                >
                  {tx(item.label)}
                </a>
              ) : (
                <Link
                  key={item.href}
                  to={item.href}
                  className={`block transition-colors py-2 ${isActive
                    ? 'text-primary font-medium'
                    : 'text-foreground/80 hover:text-foreground'
                    }`}
                  aria-label={tx("{page} 페이지로 이동", { page: tx(item.label) })}
                  aria-current={isActive ? 'page' : undefined}
                  role="menuitem"
                >
                  {tx(item.label)}
                </Link>
              );
            })}

            {!user && (
              <Button
                variant="default"
                className="w-full bg-gradient-primary hover:opacity-90 mt-4"
                onClick={() => {
                  navigate('/login');
                  setIsMobileMenuOpen(false);
                }}
                role="menuitem"
              >
                {tx("로그인")}
              </Button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default Header;
