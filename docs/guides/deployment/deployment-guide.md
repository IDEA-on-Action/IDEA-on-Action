# 배포 가이드 (Deployment Guide)

> VIBE WORKING 프로젝트의 배포 및 운영 가이드

**업데이트**: 2025-10-12
**배포 플랫폼**: Cloudflare Pages

---

## 📋 개요

### 배포 환경
- **Production**: https://www.ideaonaction.ai/
- **Preview**: `https://{branch}.idea-on-action.pages.dev`

### 배포 방식
- **자동 배포**: `git push origin main` → GitHub Actions → Cloudflare Pages
- **CI/CD**: GitHub Actions 통합

---

## 🔄 배포 프로세스

### 자동 배포 (Recommended)

#### Production 배포
```bash
# 1. staging에서 충분한 테스트 완료
# 2. GitHub에서 staging → main PR 생성
# 3. 리뷰 및 승인 (최소 1명)
# 4. Merge

# GitHub Actions가 자동으로:
# - main 브랜치 감지
# - 빌드 시작
# - Cloudflare Pages 배포
```

#### Staging 배포
```bash
# 1. develop → staging PR 생성
# 2. Merge

# GitHub Actions가 자동으로:
# - staging 브랜치 감지
# - 빌드 시작
# - Cloudflare Pages 배포
```

---

## 📊 배포 상태 확인

### GitHub Actions

**GitHub → Actions 탭**:
- CI 워크플로우 상태
- Lint, Type Check, Build 결과
- 실패 시 로그 확인

---

## 🔙 롤백 (Rollback)

### Git Revert로 롤백

**Git 히스토리 유지**:
```bash
# 1. main 브랜치에서
git checkout main
git pull origin main

# 2. 문제가 있는 커밋 찾기
git log --oneline

# 3. Revert 커밋 생성
git revert <commit-hash>

# 4. Push
git push origin main

# GitHub Actions가 자동으로 배포
```

---

## 🛡️ 배포 안전 장치

### 1. Branch Protection (GitHub)

**main 브랜치**:
- ✅ Require pull request reviews
- ✅ Require status checks to pass
- ❌ Allow force pushes

### 2. CI Checks (GitHub Actions)

**필수 체크**:
- ✅ ESLint
- ✅ TypeScript Type Check
- ✅ Build Success
- ✅ Bundle Size Check

---

## 🔧 트러블슈팅

### 문제 1: 빌드 실패

**증상**: 빌드 중 에러 발생

**해결 방법**:
```bash
# 1. 로컬에서 빌드 테스트
npm run build

# 2. 에러 발생 시 수정
npm run lint
npx tsc --noEmit

# 3. 재배포
git add .
git commit -m "fix: build error"
git push origin <branch>
```

### 문제 2: 배포 시간 지연

**원인**:
- 큰 번들 크기
- 많은 의존성
- Cold Start

**해결 방법**:
```bash
# 의존성 최적화
npm ci

# 번들 크기 분석
npm run build
npx vite-bundle-visualizer

# 불필요한 의존성 제거
npm prune
```

---

## 📝 배포 체크리스트

**배포 전 필수 확인**:
- [ ] Staging 환경 테스트 완료
- [ ] CI 모두 통과 (Lint, Type Check, Build)
- [ ] 번들 크기 확인 (150kB gzip 이하 권장)
- [ ] 환경 변수 설정 확인
- [ ] 데이터베이스 마이그레이션 완료 (필요 시)
- [ ] PR 리뷰 완료 (main의 경우)

**배포 후 필수 확인**:
- [ ] 프로덕션 URL 정상 동작
- [ ] 주요 기능 Smoke Test
- [ ] 다크 모드 전환 테스트
- [ ] 모바일 반응형 확인

상세 체크리스트: [deployment-checklist.md](deployment-checklist.md)

---

## 📚 관련 문서

- [브랜치 전략](branch-strategy.md) - Git 브랜치 관리
- [GitHub 설정](github-setup.md) - 저장소 설정 방법
- [배포 체크리스트](deployment-checklist.md) - 배포 전후 확인사항

---

**Last Updated**: 2025-10-12
