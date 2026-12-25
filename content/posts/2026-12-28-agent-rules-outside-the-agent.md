---
title: 에이전트의 규칙을 에이전트 바깥에 두는 제품이 늘고 있습니다
slug: agent-rules-outside-the-agent
excerpt: 2026년 12월에 나온 데이터브릭스와 AWS의 발표를 원문으로 읽었습니다. 업무 용어의 뜻과 실행 규칙을 에이전트 바깥에서 관리한다는 점이 같았습니다.
category: 기술 동향
publishedAt: 2026-12-28T09:00:00+09:00
product: fde-platform
tags:
  - AI 에이전트
  - 온톨로지
  - 거버넌스
sources:
  - Databricks, Introducing Unity Ontology (2026-12-16) | https://www.databricks.com/blog/introducing-unity-ontology-open-governed-context-layer-enterprise-ai
  - Databricks, Introducing Ontology Manager (2026-12-16) | https://www.databricks.com/blog/introducing-ontology-manager-control-plane-your-enterprise-ontology
  - AWS, AWS Greenlight 미리보기 (2026-12-01) | https://aws.amazon.com/about-aws/whats-new/2026/12/aws-greenlight-preview/
  - OutSystems, 에이전트 준비도 조사 (2026-10-15) | https://www.outsystems.com/news/outsystems-research-agentic-ai-enterprise-readiness
---

2026년 12월에 데이터브릭스와 AWS가 AI 에이전트를 관리하는 제품을 각각 발표했습니다. 만드는 제품은 다르지만 접근은 비슷합니다. 에이전트가 지켜야 할 내용을 프롬프트에 적어 두는 데서 그치지 않고 에이전트 바깥의 시스템에서 관리합니다.

## 데이터브릭스는 업무 용어의 뜻을 관리합니다

데이터브릭스는 12월 16일에 Unity Ontology를 발표했습니다. 회사 안에서 쓰는 용어와 지표의 뜻을 한곳에 정의하고 에이전트가 그 정의를 조회하게 하는 기능입니다.

눈여겨본 점은 두 가지입니다. 첫째, 새로 적은 설명은 초안으로 저장되고 담당자가 검토한 뒤에 게시됩니다. 둘째, 에이전트의 요청도 그 에이전트를 부른 사용자의 접근 권한으로 판정합니다. 에이전트라고 해서 사용자보다 넓은 권한을 갖지 않습니다.

이 정의를 관리하는 화면인 Ontology Manager는 같은 날 정식으로 제공되기 시작했습니다. 시스템이 정의를 고치자고 권고하면 사람이 검토해서 받아들이거나 기각합니다.

## AWS는 실행 규칙을 관리합니다

AWS는 12월 1일에 AWS Greenlight 미리보기를 공개했습니다. 에이전트가 지켜야 할 규칙의 초안을 만들고 규칙 사이의 빈틈과 충돌을 찾아 주는 서비스입니다.

초안은 개발자가 검토합니다. 승인된 규칙은 에이전트 바깥에서 적용되고 에이전트가 동작을 실행하기 전마다 검사합니다. 같은 입력에는 같은 판정이 나오는 방식이라 언어 모델의 답변처럼 실행할 때마다 달라지지 않습니다. 아직 미리보기 단계이고 발표문의 제공 지역에 서울은 없습니다.

## 조사에서는 준비 정도가 엇갈렸습니다

OutSystems가 10월 15일에 공개한 조사도 함께 읽었습니다. CIO Dive가 2026년 6월에 임원 858명에게 온라인으로 물은 결과입니다.

- 에이전트를 관리하는 속도를 따라갈 수 있다고 답한 비율은 82%입니다.
- 에이전트와 시스템, 자동화 사이의 충돌을 해결할 준비가 잘 되어 있다고 답한 비율은 26%입니다.
- 자동화된 통제, 감사 기록, 공식적인 사람 검토 지점을 모두 갖춘 곳은 5%입니다.

응답자가 자기 조직을 평가한 값이고 조사를 낸 회사도 에이전트 개발 도구를 판매합니다. 비율 자체보다 자신감과 실제 장치 사이의 차이를 참고하는 편이 낫습니다.

## 에이전트를 도입하기 전에 확인할 질문

세 자료를 읽고 도입 전에 확인할 질문을 네 가지로 정리했습니다.

- 에이전트가 쓰는 업무 용어의 뜻은 누가 확정합니까?
- 에이전트의 권한은 요청한 사람의 권한을 넘지 않습니까?
- 실행을 막는 규칙은 프롬프트에 있습니까, 시스템에 있습니까?
- 승인과 거부의 기록을 나중에 찾아볼 수 있습니까?

FDE Platform도 업무 용어를 온톨로지로 정의하고 액션마다 실행 모드를 정해 서버에서 판정하는 방향으로 만들고 있습니다. 다른 제품을 고르시더라도 이 네 가지 질문은 그대로 쓰실 수 있습니다.
