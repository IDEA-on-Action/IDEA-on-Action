import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import PageLayout from "@/components/layouts/PageLayout";
import { SEO } from "@/components/shared/SEO";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ARDP_FEATURES_ID, ARDP_INQUIRY_PATH, ARDP_PATH, ardpCopy as copy } from "@/data/products/ardp";

/**
 * AI Ready Data Platform(ARDP) 소개 페이지
 *
 * 구역 순서는 게시 자료(ARDP-MKT-001) 1절의 권장 배치를 따릅니다.
 * 구성도 구역은 그림 파일을 받은 뒤에 기능 구역 아래에 넣습니다.
 */

function InquiryButton() {
  return (
    <Button asChild size="lg">
      <Link to={ARDP_INQUIRY_PATH}>
        {copy.inquiryButton}
        <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
      </Link>
    </Button>
  );
}

function StatusBadge({ included, children }: { included: boolean; children: string }) {
  return (
    <Badge
      variant="outline"
      className={
        included
          ? "border-primary/60 bg-primary/10 px-3 py-1 text-primary"
          : "border-amber-600/60 bg-amber-500/10 px-3 py-1 text-amber-700 dark:text-amber-300"
      }
    >
      {children}
    </Badge>
  );
}

export default function ArdpPage() {
  return (
    <PageLayout maxWidth="xl">
      <SEO
        title={copy.seoTitle}
        description={copy.seoDescription}
        keywords={[...copy.keywords]}
        canonical={ARDP_PATH}
        ogType="product"
        breadcrumbs={[
          { name: "홈", url: "/" },
          { name: "서비스", url: "/services" },
          { name: copy.name, url: ARDP_PATH },
        ]}
      />

      <div className="mx-auto flex max-w-5xl flex-col gap-16 break-keep">
        {/* 1. 히어로 */}
        <header className="flex flex-col gap-5">
          <p className="font-mono text-sm tracking-wider text-primary">
            {copy.name} ({copy.shortName})
          </p>
          <h1 className="text-4xl font-bold tracking-tight md:text-5xl">{copy.hero.title}</h1>
          <p className="max-w-3xl text-lg text-muted-foreground md:text-xl">{copy.hero.body}</p>
          <div className="flex flex-wrap items-center gap-3">
            <Badge
              variant="outline"
              className="border-amber-600/60 bg-amber-500/10 px-3 py-1 text-amber-700 dark:text-amber-300"
            >
              {copy.badge}
            </Badge>
            <span className="text-sm text-muted-foreground">{copy.provider}</span>
          </div>
          <div className="flex flex-wrap gap-3">
            <InquiryButton />
            <Button asChild variant="outline" size="lg">
              <a href={`#${ARDP_FEATURES_ID}`}>{copy.featuresButton}</a>
            </Button>
          </div>
        </header>

        {/* 2. 문제 제기 */}
        <section aria-labelledby="ardp-problems" className="flex flex-col gap-4">
          <h2 id="ardp-problems" className="text-2xl font-semibold md:text-3xl">
            {copy.problems.title}
          </h2>
          <div className="grid gap-4 md:grid-cols-3">
            {copy.problems.items.map((item) => (
              <Card key={item.title}>
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg">{item.title}</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground md:text-base">{item.body}</CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* 3. 핵심 가치 */}
        <section aria-labelledby="ardp-values" className="flex flex-col gap-4">
          <h2 id="ardp-values" className="text-2xl font-semibold md:text-3xl">
            {copy.values.title}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {copy.values.items.map((item) => (
              <Card key={item.title} className="border-primary/30">
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg">{item.title}</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground md:text-base">{item.body}</CardContent>
              </Card>
            ))}
          </div>
        </section>

        {/* 4. 주요 기능 */}
        <section aria-labelledby={ARDP_FEATURES_ID} className="flex scroll-mt-24 flex-col gap-4">
          <h2 id={ARDP_FEATURES_ID} className="text-2xl font-semibold md:text-3xl">
            {copy.features.title}
          </h2>
          <p className="border-l-4 border-amber-600/70 bg-amber-500/10 px-4 py-3 text-sm">{copy.features.note}</p>
          <ul className="grid gap-4 md:grid-cols-2">
            {copy.features.modules.map((module) => (
              <li key={module.name} data-testid="ardp-module" className="flex flex-col gap-3 rounded-lg border bg-card p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h3 className="text-lg font-semibold">{module.name}</h3>
                  <StatusBadge included={module.included}>{module.status}</StatusBadge>
                </div>
                <p>{module.description}</p>
                {module.screens && (
                  <p className="text-sm text-muted-foreground">
                    <span className="font-semibold">{copy.features.screensLabel}: </span>
                    {module.screens}
                  </p>
                )}
                {module.planned && (
                  <p className="rounded-md bg-muted/60 px-3 py-2 text-sm">
                    <span className="font-semibold">{copy.features.plannedLabel}: </span>
                    {module.planned}
                  </p>
                )}
              </li>
            ))}
          </ul>
          <dl className="mt-2 flex flex-col gap-3">
            {copy.features.extras.map((extra) => (
              <div key={extra.title} className="rounded-lg border border-dashed p-4">
                <dt className="font-semibold">{extra.title}</dt>
                <dd className="mt-1 text-sm text-muted-foreground md:text-base">{extra.body}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* 5. 도입 효과와 대상 고객 */}
        <section aria-labelledby="ardp-effects" className="flex flex-col gap-4">
          <h2 id="ardp-effects" className="text-2xl font-semibold md:text-3xl">
            {copy.effects.title}
          </h2>
          <h3 className="text-xl font-semibold">{copy.effects.effectsTitle}</h3>
          <p className="text-sm text-muted-foreground">{copy.effects.effectsNote}</p>
          <div className="grid gap-4 sm:grid-cols-2">
            {copy.effects.items.map((item) => (
              <Card key={item.title}>
                <CardHeader className="pb-3">
                  <CardTitle className="text-lg">{item.title}</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground md:text-base">{item.body}</CardContent>
              </Card>
            ))}
          </div>

          <h3 className="mt-6 text-xl font-semibold">{copy.effects.fitTitle}</h3>
          <ul className="grid gap-3 md:grid-cols-2">
            {copy.effects.fitItems.map((item) => (
              <li key={item} className="flex items-start gap-3 rounded-lg border bg-card p-4">
                <CheckCircle2 className="mt-0.5 h-5 w-5 flex-shrink-0 text-primary" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <h3 className="mt-6 text-xl font-semibold">{copy.effects.scenariosTitle}</h3>
          <div className="overflow-x-auto rounded-lg border bg-card">
            <table className="w-full min-w-[620px] border-collapse text-sm md:text-base">
              <caption className="sr-only">{copy.effects.scenariosTitle}</caption>
              <thead>
                <tr className="border-b bg-muted/50">
                  {copy.effects.scenarioHeaders.map((header) => (
                    <th key={header} scope="col" className="px-4 py-3 text-left text-sm font-semibold text-muted-foreground">
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {copy.effects.scenarios.map(([name, flow]) => (
                  <tr key={name} className="border-b last:border-b-0">
                    <th scope="row" className="px-4 py-3 text-left align-top font-semibold">
                      {name}
                    </th>
                    <td className="px-4 py-3 align-top">{flow}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* 6. 도입 방식 */}
        <section aria-labelledby="ardp-adoption" className="flex flex-col gap-4">
          <h2 id="ardp-adoption" className="text-2xl font-semibold md:text-3xl">
            {copy.adoption.title}
          </h2>
          <div className="overflow-x-auto rounded-lg border bg-card">
            <table className="w-full min-w-[520px] border-collapse text-sm md:text-base">
              <caption className="sr-only">{copy.adoption.title}</caption>
              <thead>
                <tr className="border-b bg-muted/50">
                  {copy.adoption.headers.map((header) => (
                    <th key={header} scope="col" className="px-4 py-3 text-left text-sm font-semibold text-muted-foreground">
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {copy.adoption.rows.map(([item, content]) => (
                  <tr key={item} className="border-b last:border-b-0">
                    <th scope="row" className="whitespace-nowrap px-4 py-3 text-left align-top font-semibold">
                      {item}
                    </th>
                    <td className="px-4 py-3 align-top">{content}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* 7. FAQ */}
        <section aria-labelledby="ardp-faq" className="flex flex-col gap-4">
          <h2 id="ardp-faq" className="text-2xl font-semibold md:text-3xl">
            {copy.faq.title}
          </h2>
          <dl className="flex flex-col gap-4">
            {copy.faq.items.map((item) => (
              <div key={item.question} className="rounded-lg border bg-card p-5">
                <dt className="font-semibold">{item.question}</dt>
                <dd className="mt-2 text-muted-foreground">{item.answer}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* 8. 문의 */}
        <section aria-labelledby="ardp-inquiry">
          <div className="flex flex-col gap-4 rounded-lg border border-primary bg-card p-6">
            <h2 id="ardp-inquiry" className="text-2xl font-semibold md:text-3xl">
              {copy.inquiry.title}
            </h2>
            <p className="max-w-3xl">{copy.inquiry.body}</p>
            <div>
              <InquiryButton />
            </div>
          </div>
        </section>

        <footer className="border-t pt-4 text-sm text-muted-foreground">{copy.provider}</footer>
      </div>
    </PageLayout>
  );
}
