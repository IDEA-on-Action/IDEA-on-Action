/**
 * Services Page
 *
 * 제품·서비스 요약 화면: 두 축(FDE Platform, AI 운영 파트너) 카드만 보여 준다.
 * 종전의 서비스 카탈로그(등록형 서비스 목록)는 내렸다.
 */

import Header from '@/components/Header'
import Footer from '@/components/Footer'
import { SEO } from '@/components/shared/SEO'
import { PillarCards } from '@/components/home/PillarCards'
import { useSiteText } from '@/lib/site-text'

export default function Services() {
  const { tx } = useSiteText()

  return (
    <>
      <SEO
        title={tx("제품·서비스")}
        description={tx("생각과행동은 FDE Platform과 AI 운영 파트너, 두 가지에 집중합니다.")}
        canonical="/services"
        ogType="website"
        breadcrumbs={[
          { name: tx('홈'), url: '/' },
          { name: tx('제품·서비스'), url: '/services' }
        ]}
      />

      <div className="min-h-screen flex flex-col bg-gradient-to-br from-background via-background to-primary/5">
        <Header />

        <main id="main-content" className="flex-1 container mx-auto px-4 pt-24 pb-16 space-y-12" aria-label={tx("제품·서비스")}>
          <div className="text-center space-y-4">
            <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              {tx("제품·서비스")}
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              {tx("생각과행동은 FDE Platform과 AI 운영 파트너, 두 가지에 집중합니다.")}
            </p>
          </div>

          <section aria-label={tx("제품 소개")} className="max-w-5xl mx-auto w-full">
            <PillarCards />
          </section>
        </main>

        <Footer />
      </div>
    </>
  )
}
