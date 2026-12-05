import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import PageLayout from "@/components/layouts/PageLayout";
import { SEO } from "@/components/shared/SEO";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  AI_OPERATING_PARTNER_INQUIRY_PATH,
  AI_OPERATING_PARTNER_PATH,
  AI_OPERATING_PARTNER_PRICING_ID,
  aiOperatingPartnerCopy as copy,
} from "@/data/services/ai-operating-partner";

export default function AiOperatingPartnerPage() {
  return (
    <PageLayout maxWidth="xl">
      <SEO
        title={copy.name}
        description={copy.tagline}
        keywords={["AI 업무 진단", "AI 업무 자동화", "AI 운영", "중소기업 AI 도입"]}
        canonical={AI_OPERATING_PARTNER_PATH}
        ogType="service"
        breadcrumbs={[
          { name: "홈", url: "/" },
          { name: "서비스", url: "/services" },
          { name: copy.name, url: AI_OPERATING_PARTNER_PATH },
        ]}
      />

      <div className="mx-auto flex max-w-5xl flex-col gap-16 break-keep">
        {/* 1. 첫 화면 */}
        <header className="flex flex-col gap-5">
          <p className="font-mono text-sm tracking-wider text-primary">{copy.eyebrow}</p>
          <h1 className="text-4xl font-bold tracking-tight md:text-5xl">{copy.title}</h1>
          <p className="max-w-3xl text-lg text-muted-foreground md:text-xl">{copy.tagline}</p>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link to={AI_OPERATING_PARTNER_INQUIRY_PATH}>
                {copy.inquiryButton}
                <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild variant="outline" size="lg">
              <a href={`#${AI_OPERATING_PARTNER_PRICING_ID}`}>{copy.pricingButton}</a>
            </Button>
          </div>
        </header>

        {/* 2. 이런 회사에 맞습니다 */}
        <section aria-labelledby="aop-fit" className="flex flex-col gap-4">
          <h2 id="aop-fit" className="text-2xl font-semibold md:text-3xl">
            {copy.fit.title}
          </h2>
          <ul className="grid gap-3 md:grid-cols-2">
            {copy.fit.items.map((item) => (
              <li key={item} className="flex items-start gap-3 rounded-lg border bg-card p-4">
                <CheckCircle2 className="mt-0.5 h-5 w-5 flex-shrink-0 text-primary" aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          <h3 className="mt-2 text-lg font-semibold">{copy.fit.notFitTitle}</h3>
          <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
            {copy.fit.notFitItems.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        {/* 3. 하는 일 */}
        <section aria-labelledby="aop-stages" className="flex flex-col gap-4">
          <h2 id="aop-stages" className="text-2xl font-semibold md:text-3xl">
            {copy.stages.title}
          </h2>
          <div className="grid gap-4 md:grid-cols-3">
            {copy.stages.items.map((stage) => (
              <Card key={stage.tag}>
                <CardHeader className="gap-1">
                  <span className="font-mono text-xs tracking-wide text-primary">{stage.tag}</span>
                  <CardTitle className="text-lg">{stage.title}</CardTitle>
                  <CardDescription className="text-base">{stage.description}</CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
        </section>

        {/* 4. 가격 */}
        <section
          id={AI_OPERATING_PARTNER_PRICING_ID}
          aria-labelledby="aop-pricing-title"
          className="flex scroll-mt-24 flex-col gap-4"
        >
          <h2 id="aop-pricing-title" className="text-2xl font-semibold md:text-3xl">
            {copy.pricing.title}
          </h2>
          <div className="overflow-x-auto rounded-lg border bg-card">
            <table className="w-full min-w-[640px] border-collapse text-sm md:text-base">
              <caption className="sr-only">{copy.pricing.title}</caption>
              <thead>
                <tr className="border-b bg-muted/50">
                  {copy.pricing.headers.map((header) => (
                    <th
                      key={header}
                      scope="col"
                      className="px-4 py-3 text-left text-sm font-semibold text-muted-foreground"
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {copy.pricing.rows.map(([product, price, content, condition]) => (
                  <tr key={product} className="border-b last:border-b-0">
                    <th scope="row" className="whitespace-nowrap px-4 py-3 text-left align-top font-semibold">
                      {product}
                    </th>
                    <td className="whitespace-nowrap px-4 py-3 align-top font-semibold text-primary">{price}</td>
                    <td className="px-4 py-3 align-top">{content}</td>
                    <td className="px-4 py-3 align-top text-muted-foreground">{condition}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            {copy.pricing.notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </section>

        {/* 5. 진행 순서 */}
        <section aria-labelledby="aop-process" className="flex flex-col gap-4">
          <h2 id="aop-process" className="text-2xl font-semibold md:text-3xl">
            {copy.process.title}
          </h2>
          <ol className="flex flex-col gap-3">
            {copy.process.steps.map((step, index) => (
              <li key={step.title} className="flex items-start gap-4 rounded-lg border bg-card p-4">
                <span
                  aria-hidden="true"
                  className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-primary font-bold text-primary-foreground"
                >
                  {index + 1}
                </span>
                <div>
                  <h3 className="font-semibold">{step.title}</h3>
                  <p className="text-muted-foreground">{step.description}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="text-sm text-muted-foreground">{copy.process.note}</p>
        </section>

        {/* 6. 자료 취급과 승인 원칙 */}
        <section aria-labelledby="aop-principles" className="flex flex-col gap-4">
          <h2 id="aop-principles" className="text-2xl font-semibold md:text-3xl">
            {copy.principles.title}
          </h2>
          <ul className="list-disc space-y-2 pl-5">
            {copy.principles.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        {/* 7. 자주 묻는 질문 */}
        <section aria-labelledby="aop-faq" className="flex flex-col gap-4">
          <h2 id="aop-faq" className="text-2xl font-semibold md:text-3xl">
            {copy.faq.title}
          </h2>
          <Accordion type="single" collapsible className="w-full">
            {copy.faq.items.map((item, index) => (
              <AccordionItem key={item.question} value={`faq-${index}`}>
                <AccordionTrigger className="text-left font-semibold">{item.question}</AccordionTrigger>
                <AccordionContent className="text-muted-foreground">{item.answer}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>

        {/* 8. 문의 */}
        <section aria-labelledby="aop-inquiry">
          <div className="flex flex-col gap-4 rounded-lg border border-primary bg-card p-6">
            <h2 id="aop-inquiry" className="text-2xl font-semibold md:text-3xl">
              {copy.inquiry.title}
            </h2>
            <p className="max-w-3xl">{copy.inquiry.body}</p>
            <div>
              <Button asChild size="lg">
                <Link to={AI_OPERATING_PARTNER_INQUIRY_PATH}>
                  {copy.inquiry.button}
                  <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </div>
        </section>
      </div>
    </PageLayout>
  );
}
