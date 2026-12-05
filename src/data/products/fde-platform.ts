/**
 * FDE Platform 소개 페이지 공개 문구
 *
 * 문구 원본은 「FDE Platform 제품 소개 페이지 글」(KFDE-MKT-005 v0.1, 2026-12-05) 입니다.
 * 문장은 원본을 그대로 옮기며, 새 문장이나 수치를 지어 넣지 않습니다.
 * 원본과 다른 곳은 두 가지입니다. 문의처 자리 표시는 홈페이지 문의 양식 연결로 바꾸었고,
 * 특허 안내 한 줄은 2026-12-01 결정에 따라 그대로 두었습니다.
 * CI 의 `scripts/guards/check-public-copy.mjs` 가 이 파일을 금칙어와 긴 줄표 검사 대상으로 읽습니다.
 */

export const FDE_PLATFORM_PRODUCT_ID = 'fde-platform';
export const FDE_PLATFORM_PATH = '/services/fde-platform';
export const FDE_PLATFORM_INQUIRY_PATH = '/connect/inquiry?product=fde-platform';
export const FDE_PLATFORM_BROCHURE_PATH = '/files/fde-platform-brochure-v0.1.pdf';
// 배포 전에 조회된 빈 응답이 CDN 캐시에 남아 있어 질의(?v=2)를 붙여 새 주소로 쓴다.
export const FDE_PLATFORM_OG_IMAGE = '/images/fde-platform/og-product.png?v=2';

const IMAGE_BASE = '/images/fde-platform';

