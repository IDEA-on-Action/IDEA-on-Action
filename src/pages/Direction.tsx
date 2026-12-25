import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { PostCards } from "@/components/blog/PostCards";
import PageLayout from "@/components/layouts/PageLayout";
import { SEO } from "@/components/shared/SEO";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { features } from "@/config/features";
import { DIRECTION_PATH, directionCopy as copy, directionProducts } from "@/data/direction";
import { usePublicPosts } from "@/hooks/usePublicPosts";

const NEWS_COUNT = 6;

/** 비전과 진행 방향 (한국어 화면만 있다) */
export default function Direction() {
  const { posts } = usePublicPosts();
  const products = directionProducts.filter((product) => product.id !== "fde-platform" || features.fdePlatform);

  return (
    <PageLayout maxWidth="6xl">
      <SEO
        title={copy.seoTitle}
        description={copy.seoDescription}
        canonical={DIRECTION_PATH}
        breadcrumbs={[
          { name: "홈", url: "/" },
          { name: copy.title, url: DIRECTION_PATH },
        ]}
      />

      <div className="flex flex-col gap-20 break-keep">
        <header className="flex flex-col gap-5">
          <h1 className="text-4xl font-bold tracking-tight md:text-5xl">{copy.title}</h1>
          <p className="max-w-3xl text-lg text-muted-foreground md:text-xl">{copy.vision}</p>
          <p className="text-sm text-muted-foreground">
            내용을 고친 날 <time dateTime={copy.updatedAt}>{copy.updatedAt}</time>
          </p>
        </header>

        <section aria-labelledby="direction-products">
          <h2 id="direction-products" className="mb-8 text-3xl font-bold md:text-4xl">
            {copy.productsTitle}
          </h2>
          <div className="flex flex-col gap-6">
            {products.map((product) => (
              <Card key={product.id} className="rounded-2xl p-6 shadow-sm" data-testid="direction-product">
                <div className="flex flex-wrap items-center gap-3">
                  <h3 className="text-xl font-bold">{product.name}</h3>
                  <Badge variant="emphasis">{product.stage}</Badge>
                </div>
                <dl className="mt-4 grid gap-6 md:grid-cols-2">
                  <div>
                    <dt className="font-semibold">{copy.nowLabel}</dt>
                    <dd className="mt-2 text-muted-foreground">{product.now}</dd>
                  </div>
                  <div>
                    <dt className="font-semibold">{copy.nextLabel}</dt>
                    <dd className="mt-2 text-muted-foreground">
                      <ul className="list-disc space-y-1 pl-5">
                        {product.next.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </dd>
                  </div>
                </dl>
                <Button asChild variant="outline" className="mt-6">
                  <Link to={product.path}>
                    {product.name} 소개
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
              </Card>
            ))}
          </div>
        </section>

        <section aria-labelledby="direction-principles">
          <h2 id="direction-principles" className="mb-8 text-3xl font-bold md:text-4xl">
            {copy.principlesTitle}
          </h2>
          <dl className="grid gap-8 md:grid-cols-3">
            {copy.principles.map((principle) => (
              <div key={principle.title}>
                <dt className="text-lg font-bold">{principle.title}</dt>
                <dd className="mt-2 text-muted-foreground">{principle.body}</dd>
              </div>
            ))}
          </dl>
        </section>

        {posts.length > 0 && (
          <section aria-labelledby="direction-news">
            <h2 id="direction-news" className="mb-8 text-3xl font-bold md:text-4xl">
              {copy.newsTitle}
            </h2>
            <PostCards posts={posts.slice(0, NEWS_COUNT)} />
          </section>
        )}
      </div>
    </PageLayout>
  );
}
