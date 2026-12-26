/**
 * Cloudflare Workers API 클라이언트
 */

// API 엔드포인트 설정
const WORKERS_API_URL = import.meta.env.VITE_WORKERS_API_URL || 'https://api.ideaonaction.ai';

interface ApiOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  body?: unknown;
  headers?: Record<string, string>;
  token?: string;
}

interface ApiResponse<T = unknown> {
  data: T | null;
  error: string | null;
  status: number;
}

/**
 * Workers API 호출 헬퍼
 */
export async function callWorkersApi<T = unknown>(
  endpoint: string,
  options: ApiOptions = {}
): Promise<ApiResponse<T>> {
  const { method = 'GET', body, headers = {}, token } = options;

  const requestHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    ...headers,
  };

  if (token) {
    requestHeaders['Authorization'] = `Bearer ${token}`;
  }

  try {
    const response = await fetch(`${WORKERS_API_URL}${endpoint}`, {
      method,
      headers: requestHeaders,
      body: body ? JSON.stringify(body) : undefined,
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        data: null,
        error: data.error || data.message || 'API 오류가 발생했습니다',
        status: response.status,
      };
    }

    return {
      data: data as T,
      error: null,
      status: response.status,
    };
  } catch (error) {
    console.error('Workers API 호출 오류:', error);
    return {
      data: null,
      error: error instanceof Error ? error.message : '네트워크 오류가 발생했습니다',
      status: 0,
    };
  }
}

/**
 * 인증 API
 */
export const authApi = {
  register: async (email: string, password: string, name?: string) => {
    return callWorkersApi<{
      user: { id: string; email: string; name: string | null };
      accessToken: string;
      refreshToken: string;
      expiresIn: number;
    }>('/auth/register', {
      method: 'POST',
      body: { email, password, name },
    });
  },

  login: async (email: string, password: string) => {
    return callWorkersApi<{
      user: { id: string; email: string; name: string | null; avatarUrl: string | null; isAdmin: boolean };
      accessToken: string;
      refreshToken: string;
      expiresIn: number;
    }>('/auth/login', {
      method: 'POST',
      body: { email, password },
    });
  },

  refresh: async (refreshToken: string) => {
    return callWorkersApi<{
      accessToken: string;
      refreshToken: string;
      expiresIn: number;
    }>('/auth/refresh', {
      method: 'POST',
      body: { refreshToken },
    });
  },

  logout: async (refreshToken: string) => {
    return callWorkersApi('/auth/logout', {
      method: 'POST',
      body: { refreshToken },
    });
  },

  forgotPassword: async (email: string) => {
    return callWorkersApi('/auth/forgot-password', {
      method: 'POST',
      body: { email },
    });
  },

  resetPassword: async (token: string, password: string) => {
    return callWorkersApi('/auth/reset-password', {
      method: 'POST',
      body: { token, password },
    });
  },
};

/**
 * 결제 API
 *
 * 서버는 토스 결제 핸들러를 /api/v1/payments 에 바로 붙인다 (/toss 접두가 없다)
 */
export const paymentsApi = {
  confirm: async (token: string, data: { paymentKey: string; orderId: string; amount: number }) => {
    return callWorkersApi('/api/v1/payments/confirm', {
      method: 'POST',
      token,
      body: data,
    });
  },

  issueBillingKey: async (token: string, data: { authKey: string; customerKey: string }) => {
    return callWorkersApi('/api/v1/payments/billing-key', {
      method: 'POST',
      token,
      body: data,
    });
  },

  subscriptionPayment: async (token: string, data: {
    billingKey: string;
    customerKey: string;
    amount: number;
    orderId: string;
    orderName: string;
  }) => {
    return callWorkersApi('/api/v1/payments/subscription', {
      method: 'POST',
      token,
      body: data,
    });
  },

  cancel: async (token: string, data: { paymentKey: string; cancelReason: string; cancelAmount?: number }) => {
    return callWorkersApi('/api/v1/payments/cancel', {
      method: 'POST',
      token,
      body: data,
    });
  },

  history: async (token: string, params?: { limit?: number; offset?: number; subscriptionId?: string }) => {
    const queryParams = new URLSearchParams();
    if (params?.limit) queryParams.set('limit', String(params.limit));
    if (params?.offset) queryParams.set('offset', String(params.offset));
    if (params?.subscriptionId) queryParams.set('subscription_id', params.subscriptionId);
    const query = queryParams.toString();
    return callWorkersApi(`/api/v1/payments/history${query ? `?${query}` : ''}`, { token });
  },
};

