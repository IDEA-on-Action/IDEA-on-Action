# Deployment Scripts

배포 관련 스크립트 모음

## 📁 스크립트 목록

### 빌드 & 생성
- `generate-sitemap.ts` - Sitemap XML 생성

### CI/CD
- `cancel-non-deployment-workflows.js` - 배포 외 워크플로우 취소

### 프로젝트 관리
- `archive-completed-todos.js` - 완료된 TODO 아카이빙

## 🚀 사용법

### Sitemap 생성
```bash
npm run generate:sitemap
# 또는
tsx scripts/deploy/generate-sitemap.ts
```

### GitHub Actions 워크플로우 정리
```bash
node scripts/deploy/cancel-non-deployment-workflows.js
```

### TODO 아카이빙
```bash
node scripts/deploy/archive-completed-todos.js
```

## 📦 빌드 프로세스

1. `npm run build` - Sitemap 생성 뒤 Vite 빌드
2. Cloudflare Pages 자동 배포

## 📝 참고사항

- Sitemap: `public/sitemap.xml`
- RSS: 요청 시 `functions/rss.xml.ts` 가 생성
- GitHub Actions 필요: cancel-non-deployment-workflows
