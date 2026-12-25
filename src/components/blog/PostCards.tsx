/** 공개 글 카드 목록. 홈, 진행 방향, 채널 안내 화면이 함께 쓴다 */

import { Link } from "react-router-dom";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { type PublicBlogPost, formatBlogDate } from "@/lib/blog-public";

export function PostCards({ posts }: { posts: PublicBlogPost[] }) {
  return (
    <ul className="grid gap-6 md:grid-cols-3">
      {posts.map((post) => (
        <li key={post.id}>
          <Link to={`/blog/${post.slug}`} data-testid="post-card">
            <Card className="glass-card p-6 space-y-3 hover-lift h-full flex flex-col break-keep">
              <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                {post.categoryName && <Badge variant="outline">{post.categoryName}</Badge>}
                {post.publishedAt && <time dateTime={post.publishedAt}>{formatBlogDate(post.publishedAt)}</time>}
              </div>
              <h3 className="text-lg font-bold line-clamp-2">{post.title}</h3>
              {post.excerpt && <p className="text-sm text-muted-foreground line-clamp-3 flex-1">{post.excerpt}</p>}
            </Card>
          </Link>
        </li>
      ))}
    </ul>
  );
}
