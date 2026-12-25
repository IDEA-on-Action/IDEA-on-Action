# Analytics & Quality Scripts

분석 및 품질 관리 스크립트 모음

## 📁 스크립트 목록

### 문서 & 코드 분석
- `check-docs-size.js` - 문서 크기 분석

### 추적 & 태그
- `verify-google-tags.js` - Google Analytics/GTM 태그 검증

## 🚀 사용법

### 문서 크기 분석
```bash
node scripts/analytics/check-docs-size.js
```

### Google 태그 검증
```bash
node scripts/analytics/verify-google-tags.js
```

## 📝 참고사항

- 접근성 목표: WCAG 2.1 AA (85%+)
- 색상 대비: AA 4.5:1 이상, AAA 7:1 이상
- 자세한 가이드: `docs/guides/design-system/accessibility.md`
