import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import { ArrowRight, Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageLayout, HeroSection, Section } from "@/components/layouts";
import { PillarCards } from "@/components/home/PillarCards";

/**
 * 회사 소개
 *
 * 회사 이름과 하는 일(두 축), 사업자 정보, 연락처만 싣는다.
 * 실적 수치나 근거가 없는 소개 문구는 넣지 않는다.
 * 영어 화면은 3단계 작업에서 다룬다(지금은 한국어 본문).
 */
const BUSINESS_INFO: Array<{ label: string; value: string }> = [
  { label: "상호", value: "생각과 행동 (IDEA on Action)" },
  { label: "대표자", value: "서민원" },
  { label: "사업자등록번호", value: "537-05-01511" },
  { label: "주소", value: "경기도 시흥시 대은로104번길 11 (은행동, 우남아파트) 103동 601호" },
  { label: "이메일", value: "sinclair.seo@ideaonaction.ai" },
];

const About = () => {
  return (
    <>
      <Helmet>
        <title>회사 소개 - IDEA on Action</title>
        <meta
          name="description"
          content="생각과행동은 FDE Platform과 AI 운영 파트너, 두 가지에 집중합니다."
        />
        <meta property="og:title" content="회사 소개 - IDEA on Action" />
        <meta
          property="og:description"
          content="생각과행동은 FDE Platform과 AI 운영 파트너, 두 가지에 집중합니다."
        />
        <meta property="og:type" content="website" />
      </Helmet>

      <PageLayout>
        <HeroSection
          badge={{ icon: Building2, text: "KEEP AWAKE, LIVE PASSIONATE" }}
          title="회사 소개"
          description={
            <p className="text-lg md:text-xl">
              생각과행동은 FDE Platform과 AI 운영 파트너, 두 가지에 집중합니다.
            </p>
          }
        />

        <Section maxWidth="6xl">
          <h2 className="text-2xl md:text-3xl font-bold mb-6">하는 일</h2>
          <PillarCards />
        </Section>

        <Section maxWidth="4xl" variant="muted">
          <h2 className="text-2xl md:text-3xl font-bold mb-6">사업자 정보</h2>
          <Card className="glass-card p-6">
            <dl className="grid gap-4 sm:grid-cols-[10rem_1fr] text-sm">
              {BUSINESS_INFO.map((row) => (
                <div key={row.label} className="contents">
                  <dt className="font-semibold">{row.label}</dt>
                  <dd className="text-muted-foreground">{row.value}</dd>
                </div>
              ))}
            </dl>
          </Card>
        </Section>

        <Section maxWidth="4xl">
          <div className="text-center space-y-6">
            <h2 className="text-2xl md:text-3xl font-bold">문의하기</h2>
            <p className="text-muted-foreground">
              도입이나 사전 상담이 필요하시면 문의 페이지에서 연락해 주세요.
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Button asChild className="bg-gradient-primary hover:opacity-90">
                <Link to="/connect/inquiry">
                  문의하기
                  <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/cases">수행 사례 보기</Link>
              </Button>
            </div>
          </div>
        </Section>
      </PageLayout>
    </>
  );
};

export default About;
