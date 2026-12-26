/**
 * IDEA on Action - Cloudflare Workers API
 * 메인 라우터 (Hono Framework)
 * 
 * Supabase Edge Functions에서 마이그레이션
 */

import { Hono } from 'hono';
import { AppType } from './types';
import { corsMiddleware } from './middleware/cors';
import { authMiddleware } from './middleware/auth';
import { serviceKeyMiddleware } from './middleware/service-key';

// Handlers
import health from './handlers/health';
import slack from './handlers/notifications/slack';
import email from './handlers/notifications/email';

// API Handlers (Wave 2)
import users from './handlers/api/users';
import sessions from './handlers/api/sessions';
import permissions from './handlers/api/permissions';

// API Handlers (Frontend Migration)
import services from './handlers/api/services';
import orders from './handlers/api/orders';
import cart from './handlers/api/cart';
import blog from './handlers/api/blog';
import notices from './handlers/api/notices';
import portfolio from './handlers/api/portfolio';
import roadmap from './handlers/api/roadmap';
import admin from './handlers/api/admin';
import admins from './handlers/api/admins';
import userNotifications from './handlers/api/notifications';
import productInquiries from './handlers/api/product-inquiries';

// OAuth Handlers (Wave 3)
import authorize from './handlers/oauth/authorize';
import token from './handlers/oauth/token';
import revoke from './handlers/oauth/revoke';

// OAuth Provider Handlers (Phase 2 Migration)
import googleOAuth from './handlers/oauth/google';
import githubOAuth from './handlers/oauth/github';
import kakaoOAuth from './handlers/oauth/kakao';
import microsoftOAuth from './handlers/oauth/microsoft';
import appleOAuth from './handlers/oauth/apple';

// 2FA Handler (Phase 2 Migration)
import twoFactorAuth from './handlers/auth/2fa';

// Payment Handlers (Wave 3)
import toss from './handlers/payments/toss';
import subscription from './handlers/payments/subscription';

// RAG Handlers (Wave 4)
import search from './handlers/rag/search';

// Storage Handlers (Phase 4)
import r2 from './handlers/storage/r2';

// Realtime Handlers (Phase 6)
import websocket from './handlers/realtime/websocket';

// Auth Handlers (Phase 5)
import login from './handlers/auth/login';

// MCP Handlers (Phase 7)
import mcpAuth from './handlers/mcp/auth';
import mcpEvents from './handlers/mcp/events';
import mcpRouter from './handlers/mcp/router';
import mcpSync from './handlers/mcp/sync';

// Minu SSO Handlers (Phase 8)
import minuOAuthCallback from './handlers/minu/oauth-callback';
import minuTokenExchange from './handlers/minu/token-exchange';
import minuWebhook from './handlers/minu/webhook';

// Cron Handlers (Phase 9)

// Profile Sync Handlers (Phase 10)
import profileSync from './handlers/profile/sync';

// AI Handlers (Phase 11)
import claudeAI from './handlers/ai/claude';

// Webhook Handlers (Phase 12)
import webhookSend from './handlers/webhooks/send';

// Newsletter Handlers (Phase 12)
import newsletter from './handlers/notifications/newsletter';

// Cron Handlers (Phase 12)
import githubReleases, { syncGitHubReleases } from './handlers/cron/github-releases';

// Changelog Entries API (Phase 12)
import changelogEntries from './handlers/api/changelog-entries';
import weeklyRecap from './handlers/cron/weekly-recap';

// Monitoring Handlers (Phase 13)
import d1Monitoring from './handlers/monitoring/d1';

// Durable Objects
export { RealtimeRoom } from './durable-objects/RealtimeRoom';

// 메인 앱
const app = new Hono<AppType>();

// 글로벌 미들웨어
app.use('*', corsMiddleware);
app.use('*', serviceKeyMiddleware); // X-Service-Key 인증 (MCP Server 등)
app.use('*', authMiddleware);

// 루트 엔드포인트
app.get('/', (c) => {
  return c.json({
    name: 'IDEA on Action API',
    version: c.env.API_VERSION || '2.39.1',
    environment: c.env.ENVIRONMENT || 'production',
    docs: 'https://docs.ideaonaction.ai/api',
  });
});

// =============================================================================
// 경로 등록
// 경로마다 호출 주체를 적는다(2026-12-26 확인: 화면 빌드 산출물의 경로 문자열, 운영 D1 의 기록).
// 경로를 더하거나 뺄 때 이 주석도 함께 고친다.
// =============================================================================

// 호출 주체: 화면(상태 화면), Pages Functions, CI 의 배포 뒤 확인
app.route('/health', health);

// 호출 주체: 확인하지 못함(부르는 화면 없음, 인증 없이 열려 있음). 존폐는 운영 호출 수를 본 뒤 정한다.
app.route('/notifications/slack', slack);
app.route('/notifications/email', email);
// 호출 주체: 확인하지 못함(부르는 화면 없음, 관리자 전용)
app.route('/notifications/newsletter', newsletter);

// 호출 주체: 확인하지 못함(부르는 화면 없음)
app.route('/api/v1/users', users);
app.route('/api/v1/sessions', sessions);
app.route('/api/v1/roadmap', roadmap);
// 호출 주체: 화면(관리자 역할 관리, 권한 판정)
app.route('/api/v1/permissions', permissions);

