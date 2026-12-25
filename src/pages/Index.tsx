import { Suspense, lazy, useEffect } from "react";
import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import Header from "@/components/Header";
import Hero from "@/components/Hero";
import Footer from "@/components/Footer";
import { PillarCards } from "@/components/home/PillarCards";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  CASE_CATEGORY_LABELS,
  CASE_STAGE_LABELS,
  getCaseStudiesBySection,
} from "@/data/case-studies";
import { localizeCaseStudy } from "@/data/case-studies.en";
import { analytics } from "@/lib/analytics";
import { generateOrganizationSchema, generateWebSiteSchema, injectJsonLd } from "@/lib/json-ld";
import { useSiteText } from "@/lib/site-text";

const LatestPosts = lazy(() => import("@/components/home/LatestPosts"));

// 홈에 보여 주는 수행 사례 수
const HOME_CASE_COUNT = 3;

/**
 * 홈
 *
 * 두 축(FDE Platform, AI 운영 파트너) 소개, 수행 사례 일부, 최근 소식, 문의 안내로 구성한다.
 */
const Index = () => {
  const { tx, locale } = useSiteText();

  // GA4: 홈 페이지 조회 이벤트
  useEffect(() => {
    analytics.viewHome();
  }, []);

  const homeCases = getCaseStudiesBySection("company")
    .slice(0, HOME_CASE_COUNT)
    .map((item) => localizeCaseStudy(item, locale));

  return (
    <div className="min-h-screen gradient-bg text-foreground">
      <Helmet>
        <title>{tx("IDEA on Action - FDE Platform과 AI 운영 파트너")}</title>
        <meta
          name="description"
          content={tx("생각과행동은 FDE Platform과 AI 운영 파트너, 두 가지에 집중합니다.")}
        />

        {/* Open Graph */}
        <meta property="og:title" content={tx("IDEA on Action - FDE Platform과 AI 운영 파트너")} />
        <meta property="og:description" content={tx("생각과행동은 FDE Platform과 AI 운영 파트너, 두 가지에 집중합니다.")} />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={`https://www.ideaonaction.ai${locale === "ko" ? "/" : `/${locale}`}`} />
        <meta property="og:image" content="https://www.ideaonaction.ai/og-image.png?v=2" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />

        {/* Twitter Card */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={tx("IDEA on Action - FDE Platform과 AI 운영 파트너")} />
        <meta name="twitter:description" content={tx("생각과행동은 FDE Platform과 AI 운영 파트너, 두 가지에 집중합니다.")} />
        <meta name="twitter:image" content="https://www.ideaonaction.ai/og-image.png?v=2" />

        {/* JSON-LD Structured Data - Organization */}
        <script type="application/ld+json">
          {injectJsonLd(generateOrganizationSchema())}
        </script>

        {/* JSON-LD Structured Data - WebSite */}
        <script type="application/ld+json">
          {injectJsonLd(generateWebSiteSchema())}
        </script>
      </Helmet>
      <Header />
      <main id="main-content">
        <Hero />

        {/* 두 축 소개 */}
        <section className="py-20 px-4" aria-labelledby="home-pillars-title">
          <div className="container mx-auto max-w-6xl">
            <h2 id="home-pillars-title" className="text-3xl md:text-4xl font-bold text-center mb-10">
              {tx("하는 일")}
            </h2>
            <PillarCards />
          </div>
        </section>

        {/* 수행 사례 */}
        <section className="py-20 px-4 bg-muted/30" aria-labelledby="home-cases-title">
          <div className="container mx-auto max-w-6xl">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
              <h2 id="home-cases-title" className="text-3xl md:text-4xl font-bold">
                {tx("수행 사례")}
              </h2>
              <Button asChild variant="outline" className="group">
                <Link to="/cases">
                  {tx("수행 사례 모두 보기")}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </Link>
              </Button>
            </div>
            <div className="grid gap-6 md:grid-cols-3">
              {homeCases.map((item) => (
                <Link key={item.slug} to={`/cases/${item.slug}`} data-testid="home-case-card">
                  <Card className="glass-card p-6 space-y-3 hover-lift h-full flex flex-col">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="emphasis">
                        {tx(CASE_STAGE_LABELS[item.stage])}
                      </Badge>
                      <Badge variant="outline">{tx(CASE_CATEGORY_LABELS[item.category])}</Badge>
                    </div>
                    <h3 className="text-lg font-bold line-clamp-2">{item.title}</h3>
                    <p className="text-sm text-muted-foreground line-clamp-3 flex-1">{item.summary}</p>
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* 최근 소식: 글이 한국어만 있어서 한국어 화면에서만 보인다 */}
        {locale === "ko" && (
          <Suspense fallback={null}>
            <LatestPosts />
          </Suspense>
        )}

        {/* 문의 안내 */}
        <section className="py-20 px-4 bg-muted/30" aria-labelledby="home-inquiry-title">
          <div className="container mx-auto max-w-3xl text-center space-y-6">
            <h2 id="home-inquiry-title" className="text-3xl md:text-4xl font-bold">
              {tx("문의하기")}
            </h2>
            <p className="text-lg text-muted-foreground">
              {tx("도입이나 사전 상담이 필요하시면 문의 페이지에서 연락해 주세요.")}
            </p>
            <Button asChild>
              <Link to="/connect/inquiry">
                {tx("문의하기")}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
};

export default Index;
