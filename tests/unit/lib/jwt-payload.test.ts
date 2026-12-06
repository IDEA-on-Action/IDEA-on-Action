import { describe, it, expect } from 'vitest'
import { decodeJwtPayload, repairMisdecodedUtf8 } from '@/lib/jwt-payload'

function tokenOf(payload: unknown): string {
  const bytes = new TextEncoder().encode(JSON.stringify(payload))
  const base64url = btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
  return `header.${base64url}.signature`
}

describe('decodeJwtPayload', () => {
  it('한글 이름을 깨뜨리지 않고 읽어야 함', () => {
    expect(decodeJwtPayload<{ name: string }>(tokenOf({ name: '홍길동' }))?.name).toBe('홍길동')
  })

  it('base64url 전용 문자(-, _)가 들어 있어도 읽어야 함', () => {
    const payload = { name: '???>>>~~~', sub: 'u-1' }
    expect(tokenOf(payload)).toMatch(/[-_]/)
    expect(decodeJwtPayload(tokenOf(payload))).toEqual(payload)
  })

  it('형식이 다르면 null 을 돌려줘야 함', () => {
    expect(decodeJwtPayload('not-a-token')).toBeNull()
    expect(decodeJwtPayload('a.%%%.c')).toBeNull()
  })
})

describe('repairMisdecodedUtf8', () => {
  it('Latin-1 로 잘못 읽힌 한글을 되살려야 함', () => {
    const broken = String.fromCharCode(...new TextEncoder().encode('홍길동'))
    expect(broken).not.toBe('홍길동')
    expect(repairMisdecodedUtf8(broken)).toBe('홍길동')
  })

  it('정상 값은 그대로 둬야 함', () => {
    expect(repairMisdecodedUtf8('홍길동')).toBe('홍길동')
    expect(repairMisdecodedUtf8('Admin User')).toBe('Admin User')
    expect(repairMisdecodedUtf8('José')).toBe('José')
    expect(repairMisdecodedUtf8(null)).toBeNull()
    expect(repairMisdecodedUtf8(undefined)).toBeUndefined()
  })
})
