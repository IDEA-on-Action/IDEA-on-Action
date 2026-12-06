import { describe, it, expect } from 'vitest';
import { getAdminPendingPage } from '@/config/admin-pending-pages';

describe('getAdminPendingPage', () => {
  it('서버 기능이 없는 화면은 준비 중으로 본다', () => {
    expect(getAdminPendingPage('/admin/media')).toBeDefined();
    expect(getAdminPendingPage('/admin/media/')).toBeDefined();
    expect(getAdminPendingPage('/admin/media/123')).toBeDefined();
  });

  it('동작하는 화면은 준비 중이 아니다', () => {
    for (const path of ['/admin', '/admin/services', '/admin/orders', '/admin/portfolio', '/admin/notices']) {
      expect(getAdminPendingPage(path)).toBeUndefined();
    }
  });

  it('하위 경로만 준비 중인 경우 상위 경로는 포함하지 않는다', () => {
    expect(getAdminPendingPage('/admin/blog/categories')).toBeDefined();
    expect(getAdminPendingPage('/admin/blog')).toBeUndefined();
    expect(getAdminPendingPage('/admin/blog/new')).toBeUndefined();
  });

  it('이름의 앞부분만 같은 경로는 포함하지 않는다', () => {
    expect(getAdminPendingPage('/admin/labs')).toBeUndefined();
    expect(getAdminPendingPage('/admin/users-export')).toBeUndefined();
  });
});
