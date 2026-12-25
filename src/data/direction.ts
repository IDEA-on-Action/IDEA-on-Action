/**
 * 비전과 진행 방향 페이지 공개 문구
 *
 * 제품별 「지금」과 「다음」은 각 제품 소개 페이지에 공개한 내용과 어긋나지 않게 적는다.
 * 확정하지 않은 일정, 수치, 고객 이름은 싣지 않는다. 내용을 고치면 updatedAt 도 고친다.
 */

import { ARDP_PATH } from "@/data/products/ardp";
import { FDE_PLATFORM_PATH } from "@/data/products/fde-platform";
import { AI_OPERATING_PARTNER_PATH } from "@/data/services/ai-operating-partner";
import type { PostProduct } from "@/lib/site-content";

export const DIRECTION_PATH = "/direction";
export const LINKS_PATH = "/links";

export interface DirectionProduct {
  id: PostProduct;
  name: string;
  path: string;
  stage: string;
  now: string;
  next: string[];
}

export const directionCopy = {
  seoTitle: "비전과 진행 방향",
  seoDescription: "생각과행동이 무엇을 만들려고 하는지, 제품마다 지금 어디까지 왔고 다음에 무엇을 하는지 정리한 페이지입니다.",
  title: "비전과 진행 방향",
  vision: "사람과 AI 에이전트가 같은 업무 정의를 보고 함께 일하는 회사를 늘리는 것이 생각과행동의 목표입니다.",
  updatedAt: "2026-12-25",
  principlesTitle: "일하는 원칙",
  principles: [
    { title: "근거를 함께 보여 줍니다", body: "AI가 낸 답은 어느 데이터에서 나왔는지 확인할 수 있어야 업무에 쓰입니다." },
    { title: "중요한 변경은 사람이 결정합니다", body: "에이전트에게 맡길 일과 사람이 승인할 일을 먼저 나눕니다." },
    { title: "한 가지 업무에서 먼저 확인합니다", body: "효과를 확인한 뒤에 적용 범위를 넓힙니다." },
  ],
  productsTitle: "제품과 서비스의 현재와 다음",
  nowLabel: "지금",
  nextLabel: "다음",
  newsTitle: "최근 소식",
} as const;

export const directionProducts: DirectionProduct[] = [
  {
    id: "fde-platform",
    name: "FDE Platform",
    path: FDE_PLATFORM_PATH,
    stage: "출시 판 준비 중",
    now: "과제 발굴, 데이터 연결, 온톨로지 모델링, 에이전트 운영, 현업 화면의 다섯 영역으로 출시 판을 준비하고 있습니다. 일부 기능은 구현 중입니다.",
    next: ["구현 중인 기능을 마무리하고 출시 판을 냅니다.", "고객의 클라우드나 자체 서버 안에 설치하는 방식으로 제공합니다."],
  },
  {
    id: "ardp",
    name: "AI Ready Data Platform (ARDP)",
    path: ARDP_PATH,
    stage: "Closed Beta",
    now: "협의한 조직에 Beta 환경 계정을 제공하고 사용 의견을 받습니다.",
    next: [
      "사내 서버에 설치하는 방식을 먼저 지원합니다. 서비스형(SaaS) 제공은 그다음 단계입니다.",
      "데이터 계보, 영향도 분석, 모델 운영 기능을 더할 예정입니다.",
      "정식 출시 일정은 Beta 결과를 반영해 안내합니다.",
    ],
  },
  {
    id: "ai-operating-partner",
    name: "AI 운영 파트너",
    path: AI_OPERATING_PARTNER_PATH,
    stage: "문의 접수 중",
    now: "반복 업무를 진단하고 한 가지 업무에 적용해 본 뒤 월 단위로 운영하는 서비스입니다.",
    next: ["생각과행동의 업무에도 에이전트를 붙여 운영하고 배운 점을 블로그에 기록합니다."],
  },
];
