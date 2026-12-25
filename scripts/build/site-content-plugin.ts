/**
 * 빌드할 때 저장소 콘텐츠를 /content/posts.json, /content/social.json 으로 함께 올린다.
 * Pages Functions 가 이 파일을 읽는다. 잘못된 글이 있으면 빌드가 실패한다.
 */

import fs from "node:fs";
import path from "node:path";
import type { Plugin } from "vite";
import { buildSitePosts, checkSocialPosts, type SocialPost } from "../../src/lib/site-content";

export function readSiteContent(root: string) {
  const dir = path.join(root, "content", "posts");
  const files = Object.fromEntries(
    fs.readdirSync(dir)
      .filter((name) => name.endsWith(".md"))
      .map((name) => [name, fs.readFileSync(path.join(dir, name), "utf-8")]),
  );
  const social = JSON.parse(fs.readFileSync(path.join(root, "content", "social.json"), "utf-8")) as SocialPost[];
  const problems = checkSocialPosts(social);
  if (problems.length) throw new Error(`content/social.json 을 확인해 주세요.\n${problems.join("\n")}`);
  return { posts: buildSitePosts(files), social };
}

export function siteContentPlugin(): Plugin {
  let root = process.cwd();
  return {
    name: "site-content",
    apply: "build",
    configResolved(config) {
      root = config.root;
    },
    generateBundle() {
      const { posts, social } = readSiteContent(root);
      this.emitFile({ type: "asset", fileName: "content/posts.json", source: JSON.stringify(posts) });
      this.emitFile({ type: "asset", fileName: "content/social.json", source: JSON.stringify(social) });
    },
  };
}
