/**
 * 블로그 글
 *
 * 저장소 글이나 글 관리 기능으로 게시한 글 한 건을 보여 준다.
 * 게시 상태가 아닌 글과 없는 주소는 「글을 찾을 수 없습니다」 화면으로 처리한다.
 */

import { useParams, Link } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { ArrowLeft, Calendar, Share2, Tag, User } from 'lucide-react'
import { useBlogPostBySlug } from '@/hooks/cms/useBlogPosts'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { PageLayout } from '@/components/layouts/PageLayout'
import { LoadingState } from '@/components/shared/LoadingState'
import { MarkdownRenderer } from '@/components/blog/MarkdownRenderer'
import { devError } from '@/lib/errors'
import { generateArticleSchema, injectJsonLd } from '@/lib/json-ld'
import { formatBlogDate, toPublicBlogPost } from '@/lib/blog-public'
import { getSitePost } from '@/lib/site-posts'
import { directionProducts } from '@/data/direction'
import { features } from '@/config/features'
import { toast } from 'sonner'
import { useSiteText } from '@/lib/site-text'

export default function BlogPost() {
  const { slug } = useParams<{ slug: string }>()
  const { tx } = useSiteText()
  // 저장소 글이면 글 관리 API 를 부르지 않는다
  const sitePost = getSitePost(slug)
  const { data, isLoading } = useBlogPostBySlug(sitePost ? undefined : slug)

  if (!sitePost && isLoading) {
    return (
      <PageLayout>
        <LoadingState message={tx("글을 불러오는 중입니다.")} />
      </PageLayout>
    )
  }

  const post = sitePost ?? toPublicBlogPost(data)

  if (!post) {
    return (
      <PageLayout>
        {/* 없는 글 주소는 검색에서 제외한다 */}
        <Helmet>
          <title>{tx("글을 찾을 수 없습니다 - IDEA on Action")}</title>
          <meta name="robots" content="noindex" />
        </Helmet>
        <div className="container mx-auto px-4 py-24 text-center space-y-6" data-testid="blog-post-missing">
          <h1 className="text-3xl font-bold">{tx("글을 찾을 수 없습니다")}</h1>
          <p className="text-muted-foreground">
            {tx("주소가 바뀌었거나 내려간 글입니다. 블로그 목록에서 다시 찾아 주세요.")}
          </p>
          <Button asChild>
            <Link to="/blog">
              <ArrowLeft className="w-4 h-4 mr-2" aria-hidden="true" />
              {tx("블로그 목록")}
            </Link>
          </Button>
        </div>
      </PageLayout>
    )
  }

  const pageUrl = `https://www.ideaonaction.ai/blog/${post.slug}`
  const description = post.excerpt || post.title
  const product = directionProducts.find(
    ({ id }) => id === sitePost?.product && (id !== 'fde-platform' || features.fdePlatform),
  )

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: post.title, text: description, url: globalThis.location.href })
      } catch (err) {
        devError(err, { operation: '콘텐츠 공유', service: 'Blog' })
      }
      return
    }
    try {
      await navigator.clipboard.writeText(globalThis.location.href)
      toast.success(tx("주소를 복사했습니다."))
    } catch (err) {
      devError(err, { operation: '주소 복사', service: 'Blog' })
    }
  }

  return (
    <PageLayout>
      <Helmet>
        <title>{`${post.title} - IDEA on Action`}</title>
        <meta name="description" content={description} />
        <meta property="og:title" content={post.title} />
        <meta property="og:description" content={description} />
        <meta property="og:type" content="article" />
        <meta property="og:url" content={pageUrl} />
        {post.featuredImage && <meta property="og:image" content={post.featuredImage} />}
        <link rel="canonical" href={pageUrl} />

        <script type="application/ld+json">
          {injectJsonLd(generateArticleSchema({
            title: post.title,
            description,
            slug: post.slug,
            publishedAt: post.publishedAt ?? post.updatedAt ?? '',
            updatedAt: post.updatedAt ?? undefined,
            author: post.authorName,
            image: post.featuredImage ?? undefined,
            tags: post.tags,
          }))}
        </script>
      </Helmet>

      <div className="min-h-screen bg-gradient-to-b from-background to-muted/20">
        <div className="container mx-auto px-4 pt-8">
          <Button variant="ghost" asChild>
            <Link to="/blog">
              <ArrowLeft className="w-4 h-4 mr-2" aria-hidden="true" />
              {tx("블로그 목록")}
            </Link>
          </Button>
        </div>

        <article className="container mx-auto px-4 py-8 max-w-4xl">
          {post.categoryName && (
            <Badge variant="outline" className="mb-4">{post.categoryName}</Badge>
          )}

          <h1 className="text-4xl md:text-5xl font-bold mb-4 leading-tight break-keep">{post.title}</h1>

          {post.excerpt && (
            <p className="text-xl text-muted-foreground mb-6 break-keep">{post.excerpt}</p>
          )}

          <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground mb-6">
            <div className="flex items-center gap-2">
              <User className="w-4 h-4" aria-hidden="true" />
              <span>{post.authorName}</span>
            </div>
            {post.publishedAt && (
              <div className="flex items-center gap-1">
                <Calendar className="w-4 h-4" aria-hidden="true" />
                <time dateTime={post.publishedAt}>{formatBlogDate(post.publishedAt)}</time>
              </div>
            )}
            <Button variant="outline" size="sm" onClick={handleShare} className="ml-auto">
              <Share2 className="w-4 h-4 mr-2" aria-hidden="true" />
              {tx("공유")}
            </Button>
          </div>

          {post.tags.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-6">
              {post.tags.map((tagName) => (
                <Badge key={tagName} variant="secondary">
                  <Tag className="w-3 h-3 mr-1" aria-hidden="true" />
                  {tagName}
                </Badge>
              ))}
            </div>
          )}

          <Separator className="mb-8" />

          {post.featuredImage && (
            <div className="mb-8 rounded-lg overflow-hidden shadow-lg">
              <img src={post.featuredImage} alt="" className="w-full h-auto" />
            </div>
          )}

          <MarkdownRenderer content={post.content} />

          <Separator className="my-8" />

          <div className="flex flex-wrap justify-center gap-3">
            {product && (
              <Button asChild>
                <Link to={product.path}>{tx("관련 제품 보기")}</Link>
              </Button>
            )}
            <Button asChild variant="outline">
              <Link to="/connect/inquiry">{tx("문의하기")}</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/blog">
                <ArrowLeft className="w-4 h-4 mr-2" aria-hidden="true" />
                {tx("블로그 목록으로")}
              </Link>
            </Button>
          </div>
        </article>
      </div>
    </PageLayout>
  )
}
