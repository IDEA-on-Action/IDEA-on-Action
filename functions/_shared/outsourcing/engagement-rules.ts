// 수주 건 대장의 형식과 저장 규칙 (IOA-DES-006 3절, 4절, 5절).
// 화면과 Pages Functions 가 같은 함수를 쓴다. 화면은 미리 안내하려고 쓰고, 저장 여부는 Functions 가 판정한다.
// 고객사 실명, 담당자 연락처, 계약 금액, 제안서 본문은 이 대장에 두지 않는다.

export const ENGAGEMENT_SOURCES = ["wishket", "kmong", "direct", "other"] as const;
export type EngagementSource = (typeof ENGAGEMENT_SOURCES)[number];

export const DELIVERY_STATUSES = ["in_progress", "delivered", "accepted"] as const;
export type DeliveryStatus = (typeof DELIVERY_STATUSES)[number];

export const CONSENT_STATUSES = ["none", "requested", "written"] as const;
export type ConsentStatus = (typeof CONSENT_STATUSES)[number];

export const OPS_OFFER_STATUSES = ["none", "offered", "accepted", "declined"] as const;
export type OpsOfferStatus = (typeof OPS_OFFER_STATUSES)[number];

export const OPS_OFFER_ROUTES = ["in_platform", "platform_consent", "direct"] as const;
export type OpsOfferRoute = (typeof OPS_OFFER_ROUTES)[number];

/** 사람이 적는 칸. 번호와 시각은 서버가 정한다 */
export interface EngagementInput {
  source: EngagementSource;
  scout_gid: string | null;
  title_internal: string;
  posted_on: string | null;
  contract_from: string | null;
  contract_to: string | null;
  delivery_status: DeliveryStatus;
  consent_status: ConsentStatus;
  consent_on: string | null;
  consent_doc_no: string | null;
  ops_offer_status: OpsOfferStatus;
  ops_offer_on: string | null;
  ops_offer_route: OpsOfferRoute | null;
  case_slug: string | null;
  note: string | null;
}

export interface Engagement extends EngagementInput {
  id: string;
  created_at: string;
  updated_at: string;
}

export type EngagementRejectReason =
  | "bad_source"
  | "bad_gid"
  | "bad_title"
  | "bad_date"
  | "contract_range"
  | "bad_status"
  | "consent_incomplete"
  | "case_needs_consent"
  | "bad_case_slug"
  | "ops_date_required"
  | "ops_route_required"
  | "kmong_route"
  | "too_long";

export type EngagementCheck = { ok: true; value: EngagementInput } | { ok: false; reason: EngagementRejectReason; message: string };

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
/** scout 건 식별자 형식(중계 API 의 GID_RE 와 같다) */
const GID_RE = /^[A-Za-z0-9][A-Za-z0-9:_-]{0,79}$/;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const TITLE_MAX = 100;
export const DOC_NO_MAX = 40;
export const NOTE_MAX = 1000;

function isDate(v: string): boolean {
  if (!DATE_RE.test(v)) return false;
  const [y, m, d] = v.split("-").map(Number) as [number, number, number];
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
}

/**
 * 직거래 제한 종료일. 위시켓은 공고 등록일에 1년을 더한 날이다(이용약관 제10조 (4), 2024-03-25 시행).
 * 크몽은 약관에 기간이 적혀 있지 않아 계산하지 않는다. 등록일을 모르면 null 이다.
 */
export function restrictionEnd(source: string, postedOn: string | null | undefined): string | null {
  if (source !== "wishket" || !postedOn || !isDate(postedOn)) return null;
  const [y, m, d] = postedOn.split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(y + 1, m - 1, d)).toISOString().slice(0, 10);
}

/**
 * 그 날짜의 운영 제안이 플랫폼 직거래 제한을 받는지 본다.
 * 위시켓 건은 종료일 전이거나 공고 등록일을 모르면 제한을 받는다. 크몽 건은 항상 제한을 받는다.
 */
export function isRestricted(source: string, postedOn: string | null | undefined, on: string | null | undefined): boolean {
  if (source === "kmong") return true;
  if (source !== "wishket") return false;
  const end = restrictionEnd(source, postedOn);
  if (!end || !on) return true;
  return on < end;
}

/** 그 건에서 고를 수 있는 운영 제안 경로 */
export function allowedRoutes(source: string, postedOn: string | null | undefined, on: string | null | undefined): readonly OpsOfferRoute[] {
  if (source === "kmong") return ["in_platform"];
  if (source === "wishket") return isRestricted(source, postedOn, on) ? ["in_platform", "platform_consent"] : OPS_OFFER_ROUTES;
  return ["direct"];
}

const str = (v: unknown): string | null => {
  if (v === null || v === undefined) return null;
  if (typeof v !== "string") return null;
  const t = v.trim();
  return t === "" ? null : t;
};

const reject = (reason: EngagementRejectReason, message: string): EngagementCheck => ({ ok: false, reason, message });

function oneOf<T extends string>(list: readonly T[], v: unknown): v is T {
  return typeof v === "string" && (list as readonly string[]).includes(v);
}