/**
 * 스토리지 API
 */
export const storageApi = {
  list: async (token: string, folder?: string) => {
    const query = folder ? `?folder=${folder}` : '';
    return callWorkersApi(`/api/v1/storage/files${query}`, { token });
  },

  upload: async (token: string, file: File, folder?: string) => {
    const formData = new FormData();
    formData.append('file', file);
    if (folder) formData.append('folder', folder);

    const response = await fetch(`${WORKERS_API_URL}/api/v1/storage/upload`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
      body: formData,
    });

    const data = await response.json();
    return {
      data: response.ok ? data : null,
      error: response.ok ? null : data.error,
      status: response.status,
    };
  },

  delete: async (token: string, fileId: string) => {
    return callWorkersApi(`/api/v1/storage/files/${fileId}`, {
      method: 'DELETE',
      token,
    });
  },

  download: async (token: string, fileId: string) => {
    const response = await fetch(`${WORKERS_API_URL}/api/v1/storage/files/${fileId}/download`, {
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    });
    return response;
  },

  getPublicUrl: (path: string) => {
    return `${WORKERS_API_URL}/api/v1/storage/public/${path}`;
  },
};

/**
 * 실시간 API (WebSocket)
 */
export const realtimeApi = {
  /**
   * 실시간 방에 연결한다. 서버가 로그인 토큰으로 사용자를 확인하므로 token 이 있어야 연결된다.
   * 브라우저의 WebSocket 은 Authorization 헤더를 실을 수 없어서 토큰을 서브프로토콜로 보낸다.
   * (주소에 넣으면 접속 기록에 남는다.)
   */
  connect: (roomId: string, token?: string | null) => {
    const wsUrl = WORKERS_API_URL.replace('https://', 'wss://').replace('http://', 'ws://');
    const url = `${wsUrl}/realtime/${roomId}`;
    return token ? new WebSocket(url, ['ioa-auth', token]) : new WebSocket(url);
  },

  getPresence: async (roomId: string) => {
    return callWorkersApi(`/realtime/${roomId}/presence`);
  },

  getStats: async (roomId: string) => {
    return callWorkersApi(`/realtime/${roomId}/stats`);
  },
};

/**
 * 서비스 API
 */
export const servicesApi = {
  list: async (params?: {
    status?: string;
    category_id?: string;
    sort_by?: string;
    limit?: number;
    offset?: number;
  }) => {
    const query = new URLSearchParams();
    if (params?.status) query.set('status', params.status);
    if (params?.category_id) query.set('category_id', params.category_id);
    if (params?.sort_by) query.set('sort_by', params.sort_by);
    if (params?.limit) query.set('limit', String(params.limit));
    if (params?.offset) query.set('offset', String(params.offset));
    const queryString = query.toString();
    return callWorkersApi(`/api/v1/services${queryString ? `?${queryString}` : ''}`);
  },

  getById: async (id: string) => {
    return callWorkersApi(`/api/v1/services/${id}`);
  },

  getBySlug: async (slug: string) => {
    return callWorkersApi(`/api/v1/services/slug/${slug}`);
  },

  getCategories: async () => {
    return callWorkersApi('/api/v1/services/categories/list');
  },

  getCategoryCount: async (categoryId: string) => {
    return callWorkersApi(`/api/v1/services/categories/${categoryId}/count`);
  },

  create: async (token: string, data: Record<string, unknown>) => {
    return callWorkersApi('/api/v1/services', {
      method: 'POST',
      token,
      body: data,
    });
  },

  update: async (token: string, id: string, data: Record<string, unknown>) => {
    return callWorkersApi(`/api/v1/services/${id}`, {
      method: 'PATCH',
      token,
      body: data,
    });
  },

  delete: async (token: string, id: string) => {
    return callWorkersApi(`/api/v1/services/${id}`, {
      method: 'DELETE',
      token,
    });
  },
};

