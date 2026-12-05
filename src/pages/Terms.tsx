/**
 * 이용약관
 *
 * 문안의 원본은 IOA-MKT-004(홈페이지 법적 고지 개정 초안)이고, 대표가 확정한 내용이다.
 * 2026-12 개편으로 회원 가입, 결제, 구독 기능을 내렸으므로 구독, 결제와 환불, 서비스 수준 보장 조항을 지웠다.
 * 문안을 바꿀 때는 원본 문서를 먼저 고치고 대표 확인을 받은 뒤에 이 파일을 고친다.
 */

import { Helmet } from 'react-helmet-async'
import { Link } from 'react-router-dom'
import { PageLayout } from '@/components/layouts/PageLayout'

const EFFECTIVE_DATE = '2026년 12월 5일'

const H2 = 'text-2xl font-bold mt-12 mb-6 pb-3 border-b-2 border-primary/30'

export default function Terms() {
  return (
    <>
      <Helmet>
        <title>이용약관 - 생각과 행동</title>
        <meta name="description" content="생각과 행동 (IDEA on Action) 사이트 이용약관입니다." />
      </Helmet>

      <PageLayout title="이용약관" description="생각과 행동 (IDEA on Action) 사이트 이용약관입니다.">
        <div className="prose prose-slate dark:prose-invert max-w-4xl mx-auto">
          <div className="bg-primary/10 border-l-4 border-primary px-6 py-3 mb-8 rounded-r-lg">
            <p className="text-sm font-semibold mb-0">
              <span className="text-primary">시행일</span>: {EFFECTIVE_DATE} (개정)
            </p>
          </div>

          <h2 className={H2}>제1조 (목적)</h2>
          <p className="leading-relaxed">
            이 약관은 생각과행동(IDEA on Action, 이하 「회사」)이 운영하는 사이트(ideaonaction.ai, 이하 「사이트」)의 이용
            조건을 정합니다.
          </p>

          <h2 className={H2}>제2조 (사이트가 제공하는 것)</h2>
          <ol>
            <li>회사의 제품과 서비스(FDE Platform, AI 운영 파트너) 소개</li>
            <li>수행 사례와 블로그 글</li>
            <li>제품·서비스 도입 문의의 접수</li>
          </ol>
          <p className="leading-relaxed">
            사이트는 회원 가입, 온라인 결제, 구독 기능을 제공하지 않습니다. 제품과 서비스의 공급 조건은 회사와 고객이 따로
            맺는 계약으로 정합니다.
          </p>

          <h2 className={H2}>제3조 (약관의 효력과 변경)</h2>
          <p className="leading-relaxed">
            이 약관은 사이트에 게시한 때부터 효력이 있습니다. 회사는 약관을 바꿀 때 적용일 7일 전부터 사이트에서 알립니다.
          </p>

          <h2 className={H2}>제4조 (서비스의 변경과 중단)</h2>
          <p className="leading-relaxed">
            회사는 운영상 필요하면 사이트의 내용을 바꾸거나 일부를 중단할 수 있고, 점검이나 장애로 사이트를 일시적으로
            이용하지 못할 수 있습니다.
          </p>

          <h2 className={H2}>제5조 (개인정보 보호)</h2>
          <p className="leading-relaxed">
            회사는 <Link to="/privacy">개인정보처리방침</Link>에 따라 이용자의 개인정보를 처리합니다.
          </p>

          <h2 className={H2}>제6조 (이용자의 의무)</h2>
          <p className="leading-relaxed">이용자는 다음 행위를 해서는 안 됩니다.</p>
          <ol>
            <li>문의 양식에 거짓 정보나 다른 사람의 정보를 적는 행위</li>
            <li>사이트의 운영을 방해하거나 비정상적인 방법으로 접근하는 행위</li>
            <li>회사나 제3자의 권리를 침해하는 행위</li>
          </ol>

          <h2 className={H2}>제7조 (저작권)</h2>
          <p className="leading-relaxed">
            사이트에 실린 글, 그림, 문서의 저작권은 회사에 있습니다. 출처를 밝힌 인용은 허용하고, 회사의 허락 없이 영리
            목적으로 복제하거나 배포해서는 안 됩니다.
          </p>

          <h2 className={H2}>제8조 (책임의 한계)</h2>
          <p className="leading-relaxed">
            사이트의 내용은 제품과 서비스의 일반적인 소개이고, 개별 계약의 조건이나 성능을 보증하지 않습니다. 회사는
            천재지변이나 이용자의 책임 있는 사유로 생긴 손해에 대해 책임을 지지 않습니다.
          </p>

          <h2 className={H2}>제9조 (분쟁 해결)</h2>
          <p className="leading-relaxed">
            이 약관은 대한민국 법을 따르고, 분쟁이 생기면 민사소송법이 정한 관할 법원에서 해결합니다.
          </p>

          <hr className="my-8" />

          <div className="bg-muted/50 p-6 rounded-lg">
            <h3 className="text-lg font-semibold mb-2">부칙</h3>
            <p>
              <strong>제1조 (시행일)</strong>: 이 약관은 {EFFECTIVE_DATE}부터 시행합니다.
            </p>
          </div>

          <div className="mt-8 text-sm text-muted-foreground">
            <p>
              <strong>사업자 정보</strong>
            </p>
            <p>상호: 생각과 행동 (IDEA on Action)</p>
            <p>대표자: 서민원</p>
            <p>사업자등록번호: 537-05-01511</p>
            <p>주소: 경기도 시흥시 대은로104번길 11 (은행동, 우남아파트) 103동 601호</p>
            <p>이메일: sinclair.seo@ideaonaction.ai</p>
            <p>전화: 010-4904-2671</p>
          </div>
        </div>
      </PageLayout>
    </>
  )
}
