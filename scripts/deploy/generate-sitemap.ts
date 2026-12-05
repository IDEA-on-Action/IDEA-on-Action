/**
 * Generate sitemap.xml
 * Phase 11 Week 2: SEO Optimization
 * Updated: 2026-12 개편, 남는 주소만 싣는다 (저장소의 데이터 파일만 읽고 API 는 부르지 않는다)
 *
 * Run: npm run generate:sitemap
 */

import fs from 'fs'
import path from 'path'
import { buildAlternates } from '../../src/lib/locale'
import { caseStudies } from '../../src/data/case-studies'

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
  // 블로그 글 주소는 자체 블로그로 옮기는 단계에서 넣는다(지금은 목록 주소만).
  const staticPages = [
    { url: '', changefreq: 'weekly', priority: '1.0' },
    { url: '/services', changefreq: 'monthly', priority: '0.8' },
    { url: '/services/ai-operating-partner', changefreq: 'monthly', priority: '0.9' },
    { url: '/blog', changefreq: 'weekly', priority: '0.7' },
    { url: '/about', changefreq: 'monthly', priority: '0.6' },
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

  xml += '</urlset>'

  // Write to public directory
  const outputPath = path.join(process.cwd(), 'public', 'sitemap.xml')
  fs.writeFileSync(outputPath, xml, 'utf-8')

  console.log('✅ Sitemap generated successfully!')
  console.log(`📊 Static pages: ${staticPages.length}`)
  console.log(`💾 Saved to: ${outputPath}`)
}

generateSitemap().catch(console.error)
