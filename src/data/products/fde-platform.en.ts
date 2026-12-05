/**
 * FDE Platform 소개 페이지 영어 문구
 *
 * 한국어 원문(`fde-platform.ts`)을 문장 단위로 옮긴 번역입니다.
 * 원문에 없는 문장이나 수치를 더하지 않습니다. 원문을 고치면 이 파일도 함께 고칩니다.
 * 구조는 `FdePlatformCopy` 타입이 원문과 같게 강제합니다.
 * 그림 파일은 한국어판과 같은 파일을 씁니다(도식 안 글자는 한국어).
 */

import { fdePlatformCopy, type FdePlatformCopy } from './fde-platform';

const ko = fdePlatformCopy;

export const fdePlatformCopyEn: FdePlatformCopy = {
  provider: 'IDEA on Action',
  eyebrow: 'IDEA on Action · Ontology-based AI agent platform',
  name: 'FDE Platform',
  seoTitle: 'FDE Platform | Ontology-based AI agent platform',
  tagline:
    'FDE Platform is an installable platform that defines an organization\'s business data as an ontology, so that people and AI agents work from the same definitions.',
  stage: 'Release version in preparation',
  inquiryButton: 'Ask about adoption',
  brochureButton: 'Download the brochure (Korean)',
  sampleDataNote: 'All screens were captured with synthetic data from a sample railway maintenance domain.',

  hero: {
    title: 'Define business data as an ontology, and AI agents work with evidence',
    body: 'FDE Platform defines an organization\'s business data as objects, relations, and actions, so that people and AI agents query data and run business actions through the same API. It is installed inside the customer\'s cloud or on their own servers.',
    image: { src: ko.hero.image.src, alt: 'Status board screen (synthetic data from a sample railway maintenance domain)' },
  },

  problems: {
    title: 'Where things often get stuck when bringing AI into daily work',
    items: [
      {
        title: 'Data is scattered across several systems.',
        body: 'Business systems, sensor readings, and documents are stored under different names and formats, so AI cannot tell what is connected to what.',
      },
      {
        title: 'It is hard to check the AI\'s answers.',
        body: 'If people cannot see which data an answer came from, the staff doing the work cannot use that answer.',
      },
      {
        title: 'Letting AI execute feels risky.',
        body: 'Queries can be delegated, but when data is changed there must be a record of who approved it and what changed.',
      },
      {
        title: 'Data cannot leave the organization.',
        body: 'Business data and decision records must stay inside the organization.',
      },
    ],
  },

  ontology: {
    title: 'Define the work in the words the field uses',
    paragraphs: [
      'An ontology defines the things the business deals with (objects), the connections between them (relations), and what can be done (actions), in the words the field actually uses. Data is handled as business concepts such as "train", "alert", and "maintenance task", not as table and column names.',
      'FDE Platform connects data from several systems to this definition. The screens people see and the AI agents use the same definitions and the same API, so agents answer by querying facts that exist in the definition.',
    ],
    images: [
      { src: ko.ontology.images[0].src, alt: 'Scattered data connected into one ontology' },
      { src: ko.ontology.images[1].src, alt: 'Objects, relations, and actions in the railway maintenance example' },
    ],
  },

  areas: {
    title: 'Five areas, from finding use cases to decisions in the field',
    image: { src: ko.areas.image.src, alt: 'Flow across the five areas: Discovery, Data, Build, Agent, View' },
    headers: ['Area', 'What it does', 'Main functions'],
    rows: [
      ['Discovery', 'Decide what to solve first', 'Organizing business context, use case management and prioritization, generating and reviewing key questions'],
      ['Data', 'Connect the data that is needed', 'Source integration, pipeline run records and lineage, glossary, change history'],
      ['Build', 'Build the ontology model', 'Defining object types and relations, defining logic and actions, reviewing AI drafts, project-level deployment and rollback'],
      ['Agent', 'Operate agents', 'Agent specifications and versions, execution mode per action, proposal history'],
      ['View', 'The field sees the status and decides', 'Status board, handling items that need review, object detail view, conversation history'],
    ],
    shots: [
      { tag: 'Discovery', src: ko.areas.shots[0].src, alt: 'Use case list' },
      { tag: 'Data', src: ko.areas.shots[1].src, alt: 'Source list' },
      { tag: 'Build', src: ko.areas.shots[2].src, alt: 'Project list' },
      { tag: 'Agent', src: ko.areas.shots[3].src, alt: 'Agent list' },
      { tag: 'View', src: ko.areas.shots[4].src, alt: 'Status board' },
      { tag: 'View', src: ko.areas.shots[5].src, alt: 'Items that need review' },
    ],
  },

  approval: {
    title: 'Changes to data are approved by a person with authority',
    body: 'Agents keep checking the data and, when action is needed, put the target, the evidence, and the proposed value into the review queue. A person with authority handles each one by approving, approving with edits, rejecting, or escalating, and only approved proposals are executed.',
    points: [
      'Each action has an execution mode (run directly, propose only, human only), and the server enforces that mode.',
      'The server blocks any path in which an agent approves its own proposal.',
      'Every write is kept in the audit record; requests without permission are refused, and the refusal is recorded too.',
      'The values an agent uses in an answer are limited to query and calculation results from the ontology API, while the language model handles interpreting the question and explaining.',
    ],
    image: { src: ko.approval.image.src, alt: 'Flow in which agents propose and people approve' },
  },

  install: {
    title: 'Data and records stay inside the customer environment',
    body: 'FDE Platform is software installed inside the customer\'s cloud or on their own servers. Users connect with a web browser and install no separate program.',
    points: [
      'Ontology definitions, data, decision history, and login records are stored in a standard relational database in the installed environment.',
      'There is a single entry point for users and external AI tools, and language model calls go only through the designated channel.',
      'It is designed so that the language model can be chosen from external models and models inside the installed environment.',
      'The customer\'s existing portals and AI tools call the same ontology through the API and MCP.',
    ],
    note: 'The installation form and server specifications are decided after reviewing the customer environment.',
    image: { src: ko.install.image.src, alt: 'Configuration installed inside the customer environment' },
  },

  users: {
    title: 'Who uses it',
    headers: ['User', 'What they do', 'Main area'],
    rows: [
      ['Business analyst', 'Organizes business context and creates use cases and key questions', 'Discovery'],
      ['Data owner', 'Integrates sources and manages pipelines and the glossary', 'Data'],
      ['Modeler', 'Defines and deploys objects, relations, logic, and actions', 'Build'],
      ['Field reviewer', 'Sees the status and approves or rejects proposals raised by agents', 'View'],
      ['System administrator', 'Manages installation, users and permissions, backup and recovery, and logs', 'Common'],
    ],
  },

  faq: {
    title: 'Frequently asked questions',
    items: [
      {
        question: 'Do we have to change existing systems to build an ontology?',
        answer:
          'Existing systems stay as they are and the data that is needed is connected. Not all data is collected at once; the data needed to answer the key questions you want to solve first is connected first.',
      },
      {
        question: 'What happens if the AI gives an answer that differs from the facts?',
        answer:
          'The values an agent uses in an answer are limited to results queried and calculated by the ontology API. The wording of an answer can differ from run to run, so the answer comes with the objects it is based on. Changes to data are created only as proposals and take effect only after a person approves them.',
      },
      {
        question: 'Which AI model does it use?',
        answer:
          'It is designed not to be tied to a specific model. Using an external model requires an internet connection and an account with the model provider, and it can also be configured to use a model inside the installed environment.',
      },
      {
        question: 'Which industries can use it?',
        answer:
          'It suits work in which equipment and operations data is split across several systems and the judgment and approval of the field matter. The screens on this page show a sample railway maintenance domain, and the sample data is synthetic data with no customer information.',
      },
      {
        question: 'Can we adopt it right now?',
        answer:
          'We are currently preparing the release version. This page describes the functions of the release version, and some functions are still being implemented. Adoption schedules and demos are arranged through an inquiry.',
      },
    ],
  },

  inquiry: {
    title: 'Ask us about adoption and a demo',
    body: 'Tell us about your work environment and the problem you want to solve, and we will guide you through a demo and the adoption steps.',
  },

  footer: [
    'FDE Platform Product Overview v0.1',
    '2026-12-05',
    'Provided by IDEA on Action',
    'A patent application for the core technology is being prepared',
  ],
};

const COPY_BY_LOCALE: Record<string, FdePlatformCopy> = {
  ko: fdePlatformCopy,
  en: fdePlatformCopyEn,
};

/** 언어에 맞는 소개 문구. 번역이 없는 언어는 한국어 원문을 돌려준다. */
export function getFdePlatformCopy(locale: string): FdePlatformCopy {
  return COPY_BY_LOCALE[locale] ?? fdePlatformCopy;
}
