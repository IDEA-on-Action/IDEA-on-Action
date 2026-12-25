/**
 * 블로그 목록
 *
 * 저장소 글(content/posts)과 글 관리 기능(/admin/blog)으로 게시한 글을 함께 보여 준다.
 * 게시 상태인 글만 내보낸다. 분류는 주소의 category 값으로 고른다.
 */

import { useMemo, useState } from 'react'
import { Helmet } from 'react-helmet-async'
import { Link, useSearchParams } from 'react-router-dom'
import { Search } from 'lucide-react'
import { usePublicPosts } from '@/hooks/usePublicPosts'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import Header from '@/components/Header'
import Footer from '@/components/Footer'
import { formatBlogDate, matchesBlogSearch } from '@/lib/blog-public'
import { useSiteText } from '@/lib/site-text'

export default function Blog() {
  const { tx } = useSiteText()
  const [search, setSearch] = useState('')

  const [searchParams, setSearchParams] = useSearchParams()
  const category = searchParams.get('category')

  const { posts, isLoading, isError } = usePublicPosts()
  const categories = useMemo(
    () => [...new Set(posts.flatMap((post) => post.categoryName ?? []))],
    [posts],
  )
  const visible = useMemo(
    () => posts.filter((post) => (!category || post.categoryName === category) && matchesBlogSearch(post, search)),
    [posts, category, search],
  )

  const selectCategory = (name: string | null) => {
    const next = new URLSearchParams(searchParams)
    if (name) next.set('category', name)
    else next.delete('category')
    setSearchParams(next, { replace: true })
  }

  return (
    <>
      <Helmet>
        <title>{tx("블로그 - IDEA on Action")}</title>
        <meta name="description" content={tx("생각과행동이 직접 쓰는 블로그입니다.")} />
        <meta property="og:title" content={tx("블로그 - IDEA on Action")} />
        <meta property="og:description" content={tx("생각과행동이 직접 쓰는 블로그입니다.")} />
        <meta property="og:type" content="website" />
        <link rel="canonical" href="https://www.ideaonaction.ai/blog" />
      </Helmet>

      <Header />
      <main id="main-content" className="min-h-screen gradient-bg pt-16">
        <section className="relative py-16 md:py-24">
          <div className="container mx-auto px-4">
            <div className="text-center max-w-3xl mx-auto">
              <h1 className="text-4xl md:text-5xl font-bold mb-4">{tx("블로그")}</h1>
              <p className="text-lg md:text-xl text-muted-foreground">
                {tx("생각과행동이 직접 쓰는 블로그입니다.")}
              </p>
            </div>
          </div>
        </section>

        {posts.length > 0 && (
          <section className="py-6 border-y bg-card/50">
            <div className="container mx-auto px-4 flex flex-wrap items-center justify-between gap-4">
              <div className="relative w-full max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" aria-hidden="true" />
                <Input
                  placeholder={tx("글 검색")}
                  aria-label={tx("글 검색")}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-10"
                />
              </div>
              {categories.length > 1 && (
                <div className="flex flex-wrap gap-2" role="group" aria-label={tx("글 분류")}>
                  {[null, ...categories].map((name) => (
                    <Button
                      key={name ?? 'all'}
                      size="sm"
                      variant={name === category ? 'secondary' : 'ghost'}
                      aria-pressed={name === category}
                      onClick={() => selectCategory(name)}
                    >
                      {name ?? tx("전체")}
                    </Button>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        <section className="py-16">
          <div className="container mx-auto px-4">
            {isLoading && posts.length === 0 && (
              <div className="text-center py-12" role="status">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary" aria-hidden="true"></div>
                <p className="mt-4 text-muted-foreground">{tx("글을 불러오는 중입니다.")}</p>
              </div>
            )}

            {!isLoading && isError && posts.length === 0 && (
              <div className="text-center py-12">
                <p className="text-destructive">{tx("글을 불러오지 못했습니다. 잠시 뒤에 다시 시도해 주세요.")}</p>
              </div>
            )}

            {!isLoading && !isError && posts.length === 0 && (
              <div className="text-center py-12" data-testid="blog-empty">
                <p className="text-muted-foreground">{tx("아직 게시한 글이 없습니다.")}</p>
              </div>
            )}

            {posts.length > 0 && visible.length === 0 && (
              <div className="text-center py-12">
                <p className="text-muted-foreground">{tx("검색어에 맞는 글이 없습니다.")}</p>
              </div>
            )}

            {visible.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {visible.map((post) => (
                  <Card key={post.id} className="group hover-lift h-full flex flex-col" data-testid="blog-card">
                    {post.featuredImage && (
                      <div className="relative w-full h-48 overflow-hidden rounded-t-lg">
                        <img
                          src={post.featuredImage}
                          alt=""
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                          loading="lazy"
                          width={400}
                          height={192}
                        />
                      </div>
                    )}

                    <CardHeader>
                      {post.categoryName && (
                        <Badge variant="outline" className="w-fit mb-2">
                          {post.categoryName}
                        </Badge>
                      )}
                      <CardTitle className="line-clamp-2">
                        <Link to={`/blog/${post.slug}`} className="hover:text-primary transition-colors">
                          {post.title}
                        </Link>
                      </CardTitle>
                      {post.excerpt && (
                        <CardDescription className="line-clamp-3 mt-2">{post.excerpt}</CardDescription>
                      )}
                    </CardHeader>

                    <CardContent className="flex-1">
                      {post.tags.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {post.tags.slice(0, 3).map((tagName) => (
                            <Badge key={tagName} variant="secondary" className="text-xs">
                              {tagName}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </CardContent>

                    <CardFooter className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                      <span>{post.authorName}</span>
                      {post.publishedAt && (
                        <time dateTime={post.publishedAt}>{formatBlogDate(post.publishedAt)}</time>
                      )}
                    </CardFooter>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}
