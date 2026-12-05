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
import { CartDrawer } from "./components/cart";
import { PWAInstallPrompt } from "./components/PWAInstallPrompt";
import { PWAUpdatePrompt } from "./components/PWAUpdatePrompt";
import { SkipToContent, KeyboardShortcuts, AnnouncerProvider } from "./components/a11y";
import { CommandPalette } from "./components/CommandPalette";

// Lazy load AIChatWidget (AI-powered chat with Claude integration)
const AIChatWidget = lazy(() => import("./components/ai-chat").then(m => ({ default: m.AIChatWidget })));
import { trackPageView } from "./lib/analytics";
import { initWebVitals } from "./lib/web-vitals";
import * as Sentry from "@sentry/react";

// Loading component
const LoadingFallback = () => (
  <div className="flex items-center justify-center min-h-screen">
    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
  </div>
);

// Portfolio → Projects 리다이렉트 컴포넌트
const PortfolioRedirect = () => {
  const { slug } = useParams<{ slug: string }>();
  return <RouterNavigate to={`/projects/${slug}`} replace />;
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
const Services = lazy(() => import("./pages/Services"));
const ServiceDetail = lazy(() => import("./pages/ServiceDetail"));
const Search = lazy(() => import("./pages/Search"));
const Blog = lazy(() => import("./pages/Blog"));
const BlogPost = lazy(() => import("./pages/BlogPost"));
const Notices = lazy(() => import("./pages/Notices"));
const Checkout = lazy(() => import("./pages/Checkout"));
const Payment = lazy(() => import("./pages/Payment"));
const PaymentSuccess = lazy(() => import("./pages/PaymentSuccess"));
const PaymentFail = lazy(() => import("./pages/PaymentFail"));
const SubscriptionCheckout = lazy(() => import("./pages/SubscriptionCheckout"));
const SubscriptionPayment = lazy(() => import("./pages/SubscriptionPayment"));
const SubscriptionSuccess = lazy(() => import("./pages/SubscriptionSuccess"));
const Orders = lazy(() => import("./pages/Orders"));
const OrderDetail = lazy(() => import("./pages/OrderDetail"));
const Profile = lazy(() => import("./pages/Profile"));
const Subscriptions = lazy(() => import("./pages/Subscriptions"));
const Notifications = lazy(() => import("./pages/Notifications"));
const TwoFactorSetup = lazy(() => import("./pages/TwoFactorSetup"));
const TwoFactorVerify = lazy(() => import("./pages/TwoFactorVerify"));
const Forbidden = lazy(() => import("./pages/Forbidden"));

// Lazy load (Code Split) - Version 2.0 pages
const About = lazy(() => import("./pages/About"));
const Roadmap = lazy(() => import("./pages/Roadmap"));
const Portfolio = lazy(() => import("./pages/Portfolio"));
const PortfolioDetail = lazy(() => import("./pages/PortfolioDetail"));
const CaseStudies = lazy(() => import("./pages/CaseStudies"));
const CaseStudyDetail = lazy(() => import("./pages/CaseStudyDetail"));
const Now = lazy(() => import("./pages/Now"));
const Lab = lazy(() => import("./pages/Lab"));
const Community = lazy(() => import("./pages/Community"));
const Status = lazy(() => import("./pages/Status"));

// Lazy load (Code Split) - Services Platform pages
const ServicesPage = lazy(() => import("./pages/services-platform/ServicesPage"));
const MVPServicePage = lazy(() => import("./pages/services-platform/MVPServicePage"));
const FullstackPage = lazy(() => import("./pages/services-platform/FullstackPage"));
const DesignPage = lazy(() => import("./pages/services-platform/DesignPage"));
const OperationsPage = lazy(() => import("./pages/services-platform/OperationsPage"));
// Minu Platform pages (구 COMPASS)
const MinuFindPage = lazy(() => import("./pages/services-platform/MinuFindPage"));
const MinuFramePage = lazy(() => import("./pages/services-platform/MinuFramePage"));
const MinuBuildPage = lazy(() => import("./pages/services-platform/MinuBuildPage"));
const MinuKeepPage = lazy(() => import("./pages/services-platform/MinuKeepPage"));
const MinuPlatformPage = lazy(() => import("./pages/services-platform/MinuPlatformPage"));
const InquiryRoute = lazy(() => import("./pages/connect/InquiryRoute"));
const AdminProductInquiries = lazy(() => import("./pages/admin/AdminProductInquiries"));
const AiOperatingPartnerPage = lazy(() => import("./pages/services-platform/AiOperatingPartnerPage"));
const FdePlatformPage = lazy(() => import("./pages/services-platform/FdePlatformPage"));
// Legacy COMPASS pages (하위 호환성)
const NavigatorPage = lazy(() => import("./pages/services-platform/NavigatorPage"));
const COMPASSPlatformPage = lazy(() => import("./pages/services-platform/COMPASSPlatformPage"));
const CartographerPage = lazy(() => import("./pages/services-platform/CartographerPage"));
const CaptainPage = lazy(() => import("./pages/services-platform/CaptainPage"));
const HarborPage = lazy(() => import("./pages/services-platform/HarborPage"));
const PricingPage = lazy(() => import("./pages/services-platform/PricingPage"));

// Lazy load (Code Split) - Hub pages (신규 IA 구조)
const ProjectsHub = lazy(() => import("./pages/projects/ProjectsHub"));
const StoriesHub = lazy(() => import("./pages/stories/StoriesHub"));
const Changelog = lazy(() => import("./pages/stories/Changelog"));
const NewsletterArchive = lazy(() => import("./pages/stories/NewsletterArchive"));
const NewsletterDetail = lazy(() => import("./pages/stories/NewsletterDetail"));
const ConnectHub = lazy(() => import("./pages/connect/ConnectHub"));

// Lazy load (Code Split) - Legal pages
const Terms = lazy(() => import("./pages/Terms"));
const Privacy = lazy(() => import("./pages/Privacy"));
const RefundPolicy = lazy(() => import("./pages/RefundPolicy"));
const ElectronicFinanceTerms = lazy(() => import("./pages/ElectronicFinanceTerms"));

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
              <CartDrawer />
              <CommandPalette />
              <Suspense fallback={null}>
                <AIChatWidget />
              </Suspense>
              <PWAInstallPrompt />
              <PWAUpdatePrompt />
              <Suspense fallback={<LoadingFallback />}>
                <Routes>
                {/* Public Routes */}
                <Route path="/" element={<Index />} />
                <Route path="/services" element={<Services />} />
                <Route path="/services/:id" element={<ServiceDetail />} /> {/* :id is treated as slug */}
                <Route path="/search" element={<Search />} />
                {/* /blog, /blog/:slug, /notices는 리디렉션 섹션에서 처리 */}
                <Route path="/checkout" element={<Checkout />} />
                <Route path="/checkout/payment" element={<Payment />} />
                <Route path="/checkout/payment/kakao/success" element={<PaymentSuccess />} />
                <Route path="/checkout/payment/toss/success" element={<PaymentSuccess />} />
                <Route path="/checkout/payment/kakao/fail" element={<PaymentFail />} />
                <Route path="/checkout/payment/kakao/cancel" element={<PaymentFail />} />
                <Route path="/checkout/payment/toss/fail" element={<PaymentFail />} />
                <Route path="/subscription/checkout" element={<SubscriptionCheckout />} />
                <Route path="/subscription/payment" element={<SubscriptionPayment />} />
                <Route path="/subscription/success" element={<SubscriptionSuccess />} />
                <Route path="/subscription/fail" element={<PaymentFail />} />
                <Route path="/orders" element={<Orders />} />
                <Route path="/orders/:id" element={<OrderDetail />} />
                <Route path="/profile" element={<Profile />} />
                <Route path="/profile/subscriptions" element={<Subscriptions />} />
                <Route path="/notifications" element={<Notifications />} />
                <Route path="/login" element={<Login />} />
                <Route path="/auth/callback" element={<AuthCallback />} />
                <Route path="/2fa/setup" element={<TwoFactorSetup />} />
                <Route path="/2fa/verify" element={<TwoFactorVerify />} />
                <Route path="/forbidden" element={<Forbidden />} />

                {/* Redirects - 기존 URL 호환성 (신규 IA 구조로 리디렉션) */}
                <Route path="/about" element={<Navigate to="/" replace />} />
                <Route path="/roadmap" element={<Navigate to="/projects?tab=roadmap" replace />} />
                <Route path="/portfolio" element={<Navigate to="/projects" replace />} />
                <Route path="/portfolio/:slug" element={<PortfolioRedirect />} />
                <Route path="/lab" element={<Navigate to="/projects?tab=lab" replace />} />
                <Route path="/work-with-us" element={<Navigate to="/connect/inquiry" replace />} />
                <Route path="/blog" element={<Navigate to="/stories/blog" replace />} />
                <Route path="/notices" element={<Navigate to="/stories/notices" replace />} />
                <Route path="/community" element={<Navigate to="/connect/community" replace />} />

                {/* Projects Hub - 신규 IA */}
                <Route path="/projects" element={<ProjectsHub />} />
                <Route path="/projects/:slug" element={<PortfolioDetail />} />

                {/* 수행 사례 */}
                <Route path="/cases" element={<CaseStudies />} />
                <Route path="/cases/:slug" element={<CaseStudyDetail />} />

                {/* Stories Hub - 신규 IA */}
                <Route path="/stories" element={<StoriesHub />} />
                <Route path="/stories/blog" element={<Blog />} />
                <Route path="/stories/blog/:slug" element={<BlogPost />} />
                <Route path="/stories/notices" element={<Notices />} />
                <Route path="/stories/changelog" element={<Changelog />} />
                <Route path="/stories/newsletter" element={<NewsletterArchive />} />
                <Route path="/stories/newsletter/:id" element={<NewsletterDetail />} />

                {/* Connect Hub - 신규 IA */}
                <Route path="/connect" element={<ConnectHub />} />
                <Route path="/connect/inquiry" element={<InquiryRoute />} />
                <Route path="/connect/community" element={<Community />} />

                {/* Version 2.0 Routes - 유지되는 라우트 */}
                <Route path="/now" element={<Now />} />
                <Route path="/status" element={<Status />} />

                {/* Services Platform Routes */}
                <Route path="/services-platform" element={<ServicesPage />} />
                <Route path="/services/development/mvp" element={<MVPServicePage />} />
                <Route path="/services/development/fullstack" element={<FullstackPage />} />
                <Route path="/services/development/design" element={<DesignPage />} />
                <Route path="/services/development/operations" element={<OperationsPage />} />
                <Route path="/services/ai-operating-partner" element={<AiOperatingPartnerPage />} />
                {/* Minu Platform Routes (신규) */}
                {/* FDE Platform 소개: VITE_FEATURE_KFDE_STUDIO 가 'true' 일 때만 공개 */}
                {features.fdePlatform && (
                  <Route path="/services/fde-platform" element={<FdePlatformPage />} />
                )}
                {/* 종전 주소(K-FDE Studio)는 새 주소로 보낸다 */}
                {features.fdePlatform && (
                  <Route path="/services/kfde-studio" element={<Navigate to="/services/fde-platform" replace />} />
                )}
                <Route path="/services/minu" element={<MinuPlatformPage />} />
                <Route path="/services/minu/find" element={<MinuFindPage />} />
                <Route path="/services/minu/frame" element={<MinuFramePage />} />
                <Route path="/services/minu/build" element={<MinuBuildPage />} />
                <Route path="/services/minu/keep" element={<MinuKeepPage />} />

                {/* Legacy COMPASS Routes (하위 호환성) */}
                <Route path="/services/compass" element={<COMPASSPlatformPage />} />
                <Route path="/services/compass/navigator" element={<NavigatorPage />} />
                <Route path="/services/compass/cartographer" element={<CartographerPage />} />
                <Route path="/services/compass/captain" element={<CaptainPage />} />
                <Route path="/services/compass/harbor" element={<HarborPage />} />

                {/* Toss Payments Review URLs - Short aliases */}
                <Route path="/services/mvp" element={<MVPServicePage />} />
                <Route path="/services/fullstack" element={<FullstackPage />} />
                <Route path="/services/design" element={<DesignPage />} />
                <Route path="/services/operations" element={<OperationsPage />} />

                <Route path="/pricing" element={<PricingPage />} />

                {/* Legal Routes */}
                <Route path="/terms" element={<Terms />} />
                <Route path="/privacy" element={<Privacy />} />
                <Route path="/refund-policy" element={<RefundPolicy />} />
                <Route path="/electronic-finance-terms" element={<ElectronicFinanceTerms />} />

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
