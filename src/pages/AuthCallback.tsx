import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { setUser as setSentryUser } from '@/lib/sentry';
import { decodeJwtPayload } from '@/lib/jwt-payload';
import { takePostLoginRedirect } from '@/lib/post-login-redirect';

// Workers 인증 토큰 저장 키
const WORKERS_TOKEN_KEY = 'workers_auth_tokens';
const AUTH_PROVIDER_KEY = 'auth_provider';

/**
 * Workers 토큰 타입
 */
interface WorkersTokens {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
  user: {
    id: string;
    email: string;
    name: string | null;
    avatarUrl?: string | null;
    isAdmin?: boolean;
  };
}

/**
 * JWT 페이로드 타입
 */
interface JwtPayload {
  sub: string;
  email: string;
  name?: string | null;
  avatar_url?: string | null;
  type?: 'access' | 'refresh';
  iss?: string;
  iat?: number;
  exp?: number;
}

/**
 * JWT 페이로드에서 사용자 정보 추출
 */
function parseJwtPayload(token: string): JwtPayload | null {
  return decodeJwtPayload<JwtPayload>(token);
}

/**
 * OAuth 콜백 처리 페이지
 * Workers OAuth 및 Supabase OAuth 인증 후 리다이렉트되는 페이지
 */
const AuthCallback = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState<'processing' | 'success' | 'error'>('processing');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const handleCallback = async () => {
      // 1. Workers OAuth 콜백 확인 (쿼리 파라미터)
      const accessToken = searchParams.get('access_token');
      const refreshToken = searchParams.get('refresh_token');
      const expiresIn = searchParams.get('expires_in');
      const error = searchParams.get('error');

      // 에러 확인
      if (error) {
        console.error('OAuth Error:', error);
        setStatus('error');
        setErrorMessage(error);
        setTimeout(() => {
          navigate('/login?error=' + encodeURIComponent(error), { replace: true });
        }, 1500);
        return;
      }

      // Workers OAuth 토큰이 있는 경우
      if (accessToken && refreshToken && expiresIn) {
        console.log('Workers OAuth 콜백 처리 중...');

        // JWT에서 사용자 정보 추출
        const payload = parseJwtPayload(accessToken);
        if (!payload) {
          setStatus('error');
          setErrorMessage('토큰 파싱 실패');
          setTimeout(() => {
            navigate('/login?error=invalid_token', { replace: true });
          }, 1500);
          return;
        }

        // Workers 토큰 저장 (JWT에서 사용자 정보 추출)
        const tokens: WorkersTokens = {
          accessToken,
          refreshToken,
          expiresAt: Date.now() + parseInt(expiresIn) * 1000,
          user: {
            id: payload.sub,
            email: payload.email,
            name: payload.name || payload.email.split('@')[0], // JWT에서 이름 사용, 없으면 이메일에서 추출
            avatarUrl: payload.avatar_url || null, // JWT에서 아바타 URL 사용
          },
        };

        try {
          localStorage.setItem(WORKERS_TOKEN_KEY, JSON.stringify(tokens));
          localStorage.setItem(AUTH_PROVIDER_KEY, 'workers');

          // Sentry 사용자 설정
          setSentryUser({
            id: tokens.user.id,
            email: tokens.user.email,
            username: tokens.user.name || tokens.user.email.split('@')[0],
          });

          setStatus('success');
          console.log('Workers OAuth 로그인 성공:', tokens.user.email);

          // 로그인 전에 보던 화면(저장돼 있으면)으로, 없으면 홈으로 돌아간다
          const returnPath = takePostLoginRedirect() ?? '/';
          setTimeout(() => {
            navigate(returnPath, { replace: true });
          }, 500);
        } catch (e) {
          console.error('토큰 저장 실패:', e);
          setStatus('error');
          setErrorMessage('토큰 저장 실패');
          setTimeout(() => {
            navigate('/login?error=storage_error', { replace: true });
          }, 1500);
        }
        return;
      }

      // Workers OAuth 토큰이 없으면 로그인 페이지로
      // (Supabase OAuth 폴백 제거 - Workers 전용)
      console.log('Workers OAuth 토큰이 없음, 로그인 페이지로 이동');
      navigate('/login', { replace: true });
    };

    handleCallback();
  }, [navigate, searchParams]);

  return (
    <div className="flex items-center justify-center min-h-screen bg-background">
      <div className="text-center space-y-4">
        {status === 'processing' && (
          <>
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
            <p className="text-muted-foreground">로그인 처리 중...</p>
          </>
        )}
        {status === 'success' && (
          <>
            <div className="h-12 w-12 rounded-full bg-green-500 mx-auto flex items-center justify-center">
              <svg className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <p className="text-green-600">로그인 성공!</p>
          </>
        )}
        {status === 'error' && (
          <>
            <div className="h-12 w-12 rounded-full bg-red-500 mx-auto flex items-center justify-center">
              <svg className="h-6 w-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </div>
            <p className="text-red-600">로그인 실패</p>
            {errorMessage && <p className="text-sm text-muted-foreground">{errorMessage}</p>}
          </>
        )}
      </div>
    </div>
  );
};

export default AuthCallback;