export const fdePlatformCopy = {
  provider: '생각과행동',
  eyebrow: '생각과행동 · 온톨로지 기반 AI 에이전트 플랫폼',
  name: 'FDE Platform',
  seoTitle: 'FDE Platform | 온톨로지 기반 AI 에이전트 플랫폼',
  tagline:
    'FDE Platform 는 조직의 업무 데이터를 온톨로지로 정의하고, 사람과 AI 에이전트가 같은 정의를 보고 일하도록 하는 설치형 플랫폼입니다.',
  stage: '출시 판 준비 중',
  inquiryButton: '도입 문의하기',
  brochureButton: '소개서 내려받기',
  sampleDataNote: '화면은 모두 철도 정비 예시 도메인의 가상 데이터로 찍었습니다.',

  hero: {
    title: '업무 데이터를 온톨로지로 정의하면, AI 에이전트가 근거를 가지고 일합니다',
    body: 'FDE Platform 는 조직의 업무 데이터를 객체, 관계, 액션으로 정의하고, 사람과 AI 에이전트가 같은 API 로 데이터를 조회하고 업무 액션을 실행하도록 하는 플랫폼입니다. 고객의 클라우드나 자체 서버 안에 설치합니다.',
    image: { src: `${IMAGE_BASE}/shot-view-board.jpg`, alt: '현황판 화면 (철도 정비 예시 도메인의 가상 데이터)' },
  },

  problems: {
    title: 'AI 를 업무에 쓰려고 할 때 자주 막히는 지점',
    items: [
      {
        title: '데이터가 여러 시스템에 흩어져 있습니다.',
        body: '업무 시스템, 센서 측정값, 문서가 서로 다른 이름과 형식으로 저장되어 있어서, AI 가 무엇이 무엇과 연결되는지 알지 못합니다.',
      },
      {
        title: 'AI 의 답을 확인하기 어렵습니다.',
        body: '답이 어떤 데이터에서 나왔는지 보이지 않으면 현업 담당자는 그 답을 업무에 쓸 수 없습니다.',
      },
      {
        title: 'AI 에게 실행을 맡기기 불안합니다.',
        body: '조회는 맡길 수 있어도, 데이터를 바꾸는 일은 누가 승인했는지와 무엇이 바뀌었는지가 기록되어야 합니다.',
      },
      {
        title: '데이터를 밖으로 내보낼 수 없습니다.',
        body: '업무 데이터와 결정 기록은 조직 안에 남아야 합니다.',
      },
    ],
  },

  ontology: {
    title: '현업이 쓰는 말로 업무를 정의합니다',
    paragraphs: [
      '온톨로지는 업무 대상(객체)과 그 사이의 연결(관계), 할 수 있는 일(액션)을 현업이 쓰는 말 그대로 정의한 것입니다. 표와 칼럼 이름이 아니라 「열차」, 「경보」, 「정비 작업」 같은 업무 개념으로 데이터를 다룹니다.',
      'FDE Platform 는 여러 시스템의 데이터를 이 정의에 연결합니다. 사람이 보는 화면과 AI 에이전트가 같은 정의와 같은 API 를 사용하므로, 에이전트는 정의에 있는 사실을 조회해서 답합니다.',
    ],
    images: [
      { src: `${IMAGE_BASE}/diagram-data-to-ontology.png`, alt: '흩어진 데이터를 하나의 온톨로지로 연결하는 그림' },
      { src: `${IMAGE_BASE}/diagram-ontology-example.png`, alt: '철도 정비 예시의 객체, 관계, 액션' },
    ],
  },

  areas: {
    title: '과제 발굴부터 현업 결정까지 다섯 영역으로 이어집니다',
    image: { src: `${IMAGE_BASE}/diagram-five-areas.png`, alt: 'Discovery, Data, Build, Agent, View 다섯 영역의 흐름' },
    headers: ['영역', '하는 일', '주요 기능'],
    rows: [
      ['Discovery', '무엇을 먼저 풀지 정합니다', '업무 맥락 정리, Use Case 관리와 우선순위 평가, 핵심 질문 생성과 검토'],
      ['Data', '필요한 데이터를 연결합니다', '원천 연동, 파이프라인 실행 기록과 계보, 용어 사전, 변경 이력'],
      ['Build', '온톨로지 모델을 만듭니다', '객체 유형과 관계 정의, 로직과 액션 정의, AI 초안 검토, 프로젝트 단위 배포와 되돌리기'],
      ['Agent', '에이전트를 운영합니다', '에이전트 정의서와 버전, 액션별 실행 모드, 제안 이력'],
      ['View', '현업이 현황을 보고 결정합니다', '현황판, 확인 필요 작업 처리, 객체 상세 보기, 대화 내역'],
    ],
    shots: [
      { tag: 'Discovery', src: `${IMAGE_BASE}/shot-discovery-usecase.jpg`, alt: 'Use Case 목록' },
      { tag: 'Data', src: `${IMAGE_BASE}/shot-data-source.jpg`, alt: '원천 목록' },
      { tag: 'Build', src: `${IMAGE_BASE}/shot-build-project.jpg`, alt: '프로젝트 목록' },
      { tag: 'Agent', src: `${IMAGE_BASE}/shot-agent-list.jpg`, alt: '에이전트 목록' },
      { tag: 'View', src: `${IMAGE_BASE}/shot-view-board.jpg`, alt: '현황판' },
      { tag: 'View', src: `${IMAGE_BASE}/shot-view-review.jpg`, alt: '확인 필요 목록' },
    ],
  },

  approval: {
    title: '데이터를 바꾸는 일은 권한 있는 사람이 승인합니다',
    body: '에이전트는 데이터를 계속 확인하고, 조치가 필요하면 대상과 근거, 제안 값을 검토 대기함에 올립니다. 권한 있는 담당자가 승인, 수정 후 승인, 반려, 에스컬레이트 가운데 하나로 처리하고, 승인된 제안만 실행됩니다.',
    points: [
      '액션마다 실행 모드(바로 실행, 제안만, 사람만)를 정하고 서버가 그 모드를 강제합니다.',
      '에이전트가 자기 제안을 자기가 승인하는 경로는 서버가 막습니다.',
      '모든 쓰기는 감사 기록에 남고, 권한이 없는 요청은 거부되며 그 거부도 기록됩니다.',
      '에이전트가 답에 쓰는 값은 온톨로지 API 의 조회와 계산 결과로 한정하고, 언어 모델은 질문 해석과 설명을 맡습니다.',
    ],
    image: { src: `${IMAGE_BASE}/diagram-proposal-flow.png`, alt: '에이전트가 제안하고 사람이 승인하는 흐름' },
  },

  install: {
    title: '데이터와 기록은 고객 환경 안에 남습니다',
    body: 'FDE Platform 는 고객의 클라우드나 자체 서버 안에 설치하는 소프트웨어입니다. 사용자는 웹 브라우저로 접속하고, 별도 프로그램을 설치하지 않습니다.',
    points: [
      '온톨로지 정의, 데이터, 결정 이력, 로그인 기록이 설치한 환경의 표준 관계형 데이터베이스에 저장됩니다.',
      '사용자와 외부 AI 도구가 들어오는 진입점은 하나이고, 언어 모델 호출은 정해 둔 통로만 거칩니다.',
      '언어 모델은 외부 모델과 설치 환경 안의 모델 가운데 고를 수 있게 설계했습니다.',
      '고객의 기존 포털과 AI 도구는 API 와 MCP 로 같은 온톨로지를 호출합니다.',
    ],
    note: '설치 형태와 서버 사양은 고객 환경을 확인한 뒤 정합니다.',
    image: { src: `${IMAGE_BASE}/diagram-install.png`, alt: '고객 환경 안에 설치하는 구성' },
  },

  users: {
    title: '누가 사용합니까',
    headers: ['사용자', '하는 일', '주로 쓰는 영역'],
    rows: [
      ['업무 분석 담당자', '업무 맥락을 정리하고 Use Case 와 핵심 질문을 만듭니다', 'Discovery'],
      ['데이터 담당자', '원천을 연동하고 파이프라인과 용어 사전을 관리합니다', 'Data'],
      ['모델링 담당자', '객체, 관계, 로직, 액션을 정의하고 배포합니다', 'Build'],
      ['현업 검토자', '현황을 보고 에이전트가 올린 제안을 승인하거나 반려합니다', 'View'],
      ['시스템 관리자', '설치, 사용자와 권한, 백업과 복구, 로그를 관리합니다', '공통'],
    ],
  },

  faq: {
    title: '자주 묻는 질문',
    items: [
      {
        question: '온톨로지를 만들려면 기존 시스템을 바꿔야 합니까?',
        answer:
          '기존 시스템은 그대로 두고 필요한 데이터를 연결합니다. 모든 데이터를 한꺼번에 수집하지 않고, 먼저 풀려는 핵심 질문에 답하는 데 필요한 데이터부터 연결합니다.',
      },
      {
        question: 'AI 가 사실과 다른 답을 하면 어떻게 됩니까?',
        answer:
          '에이전트가 답에 쓰는 값은 온톨로지 API 가 조회하고 계산한 결과로 한정됩니다. 답변 문장은 실행마다 달라질 수 있으므로, 답에는 근거가 되는 객체를 함께 제시합니다. 데이터를 바꾸는 일은 제안으로만 만들어지고 사람이 승인해야 반영됩니다.',
      },
      {
        question: '어떤 AI 모델을 사용합니까?',
        answer:
          '특정 모델에 묶이지 않도록 설계했습니다. 외부 모델을 쓰는 경우에는 인터넷 연결과 모델 제공사 계정이 필요하고, 설치 환경 안의 모델을 쓰도록 구성할 수도 있습니다.',
      },
      {
        question: '어떤 업종에 쓸 수 있습니까?',
        answer:
          '설비와 운영 데이터가 여러 시스템에 나뉘어 있고, 현업의 판단과 승인이 중요한 업무에 맞습니다. 이 페이지의 화면은 철도 정비 예시 도메인으로 보여 드리며, 예시 데이터는 고객 정보가 없는 가상 데이터입니다.',
      },
      {
        question: '지금 바로 도입할 수 있습니까?',
        answer:
          '현재 출시 판을 준비하고 있습니다. 이 페이지는 출시 판 기준의 기능을 적었고, 일부 기능은 구현 중입니다. 도입 일정과 시연은 문의로 안내드립니다.',
      },
    ],
  },

  inquiry: {
    title: '도입과 시연을 문의해 주십시오',
    body: '업무 환경과 풀고 싶은 과제를 알려 주시면 시연과 도입 절차를 안내드립니다.',
  },

  footer: ['FDE Platform 제품 소개 v0.1', '2026-12-05', '제공사 생각과행동', '핵심 기술의 특허 출원을 준비하고 있습니다'],
} as const;

/** 리터럴 타입을 넓힌 문구 구조. 다른 언어 문구가 같은 구조를 따르게 한다. */
type Widen<T> = T extends string
  ? string
  : T extends boolean
    ? boolean
    : T extends readonly (infer U)[]
      ? readonly Widen<U>[]
      : { readonly [K in keyof T]: Widen<T[K]> };

export type FdePlatformCopy = Widen<typeof fdePlatformCopy>;
