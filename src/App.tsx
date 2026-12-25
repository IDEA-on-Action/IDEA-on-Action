import { Suspense, lazy, useEffect } from "react";
import { useLocation, useParams, Navigate as RouterNavigate } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
// Force vendor-router chunk regeneration - 2025-11-16
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import { AdminRoute } from "./components/auth/AdminRoute";
import { PWAUpdatePrompt } from "./components/PWAUpdatePrompt";
import { SkipToContent, KeyboardShortcuts, AnnouncerProvider } from "./components/a11y";
import { trackPageView } from "./lib/analytics";
import { initWebVitals } from "./lib/web-vitals";
import * as Sentry from "@sentry/react";

// Loading component
const LoadingFallback = () => (
  <div className="flex items-center justify-center min-h-screen">
    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
  </div>
);

// 종전 블로그 글 주소(/stories/blog/:slug)를 새 주소(/blog/:slug)로 보낸다
const LegacyBlogPostRedirect = () => {
  const { slug } = useParams<{ slug: string }>();
  return <RouterNavigate to={`/blog/${slug}`} replace />;
};

// Error Fallback component
const ErrorFallback = () => (
  <div className="flex items-center justify-center min-h-screen bg-background">
    <div className="text-center space-y-4 p-8">
      <div className="text-6xl">⚠️</div>
      <h1 className="text-2xl font-bold text-foreground">문제가 발생했습니다</h1>
      <p className="text-muted-foreground">
        죄송합니다. 예기치 않은 오류가 발생했습니다.
        <br />
        페이지를 새로고침하거나 잠시 후 다시 시도해주세요.
      </p>
      <button
        onClick={() => window.location.reload()}
        className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90 transition-colors"
      >
        페이지 새로고침
      </button>
    </div>
  </div>
);

// Analytics 페이지뷰 추적 & 스크롤 초기화 컴포넌트
function AnalyticsTracker() {
  const location = useLocation();

  useEffect(() => {
    // 페이지뷰 추적
    // 영어 화면은 /en 접두를 포함한 실제 주소로 기록한다
    trackPageView((ROUTER_BASENAME ?? "") + location.pathname + location.search);

    // 페이지 상단으로 스크롤
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: 'instant' // 즉시 이동 (smooth는 느릴 수 있음)
    });
  }, [location]);

  return null;
}

// Eager load (Initial Bundle) - Critical pages
import Index from "./pages/Index";
import Login from "./pages/Login";
import AuthCallback from "./pages/AuthCallback";
import NotFound from "./pages/NotFound";
import { features } from "./config/features";
import { LocaleHead } from "./components/shared/LocaleHead";
import { getLocaleFromPath, getRouterBasename } from "./lib/locale";

// Lazy load (Code Split) - Public pages
// 2026-12 개편: 두 축(FDE Platform, AI 운영 파트너), 수행 사례, 블로그, 회사 소개, 문의만 남긴다.
// 내린 화면의 파일은 저장소에 남아 있고, 코드 정리는 뒤 단계에서 한다.
const Services = lazy(() => import("./pages/Services"));
const Blog = lazy(() => import("./pages/Blog"));
const BlogPost = lazy(() => import("./pages/BlogPost"));
const TwoFactorSetup = lazy(() => import("./pages/TwoFactorSetup"));
const OAuthConsent = lazy(() => import("./pages/OAuthConsent"));
const TwoFactorVerify = lazy(() => import("./pages/TwoFactorVerify"));
const Forbidden = lazy(() => import("./pages/Forbidden"));
const About = lazy(() => import("./pages/About"));
const CaseStudies = lazy(() => import("./pages/CaseStudies"));
const CaseStudyDetail = lazy(() => import("./pages/CaseStudyDetail"));
const InquiryRoute = lazy(() => import("./pages/connect/InquiryRoute"));
const AdminProductInquiries = lazy(() => import("./pages/admin/AdminProductInquiries"));
const Direction = lazy(() => import("./pages/Direction"));
const Links = lazy(() => import("./pages/Links"));
const AiOperatingPartnerPage = lazy(() => import("./pages/services-platform/AiOperatingPartnerPage"));
const ArdpPage = lazy(() => import("./pages/services-platform/ArdpPage"));
const FdePlatformPage = lazy(() => import("./pages/services-platform/FdePlatformPage"));

