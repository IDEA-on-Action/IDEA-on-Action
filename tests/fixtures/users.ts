/**
 * Test user fixtures for E2E tests
 *
 * IMPORTANT: Before running tests, create test users in Supabase
 * See: docs/guides/testing/test-user-setup.md
 *
 * 환경 변수로 테스트 계정 설정 가능:
 * - E2E_SUPER_ADMIN_EMAIL, E2E_SUPER_ADMIN_PASSWORD
 * - E2E_ADMIN_EMAIL, E2E_ADMIN_PASSWORD
 * - E2E_EDITOR_EMAIL, E2E_EDITOR_PASSWORD
 * - E2E_USER_EMAIL, E2E_USER_PASSWORD
 * - E2E_MINU_FREE_PASSWORD, E2E_MINU_BASIC_PASSWORD, E2E_MINU_PRO_PASSWORD,
 *   E2E_MINU_EXPIRED_PASSWORD, E2E_MINU_ENTERPRISE_PASSWORD
 *
 * 비밀번호 기본값은 두지 않는다. 환경 변수가 없으면 빈 문자열이라 로그인이 실패한다.
 */

// 환경 변수에서 테스트 계정 정보 읽기
const env = typeof process !== 'undefined' ? process.env : {};

export const testUsers = {
  // super_admin 역할 - 비밀번호는 환경 변수로만 받는다
  superAdmin: {
    email: env.E2E_SUPER_ADMIN_EMAIL || 'sinclairseo@gmail.com',
    password: env.E2E_SUPER_ADMIN_PASSWORD || '',
    username: 'sinclairseo',
    role: 'super_admin'
  },
  // admin 역할 - 비밀번호는 환경 변수로만 받는다
  admin: {
    email: env.E2E_ADMIN_EMAIL || 'admin@ideaonaction.local',
    password: env.E2E_ADMIN_PASSWORD || '',
    username: 'admin',
    role: 'admin'
  },
  // editor 역할 - 비밀번호는 환경 변수로만 받는다
  editor: {
    email: env.E2E_EDITOR_EMAIL || 'editor@ideaonaction.local',
    password: env.E2E_EDITOR_PASSWORD || '',
    username: 'editor',
    role: 'editor'
  },
  // 일반 사용자 - 비밀번호는 환경 변수로만 받는다
  regularUser: {
    email: env.E2E_USER_EMAIL || 'test-user@ideaonaction.local',
    password: env.E2E_USER_PASSWORD || '',
    username: 'test-user',
    role: 'user'
  },
  // Minu OAuth 테스트 계정
  minuFree: {
    email: 'test-free@example.com',
    password: env.E2E_MINU_FREE_PASSWORD || '',
    username: 'test-free',
    role: 'user',
    plan: 'Free',
    status: 'active'
  },
  minuBasic: {
    email: 'test-basic@example.com',
    password: env.E2E_MINU_BASIC_PASSWORD || '',
    username: 'test-basic',
    role: 'user',
    plan: 'Basic',
    status: 'active'
  },
  minuPro: {
    email: 'test-pro@example.com',
    password: env.E2E_MINU_PRO_PASSWORD || '',
    username: 'test-pro',
    role: 'user',
    plan: 'Pro',
    status: 'active'
  },
  minuExpired: {
    email: 'test-expired@example.com',
    password: env.E2E_MINU_EXPIRED_PASSWORD || '',
    username: 'test-expired',
    role: 'user',
    plan: 'Basic',
    status: 'expired'
  },
  minuEnterprise: {
    email: 'test-admin@example.com',
    password: env.E2E_MINU_ENTERPRISE_PASSWORD || '',
    username: 'test-admin',
    role: 'admin',
    plan: 'Enterprise',
    status: 'active'
  }
} as const;

/**
 * Helper function to get login credentials
 * Supports both email and username login
 */
export function getLoginCredentials(userType: keyof typeof testUsers) {
  const user = testUsers[userType];
  return {
    // Username will be converted to email@ideaonaction.local in the login flow
    identifier: user.username,
    email: user.email,
    password: user.password
  };
}
