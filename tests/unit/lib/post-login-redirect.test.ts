import { beforeEach, describe, expect, it } from 'vitest'
import {
  isSafeReturnPath,
  returnPathFromState,
  savePostLoginRedirect,
  takePostLoginRedirect,
} from '@/lib/post-login-redirect'

describe('로그인 뒤 돌아갈 주소', () => {
  beforeEach(() => sessionStorage.clear())

  it('같은 사이트 안의 경로만 받는다', () => {
    expect(isSafeReturnPath('/oauth/consent?client_id=a&redirect_uri=https%3A%2F%2Fx')).toBe(true)
    expect(isSafeReturnPath('/admin')).toBe(true)
    for (const bad of ['https://evil.example/', '//evil.example/x', '/\\evil.example', 'javascript:alert(1)', '', null, undefined]) {
      expect(isSafeReturnPath(bad), String(bad)).toBe(false)
    }
  })

  it('화면 이동 상태에서 쿼리와 해시를 살려 주소를 만든다', () => {
    expect(returnPathFromState({ from: { pathname: '/oauth/consent', search: '?client_id=a&state=s', hash: '#x' } }))
      .toBe('/oauth/consent?client_id=a&state=s#x')
    expect(returnPathFromState(null)).toBe('/')
    expect(returnPathFromState({ from: { pathname: '//evil.example' } })).toBe('/')
  })

  it('저장한 주소는 한 번만 꺼낼 수 있고, 안전하지 않은 값은 저장되지 않는다', () => {
    savePostLoginRedirect('/oauth/consent?client_id=a')
    expect(takePostLoginRedirect()).toBe('/oauth/consent?client_id=a')
    expect(takePostLoginRedirect()).toBeNull()

    savePostLoginRedirect('//evil.example')
    expect(takePostLoginRedirect()).toBeNull()

    // 누군가 저장소에 직접 넣어도 꺼낼 때 다시 검사한다
    sessionStorage.setItem('ioa_post_login_redirect', 'https://evil.example')
    expect(takePostLoginRedirect()).toBeNull()
  })
})
