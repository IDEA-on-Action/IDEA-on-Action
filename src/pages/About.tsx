import { Helmet } from "react-helmet-async";
import { Link } from "react-router-dom";
import { ArrowRight, Building2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageLayout, HeroSection, Section } from "@/components/layouts";
import { PillarCards } from "@/components/home/PillarCards";
import { useSiteText } from "@/lib/site-text";

/**
 * 회사 소개
 *
 * 회사 이름과 하는 일(두 축), 대표 소개, 사업자 정보, 연락처만 싣는다.
 * 대표 소개 문구는 프로필 기준 문구(IOA-MKT-005 4절 짧은 소개)를 그대로 쓴다.
 * 실적 수치나 근거가 없는 소개 문구는 넣지 않는다.
 * 영어 화면은 같은 내용을 옮긴 것이다.
 */
const BUSINESS_INFO: Array<{ label: string; value: string }> = [
  { label: "상호", value: "생각과 행동 (IDEA on Action)" },
  { label: "대표자", value: "서민원" },
  { label: "사업자등록번호", value: "537-05-01511" },
  { label: "주소", value: "경기도 시흥시 대은로104번길 11 (은행동, 우남아파트) 103동 601호" },
  { label: "이메일", value: "sinclair.seo@ideaonaction.ai" },
];

const About = () => {
  const { tx } = useSiteText();
  return (
    <>
      <Helmet>
        <title>{tx("회사 소개 - IDEA on Action")}</title>
        <meta
          name="description"
          content={tx("생각과행동은 FDE Platform과 AI 운영 파트너, 두 가지에 집중합니다.")}
        />
        <meta property="og:title" content={tx("회사 소개 - IDEA on Action")} />
        <meta
          property="og:description"
          content={tx("생각과행동은 FDE Platform과 AI 운영 파트너, 두 가지에 집중합니다.")}
        />
        <meta property="og:type" content="website" />
      </Helmet>

      <PageLayout>
        <HeroSection
          badge={{ icon: Building2, text: "KEEP AWAKE, LIVE PASSIONATE" }}
          title={tx("회사 소개")}
          description={
            <p className="text-lg md:text-xl">
              {tx("생각과행동은 FDE Platform과 AI 운영 파트너, 두 가지에 집중합니다.")}
            </p>
          }
        />

        <Section maxWidth="6xl">
          <h2 className="text-3xl md:text-4xl font-bold mb-6">{tx("하는 일")}</h2>
          <PillarCards />
        </Section>

        <Section maxWidth="4xl">
          <h2 className="text-3xl md:text-4xl font-bold mb-6">{tx("대표 소개")}</h2>
          <Card className="p-6" data-testid="about-founder">
            <h3 className="text-lg font-bold leading-7">{tx("서민원")}</h3>
            <p className="text-sm text-muted-foreground">{tx("생각과행동 대표")}</p>
            <p className="mt-4 break-keep">
              {tx(
                "25년 동안 금융, 공공, 의료, 물류 분야에서 PM과 CTO로 일했습니다. 지금은 생각과행동 대표로서 온톨로지 기반 AI 에이전트 플랫폼 FDE Platform과 데이터 플랫폼 ARDP를 만들고, 회사 업무에 에이전트를 직접 붙여 운영합니다."
              )}
            </p>
          </Card>
        </Section>

        <Section maxWidth="4xl" variant="muted">
          <h2 className="text-3xl md:text-4xl font-bold mb-6">{tx("사업자 정보")}</h2>
          <Card className="glass-card p-6">
            <dl className="grid gap-4 sm:grid-cols-[10rem_1fr] text-sm">
              {BUSINESS_INFO.map((row) => (
                <div key={row.label} className="contents">
                  <dt className="font-semibold">{tx(row.label)}</dt>
                  <dd className="text-muted-foreground">{tx(row.value)}</dd>
                </div>
              ))}
            </dl>
          </Card>
        </Section>

        <Section maxWidth="4xl">
          <div className="text-center space-y-6">
            <h2 className="text-3xl md:text-4xl font-bold">{tx("문의하기")}</h2>
            <p className="text-muted-foreground">
              {tx("도입이나 사전 상담이 필요하시면 문의 페이지에서 연락해 주세요.")}
            </p>
            <div className="flex flex-wrap justify-center gap-3">
              <Button asChild>
                <Link to="/connect/inquiry">
                  {tx("문의하기")}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/cases">{tx("수행 사례 보기")}</Link>
              </Button>
            </div>
          </div>
        </Section>
      </PageLayout>
    </>
  );
};

export default About;