/**
 * 주문 API
 */
export const ordersApi = {
  list: async (token: string, params?: { status?: string; limit?: number; offset?: number }) => {
    const query = new URLSearchParams();
    if (params?.status) query.set('status', params.status);
    if (params?.limit) query.set('limit', String(params.limit));
    if (params?.offset) query.set('offset', String(params.offset));
    const queryString = query.toString();
    return callWorkersApi(`/api/v1/orders${queryString ? `?${queryString}` : ''}`, { token });
  },

  getById: async (token: string, id: string) => {
    return callWorkersApi(`/api/v1/orders/${id}`, { token });
  },

  create: async (token: string, data: { items: Array<{ service_id: string; package_id?: string; quantity?: number }>; notes?: string }) => {
    return callWorkersApi('/api/v1/orders', {
      method: 'POST',
      token,
      body: data,
    });
  },

  update: async (token: string, id: string, data: Record<string, unknown>) => {
    return callWorkersApi(`/api/v1/orders/${id}`, {
      method: 'PATCH',
      token,
      body: data,
    });
  },

  cancel: async (token: string, id: string) => {
    return callWorkersApi(`/api/v1/orders/${id}`, {
      method: 'DELETE',
      token,
    });
  },

  updateStatus: async (token: string, id: string, status: string) => {
    return callWorkersApi(`/api/v1/orders/${id}`, {
      method: 'PATCH',
      token,
      body: { status },
    });
  },
};

/**
 * 장바구니 API
 */
export const cartApi = {
  get: async (token: string) => {
    return callWorkersApi('/api/v1/cart', { token });
  },

  add: async (token: string, data: { service_id: string; package_id?: string; quantity?: number }) => {
    return callWorkersApi('/api/v1/cart', {
      method: 'POST',
      token,
      body: data,
    });
  },

  updateQuantity: async (token: string, id: string, quantity: number) => {
    return callWorkersApi(`/api/v1/cart/${id}`, {
      method: 'PATCH',
      token,
      body: { quantity },
    });
  },

  remove: async (token: string, id: string) => {
    return callWorkersApi(`/api/v1/cart/${id}`, {
      method: 'DELETE',
      token,
    });
  },

  clear: async (token: string) => {
    return callWorkersApi('/api/v1/cart', {
      method: 'DELETE',
      token,
    });
  },

  checkout: async (token: string) => {
    return callWorkersApi('/api/v1/cart/checkout', {
      method: 'POST',
      token,
    });
  },
};

/**
 * 블로그 API
 */
export const blogApi = {
  getPosts: async (params?: {
    status?: string;
    category_id?: string;
    tag?: string;
    search?: string;
    limit?: number;
    offset?: number;
  }) => {
    const query = new URLSearchParams();
    if (params?.status) query.set('status', params.status);
    if (params?.category_id) query.set('category_id', params.category_id);
    if (params?.tag) query.set('tag', params.tag);
    if (params?.search) query.set('search', params.search);
    if (params?.limit) query.set('limit', String(params.limit));
    if (params?.offset) query.set('offset', String(params.offset));
    const queryString = query.toString();
    return callWorkersApi(`/api/v1/blog/posts${queryString ? `?${queryString}` : ''}`);
  },

  getPost: async (slug: string) => {
    return callWorkersApi(`/api/v1/blog/posts/${slug}`);
  },

  getCategories: async () => {
    return callWorkersApi('/api/v1/blog/categories');
  },

  getTags: async () => {
    return callWorkersApi('/api/v1/blog/tags');
  },

  createPost: async (token: string, data: Record<string, unknown>) => {
    return callWorkersApi('/api/v1/blog/posts', {
      method: 'POST',
      token,
      body: data,
    });
  },

  updatePost: async (token: string, id: string, data: Record<string, unknown>) => {
    return callWorkersApi(`/api/v1/blog/posts/${id}`, {
      method: 'PATCH',
      token,
      body: data,
    });
  },

  deletePost: async (token: string, id: string) => {
    return callWorkersApi(`/api/v1/blog/posts/${id}`, {
      method: 'DELETE',
      token,
    });
  },
};

