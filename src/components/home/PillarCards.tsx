/**
 * 제품·서비스 소개 카드: FDE Platform, AI Ready Data Platform, AI 운영 파트너
 *
 * 홈과 서비스 요약 화면이 함께 쓴다. 문구는 각 소개 페이지의 공개 문구 파일에서 그대로 가져온다.
 * - FDE Platform 카드는 공개 설정(VITE_FEATURE_KFDE_STUDIO)이 켜져 있을 때만 보인다.
 * - AI Ready Data Platform 과 AI 운영 파트너 카드는 소개 페이지가 한국어 화면만 있어서 한국어 화면에서만 보인다.
 */

import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { features } from "@/config/features";
import { ARDP_PATH, ardpCopy } from "@/data/products/ardp";
import { FDE_PLATFORM_PATH } from "@/data/products/fde-platform";
import { getFdePlatformCopy } from "@/data/products/fde-platform.en";
import { AI_OPERATING_PARTNER_PATH, aiOperatingPartnerCopy } from "@/data/services/ai-operating-partner";
import { useSiteText } from "@/lib/site-text";

interface PillarCardsProps {
  className?: string;
}

export function PillarCards({ className = "" }: PillarCardsProps) {
  const { tx, locale } = useSiteText();
  const fdeCopy = getFdePlatformCopy(locale);

  return (
    <div className={`grid gap-6 md:grid-cols-2 ${className}`} data-testid="pillar-cards">
      {features.fdePlatform && (
        <Card className="hover-lift transition-all flex flex-col" data-testid="pillar-fde-platform">
          <CardHeader className="flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="emphasis">{fdeCopy.stage}</Badge>
              <span className="text-sm text-muted-foreground">{fdeCopy.footer[2]}</span>
            </div>
            <CardTitle className="text-2xl leading-8">{fdeCopy.name}</CardTitle>
            <CardDescription className="text-base">{fdeCopy.tagline}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" className="group">
              <Link to={FDE_PLATFORM_PATH}>
                {tx("자세히 보기")}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {locale === "ko" && (
        <Card className="hover-lift transition-all flex flex-col" data-testid="pillar-ardp">
          <CardHeader className="flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="emphasis">{ardpCopy.badge}</Badge>
              <span className="text-sm text-muted-foreground">{ardpCopy.provider}</span>
            </div>
            <CardTitle className="text-2xl leading-8">{ardpCopy.name}</CardTitle>
            <CardDescription className="text-base">{ardpCopy.cardSummary}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" className="group">
              <Link to={ARDP_PATH}>
                {tx("자세히 보기")}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}

      {locale === "ko" && (
        <Card className="hover-lift transition-all flex flex-col" data-testid="pillar-ai-operating-partner">
          <CardHeader className="flex-1">
            <CardTitle className="text-2xl leading-8">{aiOperatingPartnerCopy.name}</CardTitle>
            <CardDescription className="text-base">{aiOperatingPartnerCopy.cardSummary}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" className="group">
              <Link to={AI_OPERATING_PARTNER_PATH}>
                {tx("자세히 보기")}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default PillarCards;
