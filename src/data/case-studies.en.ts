/**
 * 수행 사례 영어 번역
 *
 * 원문은 src/data/case-studies.ts 이고 이 파일은 그 문장을 그대로 옮긴 번역이다.
 * - 원문에 없는 수치, 성과, 단계 표현을 더하지 않는다.
 * - 원문의 forbidden(쓰면 안 되는 표현)에 해당하는 뜻을 영어로도 쓰지 않는다.
 * - 사례를 더하거나 고치면 같은 slug 의 번역을 함께 고친다.
 *   tests/unit/data/case-studies-en.test.ts 가 누락과 수치 불일치를 검사한다.
 */

import type { Locale } from "@/lib/locale";
import type { CaseStudy } from "./case-studies";

export interface CaseStudyTranslation {
  title: string;
  stageNote: string;
  role: string;
  period?: string;
  summary: string;
  challenge: string;
  highlights: string[];
}

export const caseStudiesEn: Record<string, CaseStudyTranslation> = {
  "new-business-discovery-platform": {
    title: "AI-Assisted New Business Discovery and Validation Platform",
    stageNote: "In use as an internal team tool",
    role: "Planning through implementation (full stack + PM)",
    period: "Jan 2026 – ongoing",
    summary:
      "An internal platform that brings the collection of new business ideas and their stage-by-stage review into a single flow.",
    challenge:
      "Review criteria and progress status for new business candidates differed from person to person, which made the review history hard to trace.",
    highlights: [
      "Designed a 9-stage review flow, from idea collection to decision, along with its status transitions.",
      "Added features where AI assists in preparing review materials and presentation decks are generated automatically.",
      "Runs on a serverless architecture that executes the scheduled collection jobs every day.",
    ],
  },
  "document-analysis-ai-assistant": {
    title: "Document Analysis Based AI Work Assistant Platform",
    stageNote: "Prototype / PoC stage",
    role: "Full stack + PM",
    period: "Feb 2026 – May 2026",
    summary:
      "A PoC of a work assistant platform that structures policy and business documents for search and automatically evaluates answer quality.",
    challenge:
      "People had to find and read scattered policies and documents one by one, and there was no basis for judging whether an AI answer could be trusted.",
    highlights: [
      "Structured 848 policies and 88 documents.",
      "Evaluated answers automatically and classified them as usable immediately (52%), usable after revision (32%), and needing human review (16%).",
      "Ran the PoC in sprints on a serverless environment.",
    ],
  },
  "multi-agent-bizdev-automation": {
    title: "Design of a Multi-Agent Business Development Automation Platform",
    stageNote: "Under construction (before launch)",
    role: "Full stack + multi-agent design + PM",
    period: "Second half of 2025 – ongoing",
    summary:
      "An automation platform designed so that several AI agents share the research and write-up work needed for a business review.",
    challenge: "Putting together a single business review took 2 to 4 weeks.",
    highlights: [
      "Reduced the time for a single business review from 2 to 4 weeks to 3 days.",
      "Manages a codebase of several hundred APIs and more than 2 thousand tests through test automation.",
      "Designed the role of each agent and the quality check procedure.",
    ],
  },
  "easy-word-learning-service": {
    title: "AI Vocabulary Learning Service for Multicultural Youth and Youth with Learning Disabilities",
    stageNote: "Web deployment + Android internal testing",
    role: "Full stack (planning, frontend, backend, mobile build)",
    period: "Jan 2026",
    summary:
      "A vocabulary learning service where students from multicultural families and youth with learning disabilities learn difficult words through easy definitions, pictures, and audio.",
    challenge:
      "Dictionary definitions of textbook words are difficult, so students who are not fluent in Korean or who read slowly struggle to understand the meaning on their own.",
    highlights: [
      "Generated easy definitions with AI for 5 difficulty levels and each school grade, and verified the quality of the results.",
      "Added a multilingual interface in Korean, Vietnamese, and Chinese, along with speech synthesis.",
      "Built the web service, a hybrid app, and an admin web for teachers and counselors together.",
      "Verified the features with more than 2 thousand tests.",
    ],
  },
  "child-development-expert-matching": {
    title: "Child Development Expert Matching Platform: App and Admin",
    stageNote: "Screen mockups for a proposal (10 screens)",
    role: "Planning and screen design",
    period: "Jun 2026",
    summary:
      "A mockup that plans the app and admin screens for connecting guardians with child development experts.",
    challenge:
      "Guardians have difficulty finding an expert who fits their child, and experts spend a lot of time on the first response to consultation requests.",
    highlights: [
      "Designed matching and filter flows that let both guardians and experts search by conditions.",
      "Planned a feature where AI handles the first response to an initial inquiry.",
      "Produced 10 app and admin screens as mockups.",
    ],
  },
  "drawing-pdf-price-prediction-poc": {
    title: "Drawing and Quotation PDF Extraction + AI Purchase Price Prediction PoC",
    stageNote: "PoC stage",
    role: "Planning through deployment",
    period: "First half of 2026",
    summary:
      "Validated, as a PoC, an approach that extracts items from drawing and quotation PDFs and predicts purchase unit prices.",
    challenge:
      "Drawings and quotations existed only as PDFs, so people had to copy the values by hand to compare unit prices.",
    highlights: [
      "Parsed drawing and quotation PDFs to extract items from unstructured documents.",
      "Validated, as a PoC, a flow that predicts purchase unit prices from the extracted values.",
    ],
  },
  "traditional-market-voucher-payment": {
    title: "Electronic Gift Certificate Payment Platform for Traditional Markets",
    stageNote: "Built, launched, and operated",
    role: "PM and solution architect",
    period: "May 2022 – Mar 2023",
    summary:
      "A large-scale payment platform that handles top-up, payment, and settlement of electronic gift certificates used in traditional markets.",
    challenge:
      "A platform that reliably handles card company integration and high-volume payments had to launch within a short schedule.",
    highlights: [
      "Launched the service 4 months after kickoff.",
      "Processed more than KRW 1 trillion in transactions per year.",
      "Designed amount consistency, partial cancellation, and cashback on MSA and Kubernetes.",
      "Launched the app and web services together and also took charge of operations.",
    ],
  },
  "insurance-commission-reconciliation": {
    title: "Commission Settlement Reconciliation System for an Insurance Agency",
    stageNote: "Proposal / prototype stage (ongoing)",
    role: "Planning, design, and development",
    period: "Jul 2026 – ongoing",
    summary:
      "A prototype that moves the commission settlement reconciliation an insurance agency did in Excel to the web.",
    challenge:
      "People reconciled commissions by matching Excel formats that differ for each insurer, which took a long time and made differences easy to miss.",
    highlights: [
      "Moved the Excel reconciliation work to web screens and settlement logic.",
      "Achieved a 99% match rate and a difference of KRW 0 in prototype validation.",
      "Designed for low operating cost with a serverless architecture.",
    ],
  },
  "local-delivery-order-platform": {
    title: "Local Delivery Ordering Platform",
    stageNote: "Screen mockups for a proposal",
    role: "Planning and screen design",
    period: "Jun 2026",
    summary:
      "A mockup that designs a local delivery ordering flow across a customer app, a store owner console, and admin screens.",
    challenge:
      "Customers, store owners, and admins handle the same order on different screens, so a flow that keeps the status consistent was needed.",
    highlights: [
      "Designed the order flow and status transitions for the three parties: customers, store owners, and admins.",
      "Made the screen flow reviewable through an HTML prototype.",
    ],
  },
  "medical-center-generative-ai": {
    title: "Generative AI Knowledge Consultation and Inpatient Record Automation for a Medical Center",
    stageNote: "Proposal stage",
    role: "Proposal PM",
    period: "Oct 2024 – Nov 2024",
    summary:
      "Proposed a project to apply generative AI to knowledge consultation and inpatient record writing at a large medical center.",
    challenge:
      "In medical settings, adoption can only be considered when the accuracy and the grounds of AI answers can be checked.",
    highlights: [
      "Defined quality indicators based on accuracy, response time, and presentation of supporting evidence.",
      "Proposed a retrieval-augmented generation (RAG) architecture.",
      "Analyzed medical domain requirements and led the entire proposal as PM.",
    ],
  },
  "public-finance-bigdata-visualization": {
    title: "Public Finance Big Data Visualization and AI Chatbot",
    stageNote: "Built",
    role: "Development PL",
    period: "Mar 2021 – Nov 2021",
    summary:
      "Built a platform that collects, stores, and analyzes public finance data, together with a finance visualization dashboard.",
    challenge:
      "A foundation was needed to analyze and visualize, in one place, finance data spread across several systems.",
    highlights: [
      "Built the collection, storage, and analysis platform and the finance visualization dashboard.",
      "Took charge of data warehouse modeling and the analysis and design deliverables for a public sector SI project.",
      "The AI chatbot was an item within the project scope; the parts handled directly were the data platform and visualization.",
    ],
  },
  "open-banking-security-review": {
    title: "Open Banking Account Linking Service and Financial Security Review Response",
    stageNote: "Build and security review response (participated up to the stage before approval)",
    role: "PM",
    period: "Dec 2021 – Apr 2022",
    summary:
      "Led, as PM, the building of an open banking account linking service and the response to the financial security review.",
    challenge:
      "The service had to meet the open banking integration specifications while responding to the check items required by the financial security review.",
    highlights: [
      "Managed the service build in line with the open banking integration specifications.",
      "Led the remediation of items raised in security checks and vulnerability assessments.",
    ],
  },
  "manufacturing-logistics-lakehouse": {
    title: "Manufacturing and Logistics Data Lakehouse with Search-Based Decision Support",
    stageNote: "Design stage (ongoing)",
    role: "Architecture lead",
    period: "Mar 2025 – ongoing",
    summary:
      "Designing a lakehouse that brings manufacturing and logistics data into one place, and a search-based decision support structure.",
    challenge:
      "Factory and logistics data were split across systems, which made it hard to find the information needed for decisions in one go.",
    highlights: [
      "Designed the lakehouse architecture, security standards, and governance.",
      "Designed a decision support structure that uses retrieval-augmented generation and graph search.",
    ],
  },
  "education-ai-adaptive-learning": {
    title: "Design of an AI Personalized Learning Platform for Education",
    stageNote: "Proposal stage",
    role: "Proposal PM (requirements analysis, feature design, operating model design)",
    period: "Dec 2023 – Nov 2024",
    summary:
      "Designed and proposed the requirements, features, and operating model of an education platform that provides personalized learning for each student with generative AI.",
    challenge:
      "A design was needed that adapts to each student's learning level while also meeting accessibility and operating requirements.",
    highlights: [
      "Analyzed education domain requirements and designed the personalized learning features.",
      "Designed the operating model and accessibility requirements.",
      "Led a large proposal as PM.",
    ],
  },
  "shopping-mall-ux-diagnosis": {
    title: "UX Diagnosis and Conversion Improvement Design for a Brand Online Store",
    stageNote: "Screen mockups for a proposal",
    role: "Planning and screen design",
    period: "Jun 2026",
    summary:
      "A mockup that diagnoses the purchase flow of a brand online store and designs improvements and measurement methods aimed at raising conversion.",
    challenge:
      "It was unclear at which step of the purchase process visitors dropped off, which made it hard to prioritize improvements.",
    highlights: [
      "Created a framework for diagnosing the purchase funnel step by step.",
      "Designed a KPI measurement method based on GA4.",
      "Presented the improvements as screen mockups.",
    ],
  },
  "indoor-outdoor-location-ios": {
    title: "Enhancement Design for an Indoor and Outdoor Location Detection iOS App",
    stageNote: "Screen mockups for a proposal",
    role: "Planning and screen design",
    period: "Jun 2026",
    summary:
      "A mockup that designs the state transition structure of an iOS app that detects workers' indoor and outdoor location and site entry for on-site safety.",
    challenge:
      "Detecting the location of workers who move between outdoors and indoors without gaps requires switching between several detection methods to suit the situation.",
    highlights: [
      "Designed a state transition structure that combines geofencing, beacons, and significant location change detection.",
      "Presented the screen flow as an HTML prototype.",
    ],
  },
  "pt-member-workout-management": {
    title: "Personal Training Member and Workout Management Platform",
    stageNote: "In beta operation",
    role: "PM and development",
    period: "First half of 2026 –",
    summary:
      "A web platform where trainers, members, and admins manage bookings, passes, and workout records together.",
    challenge:
      "Personal training bookings, passes, and workout records were managed through messengers and by hand, so schedules often overlapped and records went missing.",
    highlights: [
      "Built role-specific screens for trainers, members, and admins together.",
      "Implemented booking, schedule, and pass management features.",
      "About 20 screens and about 20 server functions in scale, provided as a responsive web app and PWA.",
    ],
  },
  "trade-statistics-data-platform-proposal": {
    title: "Proposal for Building a Trade Statistics Data Platform",
    stageNote: "Proposal stage",
    role: "Lead of the data part",
    summary:
      "Led the data part of the proposal for a trade statistics data platform project.",
    challenge:
      "In a large project with many requirements, the data area requirements had to be analyzed without omission and a response plan presented.",
    highlights: [
      "Responded to all 37 assigned requirements, out of 187 in total, without omission.",
      "Took part in writing a 96-page proposal.",
    ],
  },
  "ai-ready-lakehouse-product": {
    title: "Development of a Data Lakehouse Product Designed for AI Use",
    stageNote: "Prototype / PoC stage",
    role: "Planning through implementation",
    period: "2 weeks",
    summary:
      "Built, over 2 weeks, a prototype of a lakehouse product that aims for data AI can use right away.",
    challenge:
      "Attaching AI after building a data platform repeatedly meant reworking the data structure.",
    highlights: [
      "Implemented, as a prototype, a data structure that assumes AI use from the start.",
      "Developed at a scale of about 5 hundred commits over 2 weeks and verified with about 160 tests.",
    ],
  },
  "ontology-knowledge-management": {
    title: "Ontology-Based Internal Knowledge Management Platform",
    stageNote: "Implemented and passed integration tests (before launch)",
    role: "Planning, design, and implementation",
    summary:
      "A knowledge management tool that gathers internal documents into an ontology structure and controls viewing according to access level.",
    challenge:
      "Project documents were scattered across repositories, and it was hard to manage who could see which document.",
    highlights: [
      "Collected about 2 hundred documents and designed the ontology schema.",
      "Added access levels and audit logs, and automated Git-based synchronization.",
      "Passed all of about 20 integration tests.",
    ],
  },
  "industry-statistics-ontology-qa": {
    title: "Policy Question Answering System Based on an Industry Statistics Ontology",
    stageNote: "Requirements definition and design stage",
    role: "PM and consulting",
    summary:
      "Defined the requirements for and designed a system that connects industry statistics through an ontology to answer policy questions.",
    challenge:
      "Industry statistics were split across several sources, so the relationships between statistics had to be organized first before policy questions could be answered.",
    highlights: [
      "Defined 27 requirements.",
      "The design results led to winning a follow-up project.",
    ],
  },
  "retail-vip-platform-analysis": {
    title: "Analysis and Design for Rebuilding a Retail VIP Customer Management Platform",
    stageNote: "Proposal stage",
    role: "Proposal preparation (material analysis, requirements response, effort review)",
    period: "Jun 2026 – Jul 2026",
    summary:
      "Analyzed the requirements and organized the response plan for a retailer's project to rebuild its VIP customer management platform.",
    challenge:
      "As a rebuild project with about 100 requirements, the scope had to be organized and the effort estimated first.",
    highlights: [
      "Analyzed the requirements and wrote the response table.",
      "Reviewed the effort based on function points.",
      "Included in the proposal design a plan to extend ontology and AI on top of the existing customer management system.",
    ],
  },
  "dev-environment-onboarding-harness": {
    title: "Development Environment Standardization and Onboarding Harness",
    stageNote: "Guide writing and one season of a study group",
    role: "Facilitator (guide writing, environment preparation)",
    period: "Apr 2026 – May 2026",
    summary:
      "Standardized a development environment that uses AI coding tools, and created guides and templates that help new developers get started quickly.",
    challenge:
      "Operating systems and tool settings differed from person to person, so it took newly joined developers a long time to start developing.",
    highlights: [
      "Wrote 11 guides covering setup and collaboration rules.",
      "Designed the procedure with the goal of completing onboarding within 1 hour.",
      "Prepared a monorepo template that supports a mixed environment of Windows (WSL2) and macOS.",
    ],
  },
  "ontology-agent-platform-prototype": {
    title: "Ontology-Based AI Agent Platform Prototype",
    stageNote: "Prototype stage (ongoing)",
    role: "Development",
    period: "Oct 2026 – ongoing",
    summary:
      "A prototype of a platform where people and AI agents work on the same business data structure, and changes by agents are controlled so that they go through human approval.",
    challenge:
      "For AI agents to change real business data, the means to control permissions, approvals, and change history are needed first.",
    highlights: [
      "Implementing an ontology structure that represents work as objects, relationships, and actions.",
      "Building a flow where an agent proposes a change, a person approves it, and the history is tracked.",
    ],
  },
  "ai-ready-data-platform-architecture": {
    title: "Standard Data Platform Architecture for AI Use",
    stageNote: "Design and build stage (ongoing)",
    role: "Design and development (programmer and PM)",
    period: "Jul 2026 – ongoing",
    summary:
      "Organizing the standard architecture and design documents of a data platform that produces data AI and agents can use right away.",
    challenge:
      "With the approach of attaching AI after building a data platform, the structure had to be decided again for each project, which made reuse difficult.",
    highlights: [
      "Created a system for managing the decisions of the standard architecture in one place.",
      "Wrote design documents such as the agent framework and the code quality measurement criteria.",
    ],
  },
  "railway-data-platform-productization": {
    title: "Productization Plan for a Railway Data Platform Prototype",
    stageNote: "Productization planning stage",
    role: "Analysis and execution planning",
    period: "Sep 2026",
    summary:
      "Carried out the analysis and drew up the execution plan for turning a data platform prototype built for the railway sector into a product.",
    challenge:
      "Turning a demo prototype into a real product required deciding the order in which each component would be converted into a real system.",
    highlights: [
      "Analyzed the prototype materials and organized the work needed for productization into screens, systems, data, and standards.",
      "Wrote an execution plan that covers work assignments and the schedule.",
    ],
  },
  "manufacturer-ax-consulting": {
    title: "AX Consulting for a Manufacturer: AI Initiative Selection and Line Configuration Decision Support",
    stageNote: "Proposal / initiative definition stage (ongoing)",
    role: "Consulting (joint engagement)",
    period: "Aug 2026 – ongoing",
    summary:
      "Selecting the initiatives a manufacturer should solve with AI, and defining an initiative that supports line configuration decisions with production data.",
    challenge:
      "There were many candidate tasks for applying AI, so the initiatives to do first had to be chosen based on impact and feasibility.",
    highlights: [
      "Set the criteria for selecting candidate AI initiatives and organized the initiatives.",
      "Defined a line configuration decision support initiative based on production data.",
    ],
  },
  "marine-drone-catch-prediction-ontology": {
    title: "Catch Prediction Ontology Prototype Based on Marine Drone Detection Results",
    stageNote: "Prototype stage (synthetic data)",
    role: "Planning and implementation",
    period: "Sep 2026",
    summary:
      "A prototype that implements, with synthetic data, a flow that connects marine drone detection results through an ontology to predict catch.",
    challenge:
      "Detection results, sea area, and fish species information were kept separately, so their relationships had to be structured first to use them for prediction.",
    highlights: [
      "Designed the relationships among detection results, sea areas, and fish species as an ontology.",
      "Implemented, with synthetic data, a prototype for exploring the relationships on a graph screen.",
    ],
  },
  "industry-association-decision-ai-poc": {
    title: "Ontology-Based Decision AI PoC for the Statistics System of an Industry Promotion Agency",
    stageNote: "PoC stage",
    role: "Programmer and PM",
    period: "May 2026 –",
    summary:
      "A PoC that layers an ontology and a knowledge graph on top of an industry statistics system to support policy questions that can only be answered by combining several statistics.",
    challenge:
      "Users could only see fragmentary statistics, so questions that required connecting several statistics had to be asked directly to the person in charge.",
    highlights: [
      "Analyzed the data structure of the existing statistics system and mapped it to ontology entities.",
      "Designed decision scenarios and planned the development of the PoC website.",
    ],
  },
};

/** 지정한 언어의 사례를 돌려준다. 번역이 없으면 원문 그대로다. */
export function localizeCaseStudy(item: CaseStudy, locale: Locale): CaseStudy {
  if (locale !== "en") return item;
  const translated = caseStudiesEn[item.slug];
  return translated ? { ...item, ...translated } : item;
}