/**
 * 포트폴리오 API (D1 스키마 매칭)
 */
export const portfolioApi = {
  list: async (params?: {
    category?: string;
    featured?: boolean;
    status?: 'draft' | 'published' | 'archived';
    limit?: number;
    offset?: number;
  }) => {
    const query = new URLSearchParams();
    if (params?.category) query.set('category', params.category);
    if (params?.featured) query.set('featured', 'true');
    if (params?.status) query.set('status', params.status);
    if (params?.limit) query.set('limit', String(params.limit));
    if (params?.offset) query.set('offset', String(params.offset));
    const queryString = query.toString();
    return callWorkersApi(`/api/v1/portfolio${queryString ? `?${queryString}` : ''}`);
  },

  getFeatured: async () => {
    return callWorkersApi('/api/v1/portfolio/featured');
  },

  getByCategory: async (category: string) => {
    return callWorkersApi(`/api/v1/portfolio/category/${category}`);
  },

  getById: async (id: string) => {
    return callWorkersApi(`/api/v1/portfolio/${id}`);
  },

  getBySlug: async (slug: string) => {
    return callWorkersApi(`/api/v1/portfolio/slug/${slug}`);
  },

  getByType: async (type: string) => {
    return callWorkersApi(`/api/v1/portfolio?category=${type}`);
  },

  // Admin CRUD
  create: async (token: string, data: Record<string, unknown>) => {
    return callWorkersApi('/api/v1/portfolio', {
      method: 'POST',
      token,
      body: data,
    });
  },

  update: async (token: string, id: string, data: Record<string, unknown>) => {
    return callWorkersApi(`/api/v1/portfolio/${id}`, {
      method: 'PATCH',
      token,
      body: data,
    });
  },

  delete: async (token: string, id: string) => {
    return callWorkersApi(`/api/v1/portfolio/${id}`, {
      method: 'DELETE',
      token,
    });
  },
};

/**
 * 공지사항 API
 */
export const noticesApi = {
  list: async (params?: { type?: string; include_expired?: boolean; limit?: number; offset?: number }) => {
    const query = new URLSearchParams();
    if (params?.type) query.set('type', params.type);
    if (params?.include_expired) query.set('include_expired', 'true');
    if (params?.limit) query.set('limit', String(params.limit));
    if (params?.offset) query.set('offset', String(params.offset));
    const queryString = query.toString();
    return callWorkersApi(`/api/v1/notices${queryString ? `?${queryString}` : ''}`);
  },

  getPinned: async () => {
    return callWorkersApi('/api/v1/notices/pinned');
  },

  getById: async (id: string) => {
    return callWorkersApi(`/api/v1/notices/${id}`);
  },

  create: async (token: string, data: Record<string, unknown>) => {
    return callWorkersApi('/api/v1/notices', {
      method: 'POST',
      token,
      body: data,
    });
  },

  update: async (token: string, id: string, data: Record<string, unknown>) => {
    return callWorkersApi(`/api/v1/notices/${id}`, {
      method: 'PATCH',
      token,
      body: data,
    });
  },

  delete: async (token: string, id: string) => {
    return callWorkersApi(`/api/v1/notices/${id}`, {
      method: 'DELETE',
      token,
    });
  },
};

/**
 * 구독 API
 */
