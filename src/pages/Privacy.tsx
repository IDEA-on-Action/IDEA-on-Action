/**
 * 개인정보처리방침
 *
 * 문안의 원본은 IOA-MKT-004(홈페이지 법적 고지 개정 초안)이고, 대표가 확정한 내용이다.
 * 2026-12 개편으로 회원 가입, 결제, 구독, 뉴스레터 기능을 내렸으므로 그 조항을 지웠다.
 * 문안을 바꿀 때는 원본 문서를 먼저 고치고 대표 확인을 받은 뒤에 이 파일을 고친다.
 */

import { Helmet } from 'react-helmet-async'
import { PageLayout } from '@/components/layouts/PageLayout'

const EFFECTIVE_DATE = '2026년 12월 5일'
const PREVIOUS_EFFECTIVE_DATE = '2025년 11월 22일'
const CONTACT_EMAIL = 'sinclair.seo@ideaonaction.ai'
const CONTACT_PHONE = '010-4904-2671'

const H2 = 'text-2xl font-bold mt-12 mb-6 pb-3 border-b-2 border-primary/30'
const TH = 'border border-border px-4 py-2 text-left'
const TD = 'border border-border px-4 py-2'

const ITEMS: Array<[string, string, string]> = [
  [
    '제품 도입 문의',
    '회사 또는 기관명, 이름, 업무 메일, 연락처, 역할, 적용하려는 업무, 설치 환경, 희망 시기',
    '이용자가 문의 양식에 입력하고 동의',
  ],
  ['메일 문의', '메일 주소, 이름, 문의 내용에 이용자가 적은 정보', '이용자가 보낸 메일'],
  ['자동 수집', '접속 일시, IP 주소, 브라우저와 기기 정보, 방문한 화면, 쿠키', '사이트 접속 시 자동 생성'],
]

const PROCESSORS: Array<[string, string, string, string]> = [
  ['Cloudflare, Inc.', '사이트 호스팅, 데이터베이스와 파일 보관', '제2조의 모든 항목', '미국 등 Cloudflare 가 서버를 둔 국가'],
  ['Google LLC', '방문 통계 분석(Google Analytics)', '자동 수집 항목', '미국'],
]

