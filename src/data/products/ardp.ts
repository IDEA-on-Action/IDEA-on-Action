/**
 * AI Ready Data Platform(ARDP) 소개 페이지 공개 문구
 *
 * 문구 원본은 「AI Ready Data Platform 홈페이지 상품 소개 자료」(ARDP-MKT-001 v0.2, 2026-12-05) 2~8절입니다.
 * 0·1·9·10절은 작업자용이라 싣지 않습니다. 문장은 원본을 그대로 옮기며, 새 문장이나 수치를 지어 넣지 않습니다.
 * 「Beta 포함」과 「제공 예정」 구분을 지우지 않습니다. 수치, 고객 이름, 인증, 수상 실적은 확인된 값이 생기기 전에는 싣지 않습니다.
 * 공급 주체는 「생각과 행동」만 적고 다른 회사 이름은 적지 않습니다. 이메일 주소는 이 페이지에 적지 않습니다.
 * CI 의 `scripts/guards/check-public-copy.mjs` 가 이 파일을 금칙어와 긴 줄표 검사 대상으로 읽습니다.
 */

export const ARDP_PATH = '/services/ardp';
export const ARDP_INQUIRY_PATH = '/connect/inquiry';
export const ARDP_FEATURES_ID = 'ardp-features';

export const ardpCopy = {
  name: 'AI Ready Data Platform',
  shortName: 'ARDP',
  provider: '제공: 생각과 행동',
  badge: 'Closed Beta',
  seoTitle: 'AI Ready Data Platform(ARDP) · AI 활용을 위한 통합 데이터 플랫폼',
  seoDescription:
    '생각과 행동이 제공하는 데이터 플랫폼입니다. 데이터 수집, 표준·품질 관리, 의미 정의, 근거를 제시하는 AI 질의응답을 한곳에서 처리합니다. Closed Beta 참여 문의를 받고 있습니다.',
  keywords: [
    '데이터 플랫폼',
    'AI 데이터 준비',
    '데이터 거버넌스',
    '데이터 표준',
    '데이터 품질',
    '시맨틱 레이어',
    '온톨로지',
    '레이크하우스',
    'GenETL',
    'AI Gateway',
  ],
  cardSummary: '데이터 수집, 표준·품질 관리, 의미 정의, AI 질의응답을 한곳에서 처리하는 데이터 플랫폼입니다.',
  inquiryButton: 'Beta 참여 문의',
  featuresButton: '기능 살펴보기',

  hero: {
    title: 'AI가 믿고 쓸 수 있는 데이터를 만듭니다',
    body: '생각과 행동이 제공하는 AI Ready Data Platform은 흩어진 데이터를 모으고, 표준과 품질을 맞추고, 업무 용어로 뜻을 붙여서 사람과 AI가 같은 기준으로 쓰게 하는 데이터 플랫폼입니다.',
  },

  problems: {
    title: 'AI를 도입해도 데이터가 준비되어 있지 않으면 답을 믿기 어렵습니다',
    items: [
      {
        title: '데이터가 흩어져 있습니다',
        body: '업무 시스템마다 데이터가 따로 쌓이고, 같은 항목도 이름과 형식이 달라서 모으는 일에 시간이 가장 많이 듭니다.',
      },
      {
        title: '기준이 문서에만 있습니다',
        body: '표준 용어와 품질 규칙이 문서로만 관리되면 실제 테이블과 어긋나도 알기 어렵고, 점검 자료를 매번 손으로 만들게 됩니다.',
      },
      {
        title: 'AI 답변의 근거를 확인할 수 없습니다',
        body: 'AI가 숫자를 답해도 어떤 데이터와 어떤 정의로 계산했는지 보이지 않으면 업무에 쓰기 어렵습니다.',
      },
    ],
  },

  values: {
    title: 'ARDP가 제공하는 네 가지',
    items: [
      {
        title: '한 화면에서 끝나는 데이터 업무',
        body: '데이터 탐색, 적재, 운영, 거버넌스, 의미 관리를 Data Studio 하나에서 처리합니다. 도구마다 따로 접속하지 않아도 됩니다.',
      },
      {
        title: '표준과 품질이 처음부터 적용됩니다',
        body: '표준 용어, 품질 규칙, 접근 정책을 플랫폼 안에서 관리합니다. 데이터가 만들어지는 시점부터 같은 기준이 적용되도록 설계했습니다.',
      },
      {
        title: '근거와 함께 답하는 AI',
        body: 'AI의 답변에는 근거 데이터, 신뢰도, 처리 경로가 함께 표시됩니다. 신뢰도가 낮으면 답변을 보류하고 사람의 검토로 넘깁니다.',
      },
      {
        title: '열린 기술과 유연한 배포',
        body: '널리 쓰이는 오픈소스 기술로 구성해서 특정 벤더에 묶이지 않습니다. 사내 서버 설치를 우선 지원하고, 조직별로 데이터를 분리해 함께 쓸 수 있습니다.',
      },
    ],
  },

  features: {
    title: '데이터가 AI에 닿기까지의 전 과정',
    note: '「Beta 상태」는 2026-12-05 기준 Data Studio 메뉴 구성에서 확인한 값입니다. 「Beta 포함」 화면 가운데 일부는 실제 데이터 대신 예시 데이터로 동작하며, 화면에 「예시 데이터」 표시가 붙습니다.',
    plannedLabel: '제공 예정',
    screensLabel: '주요 화면',
    modules: [
      {
        name: 'Data Studio',
        description:
          '플랫폼의 모든 기능으로 들어가는 통합 작업 화면입니다. 지금 처리해야 할 일을 홈에서 먼저 보여 줍니다.',
        screens: '홈, 프로덕트 탐색, 카탈로그, 자산 브라우저',
        status: 'Beta 포함',
        included: true,
        planned: null,
      },
      {
        name: '탐색과 분석 (Explore)',
        description: '데이터를 찾고 SQL로 조회하고, 자주 쓰는 질의를 저장해 다시 실행합니다.',
        screens: 'SQL 편집기, 저장 쿼리, SQL 웨어하우스 현황',
        status: 'Beta 포함',
        included: true,
        planned: null,
      },
      {
        name: '수집과 가공 (Ingest · GenETL)',
        description:
          '원천 데이터를 적재하고 단계별로 정제합니다. GenETL은 AI가 가공 파이프라인 초안을 만들고 사람이 검토해 확정하는 방식입니다.',
        screens: '원천 적재, 데이터 준비, 수집 작업, 품질 검증, 검토 큐',
        status: 'Beta 포함 (일부 예시 데이터)',
        included: true,
        planned: null,
      },
      {
        name: '운영 (Operate · DataOps)',
        description: '워크플로 실행, 모니터링, BI 대시보드, 인프라 상태를 한곳에서 확인합니다.',
        screens: '워크플로, 파이프라인 모니터링, 실행 이력, BI',
        status: 'Beta 포함',
        included: true,
        planned: null,
      },
      {
        name: '데이터 거버넌스 (Govern)',
        description: '표준 용어, 품질 규칙, 접근 정책을 관리하고 준수 여부를 점검합니다.',
        screens: '표준 관리, 품질 관리, 정책 관리',
        status: 'Beta 포함 (일부 예시 데이터)',
        included: true,
        planned: '데이터 계보, 자산 관리, 영향도 분석, 인증 대응 자료 생성',
      },
      {
        name: '시맨틱·온톨로지 (Knowledge)',
        description:
          '업무 지표와 용어의 정의를 등록하고, 원천 데이터와 연결해 사람과 AI가 같은 뜻으로 쓰게 합니다.',
        screens: '지표 레지스트리, 커버리지, 원천 매핑, 온톨로지 Playground',
        status: 'Beta 포함 (온톨로지는 조회 중심)',
        included: true,
        planned: '지표 편집, 검증 질의, 평가, 액션 정의와 실행',
      },
      {
        name: 'AI Gateway와 질의응답',
        description:
          '자연어로 질문하면 답변과 함께 근거, 신뢰도, 처리 경로, 답변 보류 여부를 보여 줍니다. 관리자는 호출 기록과 신뢰도 분포를 확인합니다.',
        screens: 'Genie(대화형 질의), AI Gateway 관리 화면',
        status: 'Beta 포함',
        included: true,
        planned: null,
      },
      {
        name: '모델 운영 (MLOps)',
        description: '모델 실험 관리, 모델 등록, 모델 서빙',
        screens: null,
        status: '제공 예정 (설치형 구성)',
        included: false,
        planned: null,
      },
    ],
    extras: [
      {
        title: 'AI 답변의 다섯 가지 항목',
        body: '답변, 근거, 신뢰도, 처리 경로, 보류 여부. ARDP는 AI 호출을 모두 AI Gateway를 거치게 하고, 응답마다 이 다섯 항목을 채우도록 설계했습니다.',
      },
      {
        title: '조직별 데이터 분리',
        body: '여러 조직이 한 플랫폼을 쓰더라도 각 조직은 자기 데이터와 자기 작업만 보도록 분리합니다.',
      },
      {
        title: '구성 기술',
        body: '테이블 형식은 Apache Iceberg, 조회 엔진은 Trino, 가공은 Apache Spark, 작업 스케줄링은 Apache Airflow와 DolphinScheduler, 변경 데이터 수집은 Kafka와 Debezium, 인증은 Keycloak, BI는 Apache Superset, 모니터링은 Grafana를 씁니다. 전체는 Kubernetes 위에서 동작합니다.',
      },
    ],
  },

  effects: {
    title: '도입 효과와 대상 고객',
    effectsTitle: '기대 효과',
    effectsNote: '아래는 제품 설계가 목표로 하는 효과입니다. 측정된 수치가 아닙니다.',
    items: [
      {
        title: '데이터 준비 시간을 줄입니다',
        body: '수집, 정제, 카탈로그 등록을 한 흐름으로 묶어서 도구 사이를 오가는 수작업을 줄입니다.',
      },
      {
        title: '표준 점검과 품질 증빙 작업을 줄입니다',
        body: '표준과 실제 스키마의 차이를 플랫폼이 찾아내고, 품질 점검 결과를 반복해서 만들 수 있게 합니다.',
      },
      {
        title: 'AI 답변을 검증할 수 있습니다',
        body: '답변마다 근거와 신뢰도가 남기 때문에 검수와 감사에서 답변의 출처를 추적할 수 있습니다.',
      },
      {
        title: '기술 종속 부담을 낮춥니다',
        body: '공개된 표준 형식과 오픈소스 엔진을 써서 데이터를 다른 도구에서도 그대로 읽을 수 있습니다.',
      },
    ],
    fitTitle: '이런 조직에 맞습니다',
    fitItems: [
      '데이터 표준화와 품질 관리 의무가 있고, 점검 자료를 정기적으로 제출해야 하는 기관',
      '외부 클라우드에 데이터를 둘 수 없어서 사내 서버나 폐쇄망 설치가 필요한 조직',
      '사내 데이터에 생성형 AI를 붙이려 하는데, 답변의 근거와 통제 방법을 먼저 갖추려는 조직',
      '데이터 플랫폼 구축 사업을 수행하면서 반복 작업을 제품으로 대체하려는 구축 사업팀',
    ],
    scenariosTitle: '활용 시나리오',
    scenarioHeaders: ['시나리오', '흐름'],
    scenarios: [
      [
        '업무 시스템 데이터를 분석용으로 통합',
        '원천 데이터베이스의 변경분을 수집합니다. 단계별로 정제한 뒤 카탈로그에 등록하고, BI 대시보드와 SQL로 조회합니다.',
      ],
      [
        '표준 용어 준수 점검',
        '기관의 표준 용어를 등록합니다. 실제 테이블과 어긋나는 항목을 찾아내고 품질 규칙으로 점검합니다.',
      ],
      [
        '자연어로 지표 조회',
        '업무 지표의 정의를 등록합니다. 담당자가 자연어로 질문하면 정의에 따라 계산한 답과 근거 데이터를 함께 받습니다.',
      ],
    ],
  },

  adoption: {
    title: '도입 방식',
    headers: ['항목', '내용'],
    rows: [
      ['현재 단계', 'Closed Beta입니다. 협의된 조직에 한해 Beta 환경 접속 계정을 제공합니다.'],
      [
        '배포 형태',
        '사내 서버에 설치하는 방식을 먼저 지원합니다. 서비스형(SaaS) 제공은 그다음 단계로 계획하고 있습니다.',
      ],
      ['참여 절차', '① 문의 접수 ② 사용 목적과 데이터 환경 협의 ③ Beta 계정 발급 ④ 사용 의견 수렴'],
      ['정식 출시', '일정은 Beta 결과를 반영해 따로 안내합니다.'],
    ],
  },

  faq: {
    title: '자주 묻는 질문',
    items: [
      {
        question: 'AI Ready Data Platform은 어떤 제품입니까?',
        answer:
          '생각과 행동이 제공하는 데이터 플랫폼입니다. 데이터의 수집, 가공, 표준·품질 관리, 의미 정의, AI 질의응답을 하나로 묶었고, Data Studio라는 통합 화면에서 전 과정을 다룹니다.',
      },
      {
        question: '지금 바로 쓸 수 있습니까?',
        answer: '지금은 Closed Beta 단계입니다. 문의를 주시면 사용 목적을 협의한 뒤 Beta 계정을 안내합니다.',
      },
      {
        question: 'Beta에서 쓸 수 있는 기능은 무엇입니까?',
        answer:
          'Data Studio의 탐색, 수집, 운영, 거버넌스, 지표 관리, AI 질의응답 화면을 쓸 수 있습니다. 일부 화면은 예시 데이터로 동작하고 화면에 그 사실이 표시됩니다. 데이터 계보, 영향도 분석, 모델 운영 기능은 제공 예정입니다.',
      },
      {
        question: '사내 서버에 설치할 수 있습니까?',
        answer:
          '네. 설치형을 먼저 지원하는 방향으로 준비하고 있습니다. Kubernetes 환경에 설치하며, 필요한 서버 사양은 문의 시 안내합니다.',
      },
      {
        question: 'AI 기능은 어떤 모델을 씁니까?',
        answer:
          'AI 기능은 AI Gateway를 통해 외부 대형 언어 모델에 연결합니다. 폐쇄망 환경을 위한 자체 모델 연결은 계획 단계입니다.',
      },
      {
        question: 'AI 답변은 얼마나 정확합니까?',
        answer:
          '정확도 수치를 내세우지 않습니다. 대신 답변마다 근거와 신뢰도를 표시하고, 신뢰도가 낮으면 답변을 보류해 사람이 검토하게 합니다.',
      },
      {
        question: '여러 부서나 기관이 함께 써도 데이터가 섞이지 않습니까?',
        answer:
          '조직 단위로 데이터와 작업 공간을 분리하도록 설계했습니다. 각 조직의 사용자는 자기 조직의 자산만 봅니다.',
      },
      {
        question: '기존에 쓰던 데이터베이스와 BI 도구를 계속 쓸 수 있습니까?',
        answer:
          '원천 데이터베이스에서 데이터를 수집하는 방식이라 기존 시스템을 바꾸지 않아도 됩니다. 저장 형식이 공개 표준이어서 표준 SQL 엔진을 지원하는 도구에서 읽을 수 있습니다. 구체적인 연동 대상은 문의 시 확인해 드립니다.',
      },
      {
        question: '가격은 어떻게 됩니까?',
        answer: 'Beta 기간에는 가격을 공개하지 않습니다. 정식 출시 때 안내합니다.',
      },
    ],
  },

  inquiry: {
    title: 'ARDP Beta에 참여해 보시겠습니까?',
    body: '사용 목적과 데이터 환경을 알려 주시면 Beta 참여 가능 여부와 절차를 안내해 드립니다.',
  },
} as const;