export const subscriptionsApi = {
  // 플랜 목록 조회
  getPlans: async () => {
    return callWorkersApi('/api/v1/subscriptions/plans');
  },

  // 현재 구독 조회
  getCurrent: async (token: string) => {
    return callWorkersApi('/api/v1/subscriptions/current', { token });
  },

  // 구독 내역 조회
  getHistory: async (token: string) => {
    return callWorkersApi('/api/v1/subscriptions/history', { token });
  },

  // 구독 생성
  create: async (token: string, data: { plan_id: string; billing_key_id: string }) => {
    return callWorkersApi('/api/v1/subscriptions', {
      method: 'POST',
      token,
      body: data,
    });
  },

  // 구독 취소
  cancel: async (token: string, id: string, data: { cancel_immediately?: boolean; reason?: string }) => {
    return callWorkersApi(`/api/v1/subscriptions/${id}/cancel`, {
      method: 'POST',
      token,
      body: data,
    });
  },

  // 구독 재개
  resume: async (token: string, id: string) => {
    return callWorkersApi(`/api/v1/subscriptions/${id}/resume`, {
      method: 'POST',
      token,
    });
  },

  // 플랜 변경
  changePlan: async (token: string, id: string, data: { new_plan_id: string }) => {
    return callWorkersApi(`/api/v1/subscriptions/${id}/change-plan`, {
      method: 'POST',
      token,
      body: data,
    });
  },

  // 결제 수단 변경
  updatePayment: async (token: string, id: string, data: { billing_key_id: string }) => {
    return callWorkersApi(`/api/v1/subscriptions/${id}/update-payment`, {
      method: 'POST',
      token,
      body: data,
    });
  },
};

/**
 * 권한 API
 */
export const permissionsApi = {
  // 현재 사용자 권한 조회
  getMyPermissions: async (token: string) => {
    return callWorkersApi<{
      userId: string;
      isAdmin: boolean;
      roles: Array<{ id: string; name: string; permissions: string[] }>;
      permissions: string[];
    }>('/api/v1/permissions/me', { token });
  },

  // 권한 확인
  check: async (token: string, permission: string, resourceId?: string) => {
    return callWorkersApi<{ allowed: boolean; reason: string }>('/api/v1/permissions/check', {
      method: 'POST',
      token,
      body: { permission, resource_id: resourceId },
    });
  },

  // 리소스 권한 확인
  checkResource: async (token: string, resourceType: string, resourceId: string, action: 'read' | 'write' | 'delete') => {
    return callWorkersApi<{ allowed: boolean; reason: string }>('/api/v1/permissions/check-resource', {
      method: 'POST',
      token,
      body: { resource_type: resourceType, resource_id: resourceId, action },
    });
  },

  // 역할 목록 조회 (관리자)
  getRoles: async (token: string) => {
    return callWorkersApi<{ roles: Array<{ id: string; name: string; description: string; permissions: string[]; is_system: boolean }> }>(
      '/api/v1/permissions/roles',
      { token }
    );
  },

  // 역할 생성 (관리자)
  createRole: async (token: string, data: { name: string; description?: string; permissions: string[] }) => {
    return callWorkersApi<{ success: boolean; role: { id: string; name: string; description?: string; permissions: string[]; is_system: boolean } }>(
      '/api/v1/permissions/roles',
      { method: 'POST', token, body: data }
    );
  },

  // 역할 수정 (관리자)
  updateRole: async (token: string, roleId: string, data: { name?: string; description?: string; permissions?: string[] }) => {
    return callWorkersApi<{ success: boolean }>(`/api/v1/permissions/roles/${roleId}`, {
      method: 'PATCH',
      token,
      body: data,
    });
  },

  // 역할 삭제 (관리자)
  deleteRole: async (token: string, roleId: string) => {
    return callWorkersApi<{ success: boolean }>(`/api/v1/permissions/roles/${roleId}`, {
      method: 'DELETE',
      token,
    });
  },

  // 사용자 역할 조회 (관리자)
  getUserRoles: async (token: string, userId: string) => {
    return callWorkersApi<{ roles: Array<{ id: string; name: string; permissions: string[]; granted_at: string; granted_by: string; granted_by_name: string }> }>(
      `/api/v1/permissions/users/${userId}/roles`,
      { token }
    );
  },

  // 사용자에게 역할 부여 (관리자)
  assignRole: async (token: string, userId: string, roleId: string) => {
    return callWorkersApi<{ success: boolean }>(`/api/v1/permissions/users/${userId}/roles`, {
      method: 'POST',
      token,
      body: { role_id: roleId },
    });
  },

  // 사용자 역할 제거 (관리자)
  revokeRole: async (token: string, userId: string, roleId: string) => {
    return callWorkersApi<{ success: boolean }>(`/api/v1/permissions/users/${userId}/roles/${roleId}`, {
      method: 'DELETE',
      token,
    });
  },
};

