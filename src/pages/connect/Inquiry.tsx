import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import { ArrowRight, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageLayout, HeroSection, Section } from "@/components/layouts";
import { features } from "@/config/features";
import { FDE_PLATFORM_INQUIRY_PATH } from "@/data/products/fde-platform";
import { isProductInquiryOpen } from "@/data/products/product-inquiry";
import { useSiteText } from "@/lib/site-text";

const INQUIRY_EMAIL = "sinclair.seo@ideaonaction.ai";

const mailto = (subject: string) =>
  `mailto:${INQUIRY_EMAIL}?subject=${encodeURIComponent(subject)}`;

/**
 * 문의하기
 *
 * 문의 경로를 한 화면에 모은다.
 * - FDE Platform: 제품 문의 양식이 열려 있으면 양식으로, 아니면 메일로 안내한다.
 * - ARDP Beta 참여, AI 운영 파트너(한국어 화면)와 그 밖의 문의: 메일로 안내한다.
 * 하나의 양식으로 합치는 작업은 Workers API 변경이 필요해서 뒤 단계에서 한다.
 */
const Inquiry = () => {
  const { tx, locale } = useSiteText();
  const productFormOpen = isProductInquiryOpen();

  return (
    <>
      <Helmet>
        <title>{tx("문의하기 - IDEA on Action")}</title>
        <meta
          name="description"
          content={tx("도입이나 사전 상담이 필요하시면 문의 페이지에서 연락해 주세요.")}
        />
        <meta property="og:title" content={tx("문의하기 - IDEA on Action")} />
        <meta property="og:type" content="website" />
      </Helmet>

      <PageLayout>
        <HeroSection
          badge={{ icon: Mail, text: "Contact" }}
          title={tx("문의하기")}
          description={
            <p className="text-lg md:text-xl">
              {tx("문의하실 내용에 맞는 경로를 골라 주세요.")}
            </p>
          }
        />

        <Section maxWidth="6xl">
          <div className="grid gap-6 md:grid-cols-2">
            {features.fdePlatform && (
              <Card className="flex flex-col" data-testid="inquiry-fde-platform">
                <CardHeader className="flex-1">
                  <CardTitle className="text-xl">{tx("FDE Platform 도입 문의")}</CardTitle>
                  <CardDescription>
                    {productFormOpen
                      ? tx("문의 양식에 내용을 남겨 주시면 확인한 뒤 연락드립니다.")
                      : tx("메일로 문의 내용을 보내 주시면 확인한 뒤 연락드립니다.")}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {productFormOpen ? (
                    <Button asChild className="bg-gradient-primary hover:opacity-90">
                      <Link to={FDE_PLATFORM_INQUIRY_PATH}>
                        {tx("문의 양식 열기")}
                        <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                      </Link>
                    </Button>
                  ) : (
                    <Button asChild variant="outline">
                      <a href={mailto("FDE Platform 도입 문의")}>
                        <Mail className="mr-2 h-4 w-4" aria-hidden="true" />
                        {tx("메일 보내기")}
                      </a>
                    </Button>
                  )}
                </CardContent>
              </Card>
            )}

            {locale === "ko" && (
              <Card className="flex flex-col" data-testid="inquiry-ardp">
                <CardHeader className="flex-1">
                  <CardTitle className="text-xl">{tx("ARDP Beta 참여 문의")}</CardTitle>
                  <CardDescription>
                    {tx("소속, 관심 기능, 데이터 환경(사내 서버 또는 클라우드)을 메일로 보내 주시면 확인한 뒤 연락드립니다.")}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button asChild variant="outline">
                    <a href={mailto("ARDP Beta 참여 문의")}>
                      <Mail className="mr-2 h-4 w-4" aria-hidden="true" />
                      {tx("메일 보내기")}
                    </a>
                  </Button>
                </CardContent>
              </Card>
            )}

            {locale === "ko" && (
              <Card className="flex flex-col" data-testid="inquiry-ai-operating-partner">
                <CardHeader className="flex-1">
                  <CardTitle className="text-xl">{tx("AI 운영 파트너 사전 상담")}</CardTitle>
                  <CardDescription>
                    {tx("메일로 문의 내용을 보내 주시면 확인한 뒤 연락드립니다.")}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Button asChild variant="outline">
                    <a href={mailto("AI 운영 파트너 사전 상담 문의")}>
                      <Mail className="mr-2 h-4 w-4" aria-hidden="true" />
                      {tx("메일 보내기")}
                    </a>
                  </Button>
                </CardContent>
              </Card>
            )}

            <Card className="flex flex-col" data-testid="inquiry-general">
              <CardHeader className="flex-1">
                <CardTitle className="text-xl">{tx("그 밖의 문의")}</CardTitle>
                <CardDescription>
                  {tx("메일로 문의 내용을 보내 주시면 확인한 뒤 연락드립니다.")}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button asChild variant="outline">
                  <a href={mailto("문의")}>
                    <Mail className="mr-2 h-4 w-4" aria-hidden="true" />
                    {tx("메일 보내기")}
                  </a>
                </Button>
              </CardContent>
            </Card>
          </div>

          <p className="mt-8 text-center text-sm text-muted-foreground">
            {tx("메일 주소")}: <a className="underline" href={`mailto:${INQUIRY_EMAIL}`}>{INQUIRY_EMAIL}</a>
          </p>
        </Section>
      </PageLayout>
    </>
  );
};

export default Inquiry;