// Lazy load (Code Split) - Legal pages
const Terms = lazy(() => import("./pages/Terms"));
const Privacy = lazy(() => import("./pages/Privacy"));

// Lazy load (Code Split) - Admin pages (separate chunk)
const AdminLayout = lazy(() => import("./components/admin/layout/AdminLayout"));
const Dashboard = lazy(() => import("./pages/admin/Dashboard"));
const AdminServices = lazy(() => import("./pages/admin/AdminServices"));
const CreateService = lazy(() => import("./pages/admin/CreateService"));
const EditService = lazy(() => import("./pages/admin/EditService"));
const AdminBlog = lazy(() => import("./pages/admin/AdminBlog"));
const CreateBlogPost = lazy(() => import("./pages/admin/CreateBlogPost"));
const EditBlogPost = lazy(() => import("./pages/admin/EditBlogPost"));
const AdminNotices = lazy(() => import("./pages/admin/AdminNotices"));
const CreateNotice = lazy(() => import("./pages/admin/CreateNotice"));
const EditNotice = lazy(() => import("./pages/admin/EditNotice"));
const AdminRoles = lazy(() => import("./pages/admin/AdminRoles"));
const AuditLogs = lazy(() => import("./pages/admin/AuditLogs"));
const AdminOrders = lazy(() => import("./pages/admin/Orders"));
const AdminRoadmap = lazy(() => import("./pages/admin/AdminRoadmap"));
const AdminPortfolio = lazy(() => import("./pages/admin/AdminPortfolio"));
const AdminLab = lazy(() => import("./pages/admin/AdminLab"));
const AdminTeam = lazy(() => import("./pages/admin/AdminTeam"));
const AdminBlogCategories = lazy(() => import("./pages/admin/AdminBlogCategories"));
const AdminTags = lazy(() => import("./pages/admin/AdminTags"));
const AdminUsers = lazy(() => import("./pages/admin/AdminUsers"));
const AdminNewsletter = lazy(() => import("./pages/admin/AdminNewsletter"));
const Analytics = lazy(() => import("./pages/admin/Analytics"));
const Revenue = lazy(() => import("./pages/admin/Revenue"));
const RealtimeDashboard = lazy(() => import("./pages/admin/RealtimeDashboard"));
const AdminMedia = lazy(() => import("./pages/admin/AdminMedia"));
const AdminIntegrations = lazy(() => import("./pages/admin/AdminIntegrations"));
const CentralHubDashboard = lazy(() => import("./pages/admin/CentralHubDashboard"));
const AdminPromptTemplates = lazy(() => import("./pages/admin/AdminPromptTemplates"));
const D1Dashboard = lazy(() => import("./pages/admin/D1Dashboard"));
const OutsourcingLayout = lazy(() => import("./pages/admin/outsourcing/OutsourcingLayout"));
const OutsourcingActionLane = lazy(() => import("./pages/admin/outsourcing/ActionLane"));
const OutsourcingBoard = lazy(() => import("./pages/admin/outsourcing/Board"));
const OutsourcingItemDetail = lazy(() => import("./pages/admin/outsourcing/ItemDetail"));
const OutsourcingResults = lazy(() => import("./pages/admin/outsourcing/Results"));
const OutsourcingEngagements = lazy(() => import("./pages/admin/outsourcing/Engagements"));

// Sentry 초기화 - Phase 3: 프로덕션 환경에서만 동적 로딩
if (import.meta.env.PROD) {
  import('./lib/sentry').then(m => m.initSentry())
}

// Web Vitals 측정 초기화 (TASK-075)
initWebVitals();

// Google Tag Manager는 index.html에 직접 포함되어 있음
// GTM이 자동으로 dataLayer를 초기화하고 GA4를 관리합니다

const queryClient = new QueryClient();

// 주소의 언어 접두(/en)를 라우터 basename 으로 넘긴다.
// 화면 안의 링크와 라우트 정의는 접두 없는 경로를 그대로 쓴다.
const ROUTER_BASENAME = getRouterBasename(getLocaleFromPath(window.location.pathname));