/**
 * 관리자 API
 */
export const adminsApi = {
  // 관리자 목록 조회
  list: async (token: string) => {
    return callWorkersApi<{ admins: Array<{ id: string; user_id: string; email: string; role: string; created_at: string }> }>(
      '/api/v1/admins',
      { token }
    );
  },

  // 역할별 관리자 조회
  listByRole: async (token: string, role: string) => {
    return callWorkersApi<{ admins: Array<{ id: string; user_id: string; email: string; role: string; created_at: string }> }>(
      `/api/v1/admins?role=${role}`,
      { token }
    );
  },

  // 관리자 생성
  create: async (token: string, data: { user_id: string; role: string }) => {
    return callWorkersApi<{ id: string; user_id: string; role: string }>('/api/v1/admins', {
      method: 'POST',
      token,
      body: data,
    });
  },

  // 관리자 수정
  update: async (token: string, id: string, data: { role: string }) => {
    return callWorkersApi<{ success: boolean }>(`/api/v1/admins/${id}`, {
      method: 'PATCH',
      token,
      body: data,
    });
  },

  // 관리자 삭제
  delete: async (token: string, id: string) => {
    return callWorkersApi<{ success: boolean }>(`/api/v1/admins/${id}`, {
      method: 'DELETE',
      token,
    });
  },

  // 현재 사용자가 관리자인지 확인
  checkIsAdmin: async (token: string) => {
    return callWorkersApi<{ isAdmin: boolean; role: string | null }>('/api/v1/admins/me', { token });
  },
};

/**
 * 2FA API
 */
export const twoFactorApi = {
  // 2FA 설정 조회
  getSettings: async (token: string) => {
    return callWorkersApi<{
      id: string;
      user_id: string;
      enabled: boolean;
      verified_at: string | null;
      backup_codes_used: number;
      created_at: string;
      updated_at: string;
      last_used_at: string | null;
    } | null>('/api/v1/2fa/settings', { token });
  },

  // 2FA 설정 초기화 (QR 코드 생성)
  setup: async (token: string) => {
    return callWorkersApi<{
      secret: string;
      qrCode: string;
      backupCodes: string[];
    }>('/api/v1/2fa/setup', { method: 'POST', token });
  },

  // 2FA 활성화 (토큰 검증 후)
  enable: async (token: string, totpToken: string) => {
    return callWorkersApi<{ success: boolean }>('/api/v1/2fa/enable', {
      method: 'POST',
      token,
      body: { token: totpToken },
    });
  },

  // 2FA 비활성화
  disable: async (token: string, password: string) => {
    return callWorkersApi<{ success: boolean }>('/api/v1/2fa/disable', {
      method: 'POST',
      token,
      body: { password },
    });
  },

  // 백업 코드 재생성
  regenerateBackupCodes: async (token: string) => {
    return callWorkersApi<{ backupCodes: string[] }>('/api/v1/2fa/backup-codes', {
      method: 'POST',
      token,
    });
  },

  // 2FA 검증
  verify: async (token: string, totpToken: string, isBackupCode?: boolean) => {
    return callWorkersApi<{ success: boolean }>('/api/v1/2fa/verify', {
      method: 'POST',
      token,
      body: { token: totpToken, isBackupCode },
    });
  },
};