/** 입력을 다듬고 저장 규칙을 확인한다. 통과하면 저장할 값을 돌려준다 */
export function checkEngagement(raw: unknown): EngagementCheck {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return reject("bad_source", "입력 형식을 확인해 주세요.");
  const r = raw as Record<string, unknown>;

  if (!oneOf(ENGAGEMENT_SOURCES, r.source)) return reject("bad_source", "들어온 경로를 골라 주세요.");
  const source = r.source;

  const gid = str(r.scout_gid);
  if (gid !== null && !GID_RE.test(gid)) return reject("bad_gid", "지원 건 번호의 형식을 확인해 주세요.");

  const title = str(r.title_internal);
  if (!title || title.length > TITLE_MAX) return reject("bad_title", `사내용 건 이름을 1자 이상 ${TITLE_MAX}자 이하로 적어 주세요.`);

  const dates: Record<"posted_on" | "contract_from" | "contract_to" | "consent_on" | "ops_offer_on", string | null> = {
    posted_on: str(r.posted_on),
    contract_from: str(r.contract_from),
    contract_to: str(r.contract_to),
    consent_on: str(r.consent_on),
    ops_offer_on: str(r.ops_offer_on),
  };
  for (const v of Object.values(dates)) {
    if (v !== null && !isDate(v)) return reject("bad_date", "날짜는 YYYY-MM-DD 형식으로 적어 주세요.");
  }
  if (dates.contract_from && dates.contract_to && dates.contract_to < dates.contract_from) {
    return reject("contract_range", "계약 종료일이 시작일보다 앞에 있습니다.");
  }

  if (!oneOf(DELIVERY_STATUSES, r.delivery_status) || !oneOf(CONSENT_STATUSES, r.consent_status) || !oneOf(OPS_OFFER_STATUSES, r.ops_offer_status)) {
    return reject("bad_status", "상태 값을 확인해 주세요.");
  }

  const docNo = str(r.consent_doc_no);
  const note = str(r.note);
  if ((docNo && docNo.length > DOC_NO_MAX) || (note && note.length > NOTE_MAX)) {
    return reject("too_long", `동의서 문서번호는 ${DOC_NO_MAX}자, 메모는 ${NOTE_MAX}자까지 적을 수 있습니다.`);
  }

  // 사례 공개 동의: 서면으로 받은 건만 받은 날짜와 문서번호를 갖고, 그 건만 수행 사례 주소를 연결한다
  const consent = r.consent_status;
  if (consent === "written" && (!dates.consent_on || !docNo)) {
    return reject("consent_incomplete", "「서면으로 받음」은 받은 날짜와 동의서 문서번호가 있어야 저장됩니다.");
  }
  const slug = str(r.case_slug);
  if (slug !== null) {
    if (consent !== "written") return reject("case_needs_consent", "사례 공개 동의를 서면으로 받은 건만 수행 사례 주소를 연결할 수 있습니다.");
    if (slug.length > 120 || !SLUG_RE.test(slug)) return reject("bad_case_slug", "수행 사례 주소의 형식을 확인해 주세요.");
  }

  // 운영 제안: 플랫폼을 거쳐 들어온 건은 제한 기간 동안 플랫폼 안에서 진행하거나 사전 동의를 받아야 한다
  const ops = r.ops_offer_status;
  let route: OpsOfferRoute | null = null;
  let opsOn: string | null = null;
  if (ops !== "none") {
    opsOn = dates.ops_offer_on;
    if (!opsOn) return reject("ops_date_required", "운영 제안을 한 날짜를 적어 주세요.");
    const given = r.ops_offer_route;
    if (given !== null && given !== undefined && given !== "" && !oneOf(OPS_OFFER_ROUTES, given)) return reject("bad_status", "운영 제안 경로를 확인해 주세요.");
    route = oneOf(OPS_OFFER_ROUTES, given) ? given : null;
    if (source === "kmong") {
      if (route !== "in_platform") return reject("kmong_route", "크몽 건의 운영 제안은 「플랫폼 안에서 진행」만 고를 수 있습니다.");
    } else if (source === "wishket") {
      if (isRestricted(source, dates.posted_on, opsOn)) {
        if (route !== "in_platform" && route !== "platform_consent") {
          const end = restrictionEnd(source, dates.posted_on);
          return reject(
            "ops_route_required",
            end
              ? `직거래 제한 종료일(${end}) 전의 운영 제안은 「플랫폼 안에서 진행」 또는 「플랫폼 사전 동의 받음」을 골라야 저장됩니다.`
              : "공고 등록일을 모르는 위시켓 건의 운영 제안은 「플랫폼 안에서 진행」 또는 「플랫폼 사전 동의 받음」을 골라야 저장됩니다.",
          );
        }
      } else if (route === null) {
        return reject("ops_route_required", "운영 제안 경로를 골라 주세요.");
      }
    } else {
      route = "direct";
    }
  }

  return {
    ok: true,
    value: {
      source,
      scout_gid: gid,
      title_internal: title,
      posted_on: dates.posted_on,
      contract_from: dates.contract_from,
      contract_to: dates.contract_to,
      delivery_status: r.delivery_status,
      consent_status: consent,
      consent_on: consent === "none" ? null : dates.consent_on,
      consent_doc_no: consent === "written" ? docNo : null,
      ops_offer_status: ops,
      ops_offer_on: opsOn,
      ops_offer_route: route,
      case_slug: slug,
      note,
    },
  };
}
