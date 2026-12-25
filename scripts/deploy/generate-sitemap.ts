/**
 * Generate sitemap.xml
 * Phase 11 Week 2: SEO Optimization
 * Updated: 2026-12 개편, 남는 주소만 싣는다 (게시한 블로그 글 주소만 글 관리 API 에서 읽는다)
 *
 * Run: npm run generate:sitemap
 */

import fs from 'fs'
import path from 'path'
import { buildAlternates } from '../../src/lib/locale'
import { caseStudies } from '../../src/data/case-studies'
import { isAfterBlogCutoff } from '../../src/lib/blog-public'

// Load .env.local manually
function loadEnv() {
  try {
    const envPath = path.join(process.cwd(), '.env.local')
    const envContent = fs.readFileSync(envPath, 'utf-8')
    const lines = envContent.split('\n')

    lines.forEach(line => {
      const trimmed = line.trim()
      if (trimmed && !trimmed.startsWith('#')) {
        const [key, ...valueParts] = trimmed.split('=')
        const value = valueParts.join('=').trim()
        if (key && value) {
          process.env[key] = value
        }
      }
    })
  } catch (error) {
    console.error('⚠️ Could not load .env.local file')
  }
}

loadEnv()

const SITE_URL = 'https://www.ideaonaction.ai'
const WORKERS_API_URL = process.env.VITE_WORKERS_API_URL || 'https://api.ideaonaction.ai'

interface PublishedPost {
  slug?: string
  status?: string
  updated_at?: string
  published_at?: string
}

// 게시한 블로그 글 목록을 글 관리 API 에서 읽는다.
// 읽지 못하면 글 주소 없이 사이트맵을 만든다(빌드는 실패시키지 않는다).
async function fetchPublishedPosts(): Promise<PublishedPost[]> {
  try {
    const response = await fetch(`${WORKERS_API_URL}/api/v1/blog/posts?status=published&limit=1000`)
    if (!response.ok) {
      console.warn(`⚠️ 블로그 글 목록을 읽지 못했습니다 (${response.status}). 글 주소는 사이트맵에서 빠집니다.`)
      return []
    }
    const result = (await response.json()) as { data?: PublishedPost[] }
    // 공개 화면과 같은 조건: 게시 상태이고 개편 기준일 이후에 게시한 글
    return (result.data || []).filter(
      post => post.status === 'published' && !!post.slug && isAfterBlogCutoff(post.published_at)
    )
  } catch (error) {
    console.warn('⚠️ 블로그 글 목록을 읽지 못했습니다. 글 주소는 사이트맵에서 빠집니다.', error)
    return []
  }
}

// 번역을 마친 경로에만 언어별 대체 주소(hreflang)를 붙인다.
// 판정 규칙은 src/lib/locale.ts 의 TRANSLATED_PATHS 가 갖는다.
function alternateLinks(pagePath: string): string {
  return buildAlternates(pagePath || '/')
    .map(({ hreflang, href }) => `    <xhtml:link rel="alternate" hreflang="${hreflang}" href="${href}"/>\n`)
    .join('')
}

// 번역을 마친 경로의 비기본 언어 주소를 별도 url 항목으로 낸다.
function localizedEntries(pagePath: string, body: string): string {
  const alternates = buildAlternates(pagePath || '/')
  const defaultHref = alternates.find(a => a.hreflang === 'x-default')?.href
  return alternates
    .filter(a => a.hreflang !== 'x-default' && a.href !== defaultHref)
    .map(a => `  <url>\n    <loc>${a.href}</loc>\n${alternateLinks(pagePath)}${body}  </url>\n`)
    .join('')
}

async function generateSitemap() {
  console.log('🔄 Generating sitemap.xml...')

  // 2026-12 개편: 남는 주소만 싣는다.
  const staticPages = [
    { url: '', changefreq: 'weekly', priority: '1.0' },
    { url: '/services', changefreq: 'monthly', priority: '0.8' },
    { url: '/services/ai-operating-partner', changefreq: 'monthly', priority: '0.9' },
    { url: '/services/ardp', changefreq: 'monthly', priority: '0.9' },
    { url: '/blog', changefreq: 'weekly', priority: '0.7' },
    { url: '/about', changefreq: 'monthly', priority: '0.6' },
    { url: '/direction', changefreq: 'weekly', priority: '0.7' },
    { url: '/links', changefreq: 'weekly', priority: '0.5' },
    { url: '/connect/inquiry', changefreq: 'monthly', priority: '0.8' },
    { url: '/terms', changefreq: 'yearly', priority: '0.3' },
    { url: '/privacy', changefreq: 'yearly', priority: '0.3' },
  ]

  // FDE Platform 소개 페이지는 공개 설정이 켜진 빌드에서만 사이트맵에 넣는다
  if (process.env.VITE_FEATURE_KFDE_STUDIO === 'true') {
    staticPages.push({ url: '/services/fde-platform', changefreq: 'monthly', priority: '0.9' })
  }

  // 수행 사례는 저장소의 데이터 파일이 정본이라 API 없이 넣는다
  staticPages.push({ url: '/cases', changefreq: 'weekly', priority: '0.8' })
  caseStudies.forEach((item) => {
    staticPages.push({ url: `/cases/${item.slug}`, changefreq: 'monthly', priority: '0.6' })
  })

  // Build XML
  let xml = '<?xml version="1.0" encoding="UTF-8"?>\n'
  xml += '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'

  // Static pages
  staticPages.forEach(page => {
    xml += '  <url>\n'
    const body = `    <changefreq>${page.changefreq}</changefreq>\n    <priority>${page.priority}</priority>\n`
    xml += `    <loc>${SITE_URL}${page.url}</loc>\n`
    xml += alternateLinks(page.url)
    xml += body
    xml += '  </url>\n'
    xml += localizedEntries(page.url, body)
  })

  // 게시한 블로그 글
  const blogPosts = await fetchPublishedPosts()
  blogPosts.forEach(post => {
    const lastmod = new Date(post.updated_at || post.published_at || '')
    xml += '  <url>\n'
    xml += `    <loc>${SITE_URL}/blog/${encodeURIComponent(post.slug as string)}</loc>\n`
    if (!Number.isNaN(lastmod.getTime())) {
      xml += `    <lastmod>${lastmod.toISOString().split('T')[0]}</lastmod>\n`
    }
    xml += '    <changefreq>monthly</changefreq>\n'
    xml += '    <priority>0.6</priority>\n'
    xml += '  </url>\n'
  })

  xml += '</urlset>'

  // Write to public directory
  const outputPath = path.join(process.cwd(), 'public', 'sitemap.xml')
  fs.writeFileSync(outputPath, xml, 'utf-8')

  console.log('✅ Sitemap generated successfully!')
  console.log(`📊 Static pages: ${staticPages.length}`)
  console.log(`📝 Blog posts: ${blogPosts.length}`)
  console.log(`💾 Saved to: ${outputPath}`)
}

generateSitemap().catch(console.error)
