/**
 * OAuth 동의 화면 (/oauth/consent)
 *
 * 외부 앱이 api 의 GET /oauth/authorize 로 보낸 요청은 검증을 거쳐 같은 쿼리로 이 화면에 온다.
 * 1) 로그인하지 않았으면 로그인 화면으로 보냈다가 이 주소(쿼리 포함)로 돌아온다.
 * 2) GET /oauth/authorize/info 로 앱 이름·요청 권한·동의 기억 여부를 받는다.
 * 3) 이미 동의한 권한이면 묻지 않고, 아니면 허용·거부를 받아 POST /oauth/authorize 로 보낸다.
 *    서버가 돌려준 주소(등록된 redirect_uri)로 이동한다.
 */

import { useCallback, useEffect, useRef, useState } from 'react'
import { Navigate, useLocation, useSearchParams } from 'react-router-dom'
import { Helmet } from 'react-helmet-async'
import { AlertCircle, Loader2 } from 'lucide-react'
import { useAuth } from '@/hooks/auth/useAuth'
import { callWorkersApi } from '@/integrations/cloudflare/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'

interface ConsentInfo {
  client: { client_id: string; name: string; description: string | null }
  scopes: string[]
  remembered: boolean
}

const SCOPE_LABELS: Record<string, string> = {
  openid: '계정 식별자 확인',
  profile: '이름과 이메일 주소 보기',
  'subscription:read': '구독 정보 보기',
  'subscription:write': '구독 변경',
}

export default function OAuthConsent() {
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const { isAuthenticated, loading: authLoading, getAccessToken } = useAuth()

  const [info, setInfo] = useState<ConsentInfo | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const autoSubmitted = useRef(false)

  const clientId = searchParams.get('client_id') ?? ''
  const redirectUri = searchParams.get('redirect_uri') ?? ''
  const scope = searchParams.get('scope') ?? 'openid profile'

  const submit = useCallback(async (consent: boolean) => {
    const token = getAccessToken()
    if (!token) return
    setSubmitting(true)
    setError(null)
    const { data, error: apiError } = await callWorkersApi<{ redirect: string }>('/oauth/authorize', {
      method: 'POST',
      token,
      body: {
        client_id: clientId,
        redirect_uri: redirectUri,
        scope,
        state: searchParams.get('state') ?? undefined,
        code_challenge: searchParams.get('code_challenge') ?? undefined,
        code_challenge_method: searchParams.get('code_challenge_method') ?? undefined,
        nonce: searchParams.get('nonce') ?? undefined,
        consent,
      },
    })
    if (apiError || !data?.redirect) {
      setSubmitting(false)
      setError(apiError ?? '요청을 처리하지 못했습니다.')
      return
    }
    window.location.assign(data.redirect)
  }, [clientId, redirectUri, scope, searchParams, getAccessToken])

  // 앱 정보와 동의 기억 여부를 받는다
  useEffect(() => {
    if (authLoading || !isAuthenticated) return
    if (!clientId || !redirectUri) {
      setError('요청에 앱 정보가 없습니다. 이용하던 앱에서 다시 로그인해 주세요.')
      return
    }
    const token = getAccessToken()
    if (!token) return
    const query = new URLSearchParams({ client_id: clientId, redirect_uri: redirectUri, scope })
    callWorkersApi<ConsentInfo>(`/oauth/authorize/info?${query}`, { token }).then(({ data, error: apiError }) => {
      if (apiError || !data) setError(apiError ?? '앱 정보를 불러오지 못했습니다.')
      else setInfo(data)
    })
  }, [authLoading, isAuthenticated, clientId, redirectUri, scope, getAccessToken])

  // 이미 동의한 권한이면 묻지 않고 진행한다
  useEffect(() => {
    if (info?.remembered && !autoSubmitted.current) {
      autoSubmitted.current = true
      void submit(true)
    }
  }, [info, submit])

  if (!authLoading && !isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  const waiting = authLoading || (!info && !error) || (info?.remembered && !error)

  return (
    <>
      <Helmet>
        <title>앱 연결 승인 | IDEA on Action</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="w-full max-w-md">
          {waiting ? (
            <CardContent className="flex flex-col items-center gap-3 py-12 text-muted-foreground">
              <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
              <p>앱 연결을 확인하고 있습니다.</p>
            </CardContent>
          ) : error && !info ? (
            <CardContent className="py-8">
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            </CardContent>
          ) : info ? (
            <>
              <CardHeader>
                <CardTitle className="text-xl">{info.client.name}에서 계정 연결을 요청합니다</CardTitle>
                <CardDescription>
                  허용하면 {info.client.name}이(가) 아래 정보를 사용할 수 있습니다. 한 번 허용한 범위는 다시 묻지 않습니다.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {error && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}
                <ul className="list-disc space-y-1 pl-5 text-sm">
                  {info.scopes.map((s) => (
                    <li key={s}>{SCOPE_LABELS[s] ?? s}</li>
                  ))}
                </ul>
              </CardContent>
              <CardFooter className="flex gap-2">
                <Button variant="outline" className="flex-1" disabled={submitting} onClick={() => void submit(false)}>
                  거부
                </Button>
                <Button className="flex-1" disabled={submitting} onClick={() => void submit(true)}>
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : '허용'}
                </Button>
              </CardFooter>
            </>
          ) : null}
        </Card>
      </div>
    </>
  )
}