export default function Privacy() {
  return (
    <>
      <Helmet>
        <title>개인정보처리방침 - 생각과 행동</title>
        <meta name="description" content="생각과 행동 (IDEA on Action) 개인정보처리방침입니다." />
      </Helmet>

      <PageLayout title="개인정보처리방침" description="생각과 행동은 이용자의 개인정보를 소중히 다룹니다.">
        <div className="prose prose-slate dark:prose-invert max-w-4xl mx-auto">
          <div className="bg-primary/10 border-l-4 border-primary px-6 py-3 mb-8 rounded-r-lg">
            <p className="text-sm font-semibold mb-0">
              <span className="text-primary">시행일</span>: {EFFECTIVE_DATE} (개정)
            </p>
          </div>

          <p className="leading-relaxed">
            생각과행동(IDEA on Action, 이하 「회사」)은 개인정보 보호법을 지키며, 이용자의 개인정보를 아래와 같이 처리합니다.
          </p>

          <h2 className={H2}>제1조 (처리 목적)</h2>
          <p className="leading-relaxed">회사는 다음 목적으로만 개인정보를 처리합니다.</p>
          <ol>
            <li>제품·서비스 도입 문의의 확인과 회신</li>
            <li>메일로 받은 문의의 확인과 회신</li>
            <li>사이트의 안정적인 운영과 오류 확인, 방문 통계 분석</li>
          </ol>
          <p className="leading-relaxed">
            회사는 2026년 12월 사이트 개편으로 회원 가입, 결제, 구독, 뉴스레터 기능을 종료했고, 이 목적의 개인정보를 새로
            수집하지 않습니다.
          </p>

          <h2 className={H2}>제2조 (처리하는 항목)</h2>
          <table className="w-full border-collapse border border-border text-sm">
            <thead>
              <tr className="bg-muted">
                <th className={TH}>구분</th>
                <th className={TH}>항목</th>
                <th className={TH}>수집 방법</th>
              </tr>
            </thead>
            <tbody>
              {ITEMS.map(([kind, items, method]) => (
                <tr key={kind}>
                  <td className={TD}>{kind}</td>
                  <td className={TD}>{items}</td>
                  <td className={TD}>{method}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <h2 className={H2}>제3조 (보유 기간)</h2>
          <ol>
            <li>
              제품 도입 문의와 메일 문의: 접수한 날부터 1년 동안 보유한 뒤 삭제합니다. 이용자가 그 전에 삭제를 요청하면
              지체 없이 삭제합니다.
            </li>
            <li>
              종료한 기능에서 수집했던 회원 계정 정보(메일, 이름): 가입 기능을 종료한 2026년 12월 5일부터 1년 안에
              삭제합니다. 그 전에 삭제를 요청하면 지체 없이 삭제합니다.
            </li>
            <li>접속 기록: 통신비밀보호법에 따라 3개월 동안 보관합니다.</li>
          </ol>

          <h2 className={H2}>제4조 (제3자 제공)</h2>
          <p className="leading-relaxed">
            회사는 이용자의 개인정보를 제3자에게 제공하지 않습니다. 다만 이용자가 미리 동의했거나 법령에 따라 요구받은
            경우는 예외로 합니다.
          </p>

          <h2 className={H2}>제5조 (처리 위탁과 국외 이전)</h2>
          <p className="leading-relaxed">
            회사는 사이트 운영을 위해 아래와 같이 개인정보 처리 업무를 위탁하며, 수탁자의 서버가 국외에 있어 개인정보가
            국외에서 처리될 수 있습니다.
          </p>
          <table className="w-full border-collapse border border-border text-sm">
            <thead>
              <tr className="bg-muted">
                <th className={TH}>수탁자</th>
                <th className={TH}>위탁 업무</th>
                <th className={TH}>이전되는 항목</th>
                <th className={TH}>이전 국가</th>
              </tr>
            </thead>
            <tbody>
              {PROCESSORS.map(([name, work, items, country]) => (
                <tr key={name}>
                  <td className={TD}>{name}</td>
                  <td className={TD}>{work}</td>
                  <td className={TD}>{items}</td>
                  <td className={TD}>{country}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="leading-relaxed">
            이전은 이용자가 사이트에 접속하거나 양식을 제출하는 때에 정보통신망을 통해 이루어지고, 수탁자는 위탁 업무의
            목적 안에서 제3조의 기간 동안만 보유합니다. 이용자는 문의 양식을 제출하지 않거나 브라우저에서 쿠키를 거부하는
            방법으로 이전을 거부할 수 있습니다.
          </p>

          <h2 className={H2}>제6조 (파기)</h2>
          <p className="leading-relaxed">
            보유 기간이 끝났거나 처리 목적을 달성한 개인정보는 지체 없이 파기합니다. 전자 파일은 복구할 수 없는 방법으로
            삭제하고, 종이 문서는 분쇄하거나 소각합니다.
          </p>

          <h2 className={H2}>제7조 (이용자의 권리)</h2>
          <p className="leading-relaxed">
            이용자는 언제든지 자신의 개인정보에 대해 열람, 정정, 삭제, 처리 정지를 요구할 수 있습니다. 메일({CONTACT_EMAIL})
            또는 전화({CONTACT_PHONE})로 요구하면 회사는 지체 없이 조치합니다.
          </p>

          <h2 className={H2}>제8조 (안전성 확보 조치)</h2>
          <p className="leading-relaxed">
            회사는 개인정보에 접근할 수 있는 사람을 최소한으로 제한하고, 전송 구간을 암호화하며, 관리자 계정에 추가 인증을
            적용합니다.
          </p>

          <h2 className={H2}>제9조 (쿠키)</h2>
          <p className="leading-relaxed">
            회사는 방문 통계 분석과 화면 설정(테마, 언어) 유지를 위해 쿠키와 브라우저 저장소를 사용합니다. 이용자는
            브라우저 설정에서 쿠키 저장을 거부할 수 있고, 거부해도 사이트의 내용을 보는 데에는 지장이 없습니다.
          </p>

          <h2 className={H2}>제10조 (개인정보 보호책임자)</h2>
          <div className="bg-muted/50 p-4 rounded-lg">
            <p>
              <strong>개인정보 보호책임자</strong>: 서민원 (대표)
            </p>
            <p>
              <strong>메일</strong>: {CONTACT_EMAIL}
            </p>
            <p>
              <strong>전화</strong>: {CONTACT_PHONE}
            </p>
          </div>
          <p className="leading-relaxed">
            개인정보 침해에 대한 상담이 필요하면 개인정보침해신고센터(privacy.kisa.or.kr, 국번 없이 118),
            개인정보분쟁조정위원회(www.kopico.go.kr, 1833-6972)에 문의할 수 있습니다.
          </p>

          <h2 className={H2}>제11조 (방침의 변경)</h2>
          <p className="leading-relaxed">
            이 방침은 {EFFECTIVE_DATE}부터 적용합니다. 내용을 바꿀 때에는 시행 7일 전부터 사이트의 블로그 또는 이 화면에서
            알립니다.
          </p>
          <ul>
            <li>종전 방침 시행일: {PREVIOUS_EFFECTIVE_DATE}</li>
          </ul>

          <hr className="my-8" />

          <div className="mt-8 text-sm text-muted-foreground">
            <p>
              <strong>사업자 정보</strong>
            </p>
            <p>상호: 생각과 행동 (IDEA on Action)</p>
            <p>대표자: 서민원</p>
            <p>사업자등록번호: 537-05-01511</p>
            <p>주소: 경기도 시흥시 대은로104번길 11 (은행동, 우남아파트) 103동 601호</p>
            <p>이메일: {CONTACT_EMAIL}</p>
            <p>전화: {CONTACT_PHONE}</p>
          </div>
        </div>
      </PageLayout>
    </>
  )
}