// 호출 주체: 화면(서비스, 주문, 블로그, 공지, 포트폴리오, 제품 문의)
// 블로그는 Pages Functions(functions/)도 부른다.
app.route('/api/v1/services', services);
app.route('/api/v1/orders', orders);
app.route('/api/v1/blog', blog);
app.route('/api/v1/notices', notices);
app.route('/api/v1/portfolio', portfolio);
app.route('/api/v1/product-inquiries', productInquiries);
// 호출 주체: 없음(부르는 화면 없음). 주문을 만드는 경로라 남겨 둔다(2026-12-26 결정).
app.route('/api/v1/cart', cart);
// 호출 주체: 없음(부르는 화면 없음). GitHub 릴리스 동기화 cron 이 채운 표를 읽는 조회 경로다.
app.route('/api/v1/changelog-entries', changelogEntries);

// 호출 주체: 화면(관리자 D1 모니터링)이 /d1/* 를 부르지만, 화면 빌드에는 서비스 키가 없어 401 이 난다.
// X-Service-Key 를 가진 호출 주체는 확인하지 못함(이 경로를 쓰던 mcp-server 는 저장소에서 지웠다).
app.route('/api/v1/admin', admin);
// 호출 주체: 화면(관리자 화면의 접근 판정, 로그인 토큰 인증)
app.route('/api/v1/admins', admins);
// 호출 주체: 화면(로그인한 사용자의 알림함)
app.route('/api/v1/notifications', userNotifications);

// OAuth 2.0 서버
// 호출 주체: /authorize 는 외부 앱이 보낸 브라우저 요청과 화면(동의 화면),
//            /token 과 /revoke 는 등록된 외부 클라이언트(Minu 앱)와 로그인한 사용자
app.route('/oauth/authorize', authorize);
app.route('/oauth/token', token);
app.route('/oauth/revoke', revoke);

// 소셜 로그인
// 호출 주체: 화면(로그인 화면)과 각 제공자의 콜백
app.route('/oauth/google', googleOAuth);
app.route('/oauth/github', githubOAuth);
app.route('/oauth/kakao', kakaoOAuth);
app.route('/oauth/microsoft', microsoftOAuth);
app.route('/oauth/apple', appleOAuth);

// 호출 주체: 확인하지 못함(부르는 화면 없음, 로그인 처리에 연결돼 있지 않음)
app.route('/auth/2fa', twoFactorAuth);

// 호출 주체: 화면(결제 승인, 결제 내역)
app.route('/api/v1/payments', toss);
// 호출 주체: 확인하지 못함(부르는 화면 없음). 조회 3개만 남아 있다(이슈 #70).
app.route('/api/v1/subscriptions', subscription);

// 호출 주체: 확인하지 못함(부르는 화면 없음)
app.route('/api/v1/rag/search', search);

// 호출 주체: 화면(파일 올리기와 내려받기)
app.route('/api/v1/storage', r2);

// 호출 주체: 화면(실시간 알림, WebSocket)
app.route('/realtime', websocket);

// 호출 주체: 화면(로그인, 가입, 토큰 갱신, 로그아웃)
app.route('/auth', login);

// MCP, Minu 연동
// 호출 주체: Minu 앱(find, frame, build, keep). 2026-12-26 기준 앱 주소 4개가 DNS 에 없어
// 실제 호출은 없다. Minu 를 다시 열 때 쓰려고 남겨 둔다(2026-12-26 결정).
app.route('/mcp/auth', mcpAuth);
app.route('/mcp/events', mcpEvents);
app.route('/mcp/router', mcpRouter);
app.route('/mcp/sync', mcpSync);
app.route('/minu/oauth', minuOAuthCallback);
app.route('/minu/token', minuTokenExchange);
app.route('/minu/webhook', minuWebhook);

// 호출 주체: 확인하지 못함(부르는 화면 없음). /profile/webhook 은 시크릿이 없어 항상 500 이다.
app.route('/profile', profileSync);

// AI
// 호출 주체: 없음(부르는 화면 없음, 2026-12-05 에 채팅 화면을 뺐다). 로그인 토큰으로 직접 호출할 때만 쓴다.
// /ai 는 /api/v1/ai 와 같은 핸들러를 가리키는 옛 주소다.
app.route('/ai', claudeAI);
app.route('/api/v1/ai', claudeAI);

// 호출 주체: 확인하지 못함(부르는 화면 없음, 관리자 전용)
app.route('/webhooks', webhookSend);

// 호출 주체: /cron/github-releases 는 매시간 cron(아래 scheduled)과 관리자의 수동 실행,
//            /cron/weekly-recap 은 확인하지 못함(cron 예약 없음)
app.route('/cron/github-releases', githubReleases);
app.route('/cron/weekly-recap', weeklyRecap);

// 호출 주체: 화면(관리자 D1 모니터링). 인증 없이 열려 있어 표 이름과 행 수가 누구에게나 보인다(2026-12-26 확인, 미수정).
app.route('/monitoring/d1', d1Monitoring);

// 404 핸들러
app.notFound((c) => {
  return c.json({
    error: 'Not Found',
    message: '요청한 엔드포인트를 찾을 수 없습니다.',
    path: new URL(c.req.url).pathname,
  }, 404);
});

// 에러 핸들러
app.onError((err, c) => {
  console.error('API Error:', err);
  return c.json({
    error: 'Internal Server Error',
    message: err.message || '서버 오류가 발생했습니다.',
    requestId: c.req.header('CF-Ray') || 'unknown',
  }, 500);
});

// Scheduled 이벤트 핸들러 (Cron)
export default {
  fetch: app.fetch,
  async scheduled(event: ScheduledEvent, env: AppType['Bindings'], ctx: ExecutionContext) {
    console.log(`Cron triggered at ${new Date(event.scheduledTime).toISOString()}, cron: ${event.cron}`);

    // 매시간 - GitHub 릴리즈 동기화
    if (event.cron === '0 * * * *') {
      ctx.waitUntil(syncGitHubReleases(env));
    }
  },
};
