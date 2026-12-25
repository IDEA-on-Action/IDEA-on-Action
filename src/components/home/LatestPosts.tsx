/**
 * 홈의 최근 소식 구역 (한국어 화면)
 *
 * 글 본문이 들어 있는 묶음을 홈 첫 묶음에서 떼어 놓으려고 Index 에서 나중에 불러온다.
 */

import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { PostCards } from "@/components/blog/PostCards";
import { Button } from "@/components/ui/button";
import { DIRECTION_PATH } from "@/data/direction";
import { usePublicPosts } from "@/hooks/usePublicPosts";

const HOME_POST_COUNT = 3;

export default function LatestPosts() {
  const { posts } = usePublicPosts();
  if (posts.length === 0) return null;

  return (
    <section className="py-20 px-4" aria-labelledby="home-news-title" data-testid="home-latest-posts">
      <div className="container mx-auto max-w-6xl">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
          <h2 id="home-news-title" className="text-3xl md:text-4xl font-bold">
            최근 소식
          </h2>
          <div className="flex flex-wrap gap-3">
            <Button asChild variant="outline">
              <Link to={DIRECTION_PATH}>비전과 진행 방향</Link>
            </Button>
            <Button asChild variant="outline" className="group">
              <Link to="/blog">
                글 모두 보기
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>
        <PostCards posts={posts.slice(0, HOME_POST_COUNT)} />
      </div>
    </section>
  );
}
