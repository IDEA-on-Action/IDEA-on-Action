import { Link } from "react-router-dom";
import { ArrowRight, Download } from "lucide-react";
import PageLayout from "@/components/layouts/PageLayout";
import { SEO } from "@/components/shared/SEO";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { isProductInquiryOpen } from "@/data/products/product-inquiry";
import {
  FDE_PLATFORM_BROCHURE_PATH,
  FDE_PLATFORM_INQUIRY_PATH,
  FDE_PLATFORM_OG_IMAGE,
  FDE_PLATFORM_PATH,
} from "@/data/products/fde-platform";
import { useFdePlatformCopy } from "@/hooks/products/useFdePlatformCopy";
import { useSiteText } from "@/lib/site-text";

/**
 * 게시 자료의 표를 그대로 옮기는 표.
 * 좁은 화면에서는 표 영역만 가로로 스크롤합니다.
 */
function CopyTable({
  caption,
  headers,
  rows,
}: {
  caption: string;
  headers: readonly string[];
  rows: readonly (readonly string[])[];
}) {
  return (
    <div className="overflow-x-auto rounded-lg border bg-card">
      <table className="w-full min-w-[620px] border-collapse text-sm md:text-base">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b bg-muted/50">
            {headers.map((header) => (
              <th key={header} scope="col" className="px-4 py-3 text-left text-sm font-semibold text-muted-foreground">
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.join("|")} className="border-b last:border-b-0">
              {row.map((cell, index) =>
                index === 0 ? (
                  <th key={index} scope="row" className="whitespace-nowrap px-4 py-3 text-left align-top font-semibold">
                    {cell}
                  </th>
                ) : (
                  <td key={index} className="px-4 py-3 align-top">
                    {cell}
                  </td>
                )
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

type CopyImage = { readonly src: string; readonly alt: string };

/** 게시 자료의 도식과 화면 캡처. 원본 크기를 알려 화면이 밀리지 않게 합니다. */
function Figure({ image, width, height, eager }: { image: CopyImage; width: number; height: number; eager?: boolean }) {
  return (
    <img
      src={image.src}
      alt={image.alt}
      width={width}
      height={height}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      className="h-auto w-full rounded-lg border bg-white"
    />
  );
}

function ActionButtons() {
  const copy = useFdePlatformCopy();
  return (
    <div className="flex flex-wrap gap-3">
      {/* 문의 양식의 공개가 확정되기 전에는 문의 버튼을 보여 주지 않습니다. */}
      {isProductInquiryOpen() && (
        <Button asChild size="lg">
          <Link to={FDE_PLATFORM_INQUIRY_PATH}>
            {copy.inquiryButton}
            <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
          </Link>
        </Button>
      )}
      <Button asChild size="lg" variant="outline">
        <a href={FDE_PLATFORM_BROCHURE_PATH} download>
          <Download className="mr-2 h-4 w-4" aria-hidden="true" />
          {copy.brochureButton}
        </a>
      </Button>
    </div>
  );
}

export default function FdePlatformPage() {
  const copy = useFdePlatformCopy();
  const { tx } = useSiteText();
  return (
    <PageLayout maxWidth="xl">
      <SEO
        title={copy.seoTitle}
        description={copy.tagline}
        canonical={FDE_PLATFORM_PATH}
        ogType="product"
        ogImage={FDE_PLATFORM_OG_IMAGE}
        ogImageAlt={copy.seoTitle}
        breadcrumbs={[
          { name: tx("홈"), url: "/" },
          { name: tx("서비스"), url: "/services" },
          { name: copy.name, url: FDE_PLATFORM_PATH },
        ]}
      />

      <div className="mx-auto flex max-w-5xl flex-col gap-16 break-keep">
        {/* 1. 첫 화면 */}
        <header className="flex flex-col gap-5">
          <p className="font-mono text-sm tracking-wider text-primary">{copy.eyebrow}</p>
          <h1 className="text-4xl font-bold tracking-tight md:text-5xl lg:text-6xl">{copy.name}</h1>
          <p className="max-w-4xl text-2xl font-semibold md:text-3xl">{copy.hero.title}</p>
          <p className="max-w-3xl text-lg text-muted-foreground">{copy.hero.body}</p>
          <div className="flex flex-wrap gap-2">
            <Badge
              variant="outline"
              className="border-amber-600/60 bg-amber-500/10 px-3 py-1 text-amber-700 dark:text-amber-300"
            >
              {copy.stage}
            </Badge>
          </div>
          <ActionButtons />
          <figure className="mt-2 flex flex-col gap-2">
            <Figure image={copy.hero.image} width={1440} height={900} eager />
            <figcaption className="text-sm text-muted-foreground">{copy.hero.image.alt}</figcaption>
          </figure>
        </header>

        {/* 2. 이런 문제를 풉니다 */}
        <section aria-labelledby="fde-problems" className="flex flex-col gap-4">
          <h2 id="fde-problems" className="text-2xl font-semibold md:text-3xl">
            {copy.problems.title}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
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

        {/* 3. 온톨로지란 */}
        <section aria-labelledby="fde-ontology" className="flex flex-col gap-4">
          <h2 id="fde-ontology" className="text-2xl font-semibold md:text-3xl">
            {copy.ontology.title}
          </h2>
          {copy.ontology.paragraphs.map((paragraph) => (
            <p key={paragraph} className="max-w-3xl">
              {paragraph}
            </p>
          ))}
          <Figure image={copy.ontology.images[0]} width={1800} height={560} />
          <Figure image={copy.ontology.images[1]} width={1800} height={256} />
        </section>

        {/* 4. 다섯 영역 */}
        <section aria-labelledby="fde-areas" className="flex flex-col gap-4">
          <h2 id="fde-areas" className="text-2xl font-semibold md:text-3xl">
            {copy.areas.title}
          </h2>
          <Figure image={copy.areas.image} width={1800} height={300} />
          <CopyTable caption={copy.areas.title} headers={copy.areas.headers} rows={copy.areas.rows} />
          <p className="text-sm text-muted-foreground">{copy.sampleDataNote}</p>
          <ul className="grid gap-4 sm:grid-cols-2">
            {copy.areas.shots.map((shot) => (
              <li key={shot.src}>
                <figure className="flex flex-col gap-2">
                  <Figure image={shot} width={1440} height={900} />
                  <figcaption className="text-sm">
                    <span className="font-mono text-xs text-primary">{shot.tag}</span>
                    <span className="ml-2 text-muted-foreground">{shot.alt}</span>
                  </figcaption>
                </figure>
              </li>
            ))}
          </ul>
        </section>

        {/* 5. 에이전트가 제안하고 사람이 결정합니다 */}
        <section aria-labelledby="fde-approval" className="flex flex-col gap-4">
          <h2 id="fde-approval" className="text-2xl font-semibold md:text-3xl">
            {copy.approval.title}
          </h2>
          <p className="max-w-3xl">{copy.approval.body}</p>
          <ul className="max-w-3xl list-disc space-y-2 pl-5">
            {copy.approval.points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
          <Figure image={copy.approval.image} width={1800} height={302} />
        </section>

        {/* 6. 고객 환경 안에 설치합니다 */}
        <section aria-labelledby="fde-install" className="flex flex-col gap-4">
          <h2 id="fde-install" className="text-2xl font-semibold md:text-3xl">
            {copy.install.title}
          </h2>
          <p className="max-w-3xl">{copy.install.body}</p>
          <ul className="max-w-3xl list-disc space-y-2 pl-5">
            {copy.install.points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
          <p className="border-l-4 border-amber-600/70 bg-amber-500/10 px-4 py-3 text-sm">{copy.install.note}</p>
          <Figure image={copy.install.image} width={1800} height={500} />
        </section>

        {/* 7. 누가 사용합니까 */}
        <section aria-labelledby="fde-users" className="flex flex-col gap-4">
          <h2 id="fde-users" className="text-2xl font-semibold md:text-3xl">
            {copy.users.title}
          </h2>
          <CopyTable caption={copy.users.title} headers={copy.users.headers} rows={copy.users.rows} />
        </section>

        {/* 8. 자주 묻는 질문 */}
        <section aria-labelledby="fde-faq" className="flex flex-col gap-4">
          <h2 id="fde-faq" className="text-2xl font-semibold md:text-3xl">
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

        {/* 9. 문의 */}
        <section aria-labelledby="fde-inquiry">
          <div className="flex flex-col gap-4 rounded-lg border border-primary bg-card p-6">
            <h2 id="fde-inquiry" className="text-2xl font-semibold md:text-3xl">
              {copy.inquiry.title}
            </h2>
            <p className="max-w-3xl">{copy.inquiry.body}</p>
            <ActionButtons />
          </div>
        </section>

        <footer className="flex flex-wrap gap-x-5 gap-y-1 border-t pt-4 text-sm text-muted-foreground">
          {copy.footer.map((item) => (
            <span key={item}>{item}</span>
          ))}
        </footer>
      </div>
    </PageLayout>
  );
}
