import { Link } from "react-router-dom";
import { ArrowRight, ExternalLink } from "lucide-react";
import socialPosts from "../../content/social.json";
import { PostCards } from "@/components/blog/PostCards";
import PageLayout from "@/components/layouts/PageLayout";
import { SEO } from "@/components/shared/SEO";
import { Button } from "@/components/ui/button";
import { features } from "@/config/features";
import { DIRECTION_PATH, LINKS_PATH, directionProducts } from "@/data/direction";
import { usePublicPosts } from "@/hooks/usePublicPosts";
import { type SocialPost, parseSocialId } from "@/lib/site-content";

const POST_COUNT = 3;
const SOCIAL_COUNT = 5;

const CHANNELS = [
  { label: "링크드인 회사 페이지", href: "https://www.linkedin.com/company/ideaonaction" },
  { label: "인스타그램", href: "https://www.instagram.com/sinclair_seo" },
  { label: "Threads", href: "https://www.threads.net/@sinclair_seo" },
  { label: "GitHub", href: "https://github.com/IDEA-on-Action" },
];

const recentSocial = [...(socialPosts as SocialPost[])]
  .sort((a, b) => b.date.localeCompare(a.date))
  .slice(0, SOCIAL_COUNT);

/** SNS 에서 들어온 사람에게 보여 주는 안내 화면. 짧은 주소(/s/<게시물 ID>)의 기본 목적지다 */
export default function Links() {
  const { posts } = usePublicPosts();
  const products = directionProducts.filter((product) => product.id !== "fde-platform" || features.fdePlatform);

  return (
    <PageLayout maxWidth="6xl">
      <SEO
        title="채널 안내"
        description="생각과행동의 최근 글, 제품 소개, SNS 채널을 모은 페이지입니다."
        canonical={LINKS_PATH}
      />

      <div className="flex flex-col gap-16 break-keep">
        <header className="flex flex-col gap-5">
          <h1 className="text-4xl font-bold tracking-tight md:text-5xl">생각과행동</h1>
          <p className="max-w-3xl text-lg text-muted-foreground md:text-xl">
            온톨로지 기반 AI 에이전트 플랫폼과 데이터 플랫폼을 만들고 AI 업무 운영을 돕습니다.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button asChild size="lg">
              <Link to="/connect/inquiry">
                문의하기
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to={DIRECTION_PATH}>비전과 진행 방향</Link>
            </Button>
          </div>
        </header>

        {posts.length > 0 && (
          <section aria-labelledby="links-posts">
            <h2 id="links-posts" className="mb-6 text-3xl font-bold md:text-4xl">최근 글</h2>
            <PostCards posts={posts.slice(0, POST_COUNT)} />
          </section>
        )}

        <section aria-labelledby="links-products">
          <h2 id="links-products" className="mb-6 text-3xl font-bold md:text-4xl">제품과 서비스</h2>
          <ul className="flex flex-wrap gap-3">
            {products.map((product) => (
              <li key={product.id}>
                <Button asChild variant="outline">
                  <Link to={product.path}>{product.name}</Link>
                </Button>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="links-social">
          <h2 id="links-social" className="mb-6 text-3xl font-bold md:text-4xl">SNS 글</h2>
          <ul className="divide-y rounded-2xl border bg-card px-6">
            {recentSocial.map((post) => (
              <li key={post.id} className="py-4">
                <a href={post.url} target="_blank" rel="noopener noreferrer" className="hover:text-primary">
                  {post.title}
                  <ExternalLink className="ml-2 inline h-4 w-4" aria-label="새 창" />
                </a>
                <p className="mt-1 text-sm text-muted-foreground">
                  {parseSocialId(post.id)?.label}, <time dateTime={post.date}>{post.date}</time>
                </p>
              </li>
            ))}
          </ul>
          <ul className="mt-6 flex flex-wrap gap-3">
            {CHANNELS.map((channel) => (
              <li key={channel.href}>
                <Button asChild variant="outline">
                  <a href={channel.href} target="_blank" rel="noopener noreferrer">{channel.label}</a>
                </Button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </PageLayout>
  );
}