const App = () => (
  <Sentry.ErrorBoundary fallback={<ErrorFallback />} showDialog>
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <QueryClientProvider client={queryClient}>
        <HelmetProvider>
          <TooltipProvider>
            <AnnouncerProvider>
              <Toaster />
              <Sonner />
              <BrowserRouter
                basename={ROUTER_BASENAME}
                future={{
                  v7_startTransition: true,
                  v7_relativeSplatPath: true,
                }}
              >
              {/* Accessibility: Skip to main content link (WCAG 2.1 - Bypass Blocks) */}
              <SkipToContent targetId="main-content" />

              {/* Accessibility: Keyboard shortcuts help (WCAG 2.1 - Keyboard Accessible) */}
              <KeyboardShortcuts />

              <LocaleHead />
              <AnalyticsTracker />
              <PWAUpdatePrompt />
              <Suspense fallback={<LoadingFallback />}>
                <Routes>
                {/* 공개 화면 */}
                <Route path="/" element={<Index />} />
                <Route path="/services" element={<Services />} />
                <Route path="/services/ai-operating-partner" element={<AiOperatingPartnerPage />} />
                <Route path="/services/ardp" element={<ArdpPage />} />
                {/* FDE Platform 소개: VITE_FEATURE_KFDE_STUDIO 가 'true' 일 때만 공개 */}
                {features.fdePlatform && (
                  <Route path="/services/fde-platform" element={<FdePlatformPage />} />
                )}
                {/* 종전 주소(K-FDE Studio)는 새 주소로 보낸다 */}
                {features.fdePlatform && (
                  <Route path="/services/kfde-studio" element={<Navigate to="/services/fde-platform" replace />} />
                )}
                <Route path="/cases" element={<CaseStudies />} />
                <Route path="/cases/:slug" element={<CaseStudyDetail />} />
                <Route path="/blog" element={<Blog />} />
                <Route path="/blog/:slug" element={<BlogPost />} />
                <Route path="/about" element={<About />} />
                <Route path="/direction" element={<Direction />} />
                {/* SNS 에서 들어오는 안내 화면. 짧은 주소 /s/<게시물 ID> 는 functions/s 가 처리한다 */}
                <Route path="/links" element={<Links />} />
                <Route path="/connect/inquiry" element={<InquiryRoute />} />

                {/* 법적 고지 */}
                <Route path="/terms" element={<Terms />} />
                <Route path="/privacy" element={<Privacy />} />

                {/* 관리자 로그인 */}
                <Route path="/login" element={<Login />} />
                <Route path="/auth/callback" element={<AuthCallback />} />
                <Route path="/oauth/consent" element={<OAuthConsent />} />
                <Route path="/2fa/setup" element={<TwoFactorSetup />} />
                <Route path="/2fa/verify" element={<TwoFactorVerify />} />
                <Route path="/forbidden" element={<Forbidden />} />

                {/*
                  내린 화면의 종전 주소 이동.
                  서버 응답(301)은 public/_redirects 가 맡고, 여기는 화면 안에서 이동할 때를 위한 같은 목적지다.
                */}
                {/* 개발 서비스 → AI 운영 파트너 */}
                <Route path="/services/development/*" element={<Navigate to="/services/ai-operating-partner" replace />} />
                <Route path="/services/mvp" element={<Navigate to="/services/ai-operating-partner" replace />} />
                <Route path="/services/fullstack" element={<Navigate to="/services/ai-operating-partner" replace />} />
                <Route path="/services/design" element={<Navigate to="/services/ai-operating-partner" replace />} />
                <Route path="/services/operations" element={<Navigate to="/services/ai-operating-partner" replace />} />
                {/* Minu, COMPASS, 요금, 등록형 서비스 상세 → 제품·서비스 요약 */}
                <Route path="/services/*" element={<Navigate to="/services" replace />} />
                <Route path="/services-platform" element={<Navigate to="/services" replace />} />
                <Route path="/pricing" element={<Navigate to="/services" replace />} />
                {/* 프로젝트 허브, 포트폴리오, 로드맵, 실험실 → 수행 사례 */}
                <Route path="/projects/*" element={<Navigate to="/cases" replace />} />
                <Route path="/portfolio/*" element={<Navigate to="/cases" replace />} />
                <Route path="/roadmap" element={<Navigate to="/cases" replace />} />
                <Route path="/lab" element={<Navigate to="/cases" replace />} />
                {/* 이야기 허브, 공지, 변경 기록, 뉴스레터 → 블로그 */}
                <Route path="/stories/blog/:slug" element={<LegacyBlogPostRedirect />} />
                <Route path="/stories/*" element={<Navigate to="/blog" replace />} />
                <Route path="/notices" element={<Navigate to="/blog" replace />} />
                {/* 함께하기 → 문의하기 */}
                <Route path="/connect" element={<Navigate to="/connect/inquiry" replace />} />
                <Route path="/work-with-us" element={<Navigate to="/connect/inquiry" replace />} />
                {/* 커뮤니티, Now, Status, 검색 → 홈 */}
                <Route path="/connect/community" element={<Navigate to="/" replace />} />
                <Route path="/community" element={<Navigate to="/" replace />} />
                <Route path="/now" element={<Navigate to="/" replace />} />
                <Route path="/status" element={<Navigate to="/" replace />} />
                <Route path="/search" element={<Navigate to="/" replace />} />
                {/* 회원·결제 화면 → 홈 */}
                <Route path="/checkout/*" element={<Navigate to="/" replace />} />
                <Route path="/subscription/*" element={<Navigate to="/" replace />} />
                <Route path="/orders/*" element={<Navigate to="/" replace />} />
                <Route path="/profile/*" element={<Navigate to="/" replace />} />
                <Route path="/notifications" element={<Navigate to="/" replace />} />
                {/* 환불정책, 전자금융거래약관 → 이용약관 */}
                <Route path="/refund-policy" element={<Navigate to="/terms" replace />} />
                <Route path="/electronic-finance-terms" element={<Navigate to="/terms" replace />} />

                {/* Admin Routes */}
                <Route
                  path="/admin"
                  element={
                    <AdminRoute>
                      <AdminLayout />
                    </AdminRoute>
                  }
                >
                  <Route index element={<Dashboard />} />
                  <Route path="services" element={<AdminServices />} />
                  <Route path="services/new" element={<CreateService />} />
                  <Route path="services/:id/edit" element={<EditService />} />
                  <Route path="blog" element={<AdminBlog />} />
                  <Route path="blog/new" element={<CreateBlogPost />} />
                  <Route path="blog/:id/edit" element={<EditBlogPost />} />
                  <Route path="notices" element={<AdminNotices />} />
                  <Route path="notices/new" element={<CreateNotice />} />
                  <Route path="notices/:id/edit" element={<EditNotice />} />
                  <Route path="roles" element={<AdminRoles />} />
                  <Route path="audit-logs" element={<AuditLogs />} />
                  <Route path="orders" element={<AdminOrders />} />
                  <Route path="blog/categories" element={<AdminBlogCategories />} />
                  <Route path="prompt-templates" element={<AdminPromptTemplates />} />
                  <Route path="lab" element={<AdminLab />} />
                  <Route path="portfolio" element={<AdminPortfolio />} />
                  <Route path="roadmap" element={<AdminRoadmap />} />
                  <Route path="tags" element={<AdminTags />} />
                  <Route path="team" element={<AdminTeam />} />
                  <Route path="users" element={<AdminUsers />} />
                  <Route path="newsletter" element={<AdminNewsletter />} />
                  <Route path="product-inquiries" element={<AdminProductInquiries />} />
                  <Route path="analytics" element={<Analytics />} />
                  <Route path="revenue" element={<Revenue />} />
                  <Route path="realtime" element={<RealtimeDashboard />} />
                  <Route path="d1" element={<D1Dashboard />} />
                  <Route path="media" element={<AdminMedia />} />
                  <Route path="integrations" element={<AdminIntegrations />} />
                  <Route path="central-hub" element={<CentralHubDashboard />} />
                  {/* 외주 지원(위시켓, 크몽). 자료는 scout-worker 에 있고 /admin/outsourcing/api 로 읽는다 */}
                  <Route path="outsourcing" element={<OutsourcingLayout />}>
                    <Route index element={<OutsourcingActionLane />} />
                    <Route path="board" element={<OutsourcingBoard />} />
                    <Route path="items/:gid" element={<OutsourcingItemDetail />} />
                    <Route path="results" element={<OutsourcingResults />} />
                    <Route path="engagements" element={<OutsourcingEngagements />} />
                  </Route>
                </Route>

                {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                <Route path="*" element={<NotFound />} />
                </Routes>
                </Suspense>
              </BrowserRouter>
            </AnnouncerProvider>
          </TooltipProvider>
        </HelmetProvider>
      </QueryClientProvider>
    </ThemeProvider>
  </Sentry.ErrorBoundary>
);

export default App;
