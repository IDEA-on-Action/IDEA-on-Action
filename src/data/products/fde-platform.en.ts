/**
 * FDE Platform 소개 페이지 영어 문구
 *
 * 한국어 원문(`fde-platform.ts`)을 문장 단위로 옮긴 번역입니다.
 * 원문에 없는 문장이나 수치를 더하지 않습니다. 원문을 고치면 이 파일도 함께 고칩니다.
 * 구조는 `FdePlatformCopy` 타입이 원문과 같게 강제합니다.
 */

import { fdePlatformCopy, type FdePlatformCopy } from './fde-platform';

export const fdePlatformCopyEn: FdePlatformCopy = {
  provider: 'IDEA on Action',
  eyebrow: 'IDEA on Action · Product Brief',
  name: 'FDE Platform',
  tagline:
    'An ontology-based AI agent platform: you define business concepts as an ontology, AI agents propose actions on top of that definition, and people approve them.',
  stage: 'Current stage: In development (Incubation)',
  chips: ['Installed in the customer cloud', 'Installed on your own servers', 'API and MCP integration'],
  inquiryButton: 'Contact us',

  flow: {
    title: 'At a glance',
    summary:
      'A flow in which source data is connected and defined as an ontology model, agents propose actions, people approve them, and every step is kept in an audit record',
    steps: [
      { tag: 'Data', title: 'Connect source data', lines: ['Leave existing systems as they are', 'and connect the data you need first'] },
      { tag: 'Build', title: 'Ontology model', lines: ['Define objects, links, and actions', 'in the language of the business'], emphasis: true },
      { tag: 'Agent', title: 'Agents propose', lines: ['They call the same API only', 'and propose actions with evidence'] },
      { tag: 'View', title: 'People approve', lines: ['Each proposal is closed by one of', 'approve, reject, or escalate'] },
    ],
    audit: 'Control and audit: every write and access decision is recorded, and data stays inside the environment where it is installed',
    modesNote: 'The execution scope is set in advance for each action and enforced by the server.',
    modes: ['Run directly', 'Propose only', 'People only'],
  },

  changes: {
    title: 'What changes',
    headers: ['Concern', 'Today', 'With FDE Platform'],
    rows: [
      [
        'Evidence behind AI answers',
        'It is hard to check which data an answer came from',
        'The values an agent uses in an answer are limited to query and calculation results from the ontology API, shown together with when the data was loaded',
      ],
      [
        'Control over agent execution',
        'Letting an agent change systems directly feels unsafe',
        'An execution mode is set for each action and enforced by the server',
      ],
      [
        'Accountability for decisions',
        'It is hard to trace who changed what',
        'Every write is kept in the audit record, and the path where someone approves their own proposal is blocked',
      ],
      [
        'Where data lives',
        'There is concern about data leaving the organization',
        'It is designed so that sign-in, data, and agent execution records all stay inside the environment where it is installed',
      ],
      [
        'Language model lock-in',
        'Being tied to one model is a burden',
        'You can choose between external models and models inside the installed environment',
      ],
      [
        'Scope of preparation',
        'It seems you can only start after collecting all the data',
        'You connect the data needed to answer the key questions first, and collecting everything is not a precondition',
      ],
    ],
  },

  areas: {
    title: 'Five screen areas and the foundation',
    items: [
      {
        tag: 'View',
        title: 'Work status and review',
        description: 'Business users see the current status and check agent proposals.',
        points: ['Status board and items needing attention', 'Approve, reject, and escalate', 'Attributes, links, and history of a single object'],
      },
      {
        tag: 'Discovery',
        title: 'Finding use cases',
        description: 'Decide which problem to solve first, with evidence.',
        points: ['Manage use cases and key questions', 'Ranking against five criteria', 'Approval conditions for each stage'],
      },
      {
        tag: 'Data',
        title: 'Data connection',
        description: 'Load source data and manage its origin and freshness together.',
        points: ['Load run records and row counts', 'Protection of values corrected by people', 'Glossary and change history lookup'],
      },
      {
        tag: 'Build',
        title: 'Ontology model',
        description: 'Define business concepts as objects, links, and actions.',
        points: ['New types applied without code changes', 'AI drafts, people confirm', 'Applied after reviewer approval, deployed per project'],
      },
      {
        tag: 'Agent',
        title: 'Agent operations',
        description: 'Agents examine the data and propose actions.',
        points: ['Calls only the same API as the screens', 'Review inbox', 'Work that rules can handle runs without a language model'],
      },
      {
        tag: 'Foundation',
        title: 'Control, audit, installation',
        description: 'The server decides and records who did what.',
        points: ['Single sign-on (SSO) and signed agent tokens', 'Audit records and access records', 'Sending to external language models blocked by default'],
      },
    ],
  },

  users: {
    title: 'Who uses it',
    headers: ['User', 'Main area', 'What they do'],
    rows: [
      ['Business users and decision makers', 'View', 'See the current status and approve or reject agent proposals'],
      ['Use case planners and consultants', 'Discovery', 'Collect candidate use cases and set priorities'],
      ['Data and model owners', 'Data, Build', 'Connect sources and define the ontology model'],
      ['Agent operators', 'Agent', 'Manage agent configuration and execution scope'],
    ],
  },

  proof: {
    title: 'Validation results and integration',
    headers: ['Item', 'Details'],
    rows: [
      [
        'Controlled tests',
        'We completed four A/B tests against a retrieval-augmented generation (RAG) control group on synthetic and sample domains, and in the main comparison confirmed higher answer accuracy for ontology-based responses',
      ],
      ['Integration with existing systems', "The customer's existing portals and agents call the same ontology through the API and MCP"],
      ['Data ownership', "Ontology definitions, data, and decision history remain in a standard database in the customer's environment and belong to the customer"],
      ['Installation type and specifications', "Decided after reviewing the customer's environment"],
      ['Patent', 'We are preparing a patent application for the core technology'],
    ],
  },

  roadmap: {
    title: 'Roadmap',
    headers: ['Horizon', 'Stage', 'Details', 'Status'],
    rows: [
      ['Now', 'Proof', 'A/B tests against a RAG control group', 'Done'],
      [
        'Next',
        'Core layers',
        'Provide the transformation layer, confidence routing, semantic queries, and the object exploration screen with real data from a single domain',
        'Planned',
      ],
      ['Later', 'Operational trust', 'Real-time sync of changed data, governance and write-back, built-in evaluation loop', 'Under review'],
      ['Later', 'Expansion', 'Multi-domain and multi-tenant, segment policies, performance and scaling optimization', 'Under review'],
    ],
    disclaimer: 'This roadmap is not a commitment and should not be used as a basis for purchase decisions.',
  },

  inquiry: {
    title: 'Contact us',
    body: 'Pricing, license terms, and support terms are not included in this brief and are provided on request. Telling us the work you want to apply it to and your installation environment (customer cloud or your own servers) speeds up the review.',
  },

  footer: ['FDE Platform Product Brief v0.1', '2026-12-01', 'Provided by IDEA on Action'],
};

const COPY_BY_LOCALE: Record<string, FdePlatformCopy> = {
  ko: fdePlatformCopy,
  en: fdePlatformCopyEn,
};

/** 언어에 맞는 소개 문구. 번역이 없는 언어는 한국어 원문을 돌려준다. */
export function getFdePlatformCopy(locale: string): FdePlatformCopy {
  return COPY_BY_LOCALE[locale] ?? fdePlatformCopy;
}
