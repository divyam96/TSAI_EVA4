import type { BuiltInExclusion, PrivacySettings } from "@queinb/contracts";

export type GuardBeeReason =
  | "paused"
  | "incognito"
  | "banking"
  | "personal_email"
  | "custom_domain"
  | "internal_url";

export interface GuardBeeCheckInput {
  url: string;
  incognito?: boolean;
  settings?: Partial<
    Pick<PrivacySettings, "captureEnabled" | "builtInExclusions" | "customExcludedDomains">
  >;
}

export interface GuardBeeDecision {
  allowed: boolean;
  reason?: GuardBeeReason;
  domain: string;
}

export const BUILT_IN_BANKING_DOMAINS: readonly string[] = [
  "chase.com",
  "hdfcbank.com",
  "icicibank.com",
  "sbi.co.in",
  "onlinesbi.sbi",
  "axisbank.com",
  "kotak.com",
  "paypal.com",
  "stripe.com",
  "bankofamerica.com",
  "wellsfargo.com",
  "citibank.com",
  "citi.com",
  "capitalone.com",
  "americanexpress.com",
  "hsbc.com",
  "barclays.co.uk",
  "revolut.com",
  "wise.com",
  "razorpay.com",
  "venmo.com",
  "fidelity.com",
  "schwab.com",
  "vanguard.com",
] as const;

export const BUILT_IN_PERSONAL_EMAIL_DOMAINS: readonly string[] = [
  "mail.google.com",
  "gmail.com",
  "outlook.live.com",
  "outlook.office.com",
  "mail.yahoo.com",
  "proton.me",
  "mail.proton.me",
  "protonmail.com",
  "mail.icloud.com",
  "fastmail.com",
  "hey.com",
  "mail.zoho.com",
  "tutanota.com",
  "tuta.com",
] as const;

const INTERNAL_SCHEME_PREFIXES = [
  "chrome://",
  "chrome-extension://",
  "about:",
  "edge://",
  "brave://",
  "devtools://",
  "view-source:",
  "moz-extension://",
  "file://",
  "data:",
  "javascript:",
];

const DEFAULT_BUILT_IN_EXCLUSIONS: readonly BuiltInExclusion[] = [
  "incognito",
  "banking",
  "personal_email",
];

/**
 * Normalizes a user-entered domain pattern (e.g. "*.company.com" or "https://www.company.com/foo")
 * into a clean lowercase hostname ("company.com").
 */
export function normalizeDomainPattern(rawPattern: string): string {
  const trimmed = rawPattern.trim().toLowerCase();
  if (!trimmed) return "";

  const withoutWildcard = trimmed.replace(/^\*\./, "");
  try {
    if (withoutWildcard.includes("://")) {
      return new URL(withoutWildcard).hostname.toLowerCase().replace(/^www\./, "");
    }
  } catch {
    // Fall through to string cleanup
  }

  return withoutWildcard
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .split("/")[0]
    .split(":")[0]
    .trim();
}

export function domainMatchesPattern(domain: string, rawPattern: string): boolean {
  const normalizedDomain = domain.trim().toLowerCase().replace(/^www\./, "");
  const pattern = normalizeDomainPattern(rawPattern);
  if (!normalizedDomain || !pattern) return false;

  if (rawPattern.trim().toLowerCase() === "*.bank" || pattern === "bank") {
    return normalizedDomain.endsWith(".bank");
  }

  return normalizedDomain === pattern || normalizedDomain.endsWith(`.${pattern}`);
}

export function extractDomainInfo(rawUrl: string): {
  domain: string;
  isInternal: boolean;
} {
  const trimmed = (rawUrl ?? "").trim();
  if (!trimmed) {
    return { domain: "internal", isInternal: true };
  }

  const lower = trimmed.toLowerCase();
  if (INTERNAL_SCHEME_PREFIXES.some((prefix) => lower.startsWith(prefix))) {
    const schemePart = lower.split(":")[0] || "internal";
    try {
      const parsed = new URL(trimmed);
      const label = (parsed.hostname || parsed.pathname || schemePart)
        .replace(/^\/+/, "")
        .split("/")[0];
      return { domain: label || schemePart, isInternal: true };
    } catch {
      return { domain: schemePart, isInternal: true };
    }
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return {
        domain: parsed.hostname || parsed.protocol.replace(/:$/, "") || "internal",
        isInternal: true,
      };
    }
    const cleanHost = parsed.hostname.toLowerCase().replace(/^www\./, "");
    if (!cleanHost) {
      return { domain: "internal", isInternal: true };
    }
    return { domain: cleanHost, isInternal: false };
  } catch {
    return { domain: "internal", isInternal: true };
  }
}

export function isBankingDomain(domain: string): boolean {
  const clean = domain.toLowerCase().replace(/^www\./, "");
  if (clean.endsWith(".bank")) return true;
  return BUILT_IN_BANKING_DOMAINS.some((pattern) => domainMatchesPattern(clean, pattern));
}

export function isPersonalEmailDomain(domain: string): boolean {
  const clean = domain.toLowerCase().replace(/^www\./, "");
  return BUILT_IN_PERSONAL_EMAIL_DOMAINS.some((pattern) => domainMatchesPattern(clean, pattern));
}

/**
 * Guard Bees at the hive entrance: evaluates whether a browser tab/URL may be captured.
 * Enforces Incognito, internal URLs, master Capture toggle, built-in Banking & Personal Email
 * shields, and user customExcludedDomains (exact or subdomain).
 */
export function evaluateGuardBees({
  url,
  incognito = false,
  settings,
}: GuardBeeCheckInput): GuardBeeDecision {
  const { domain, isInternal } = extractDomainInfo(url);

  // 1. Incognito windows never enter the hive
  if (incognito) {
    return { allowed: false, reason: "incognito", domain };
  }

  // 2. Internal browser pages (chrome://, about:, chrome-extension://, etc.)
  if (isInternal) {
    return { allowed: false, reason: "internal_url", domain };
  }

  // 3. Master Capture toggle paused
  const captureEnabled = settings?.captureEnabled ?? true;
  if (!captureEnabled) {
    return { allowed: false, reason: "paused", domain };
  }

  const builtInExclusions = settings?.builtInExclusions ?? DEFAULT_BUILT_IN_EXCLUSIONS;

  // 4. Built-in Banking shield (including *.bank and subdomains)
  if (builtInExclusions.includes("banking") && isBankingDomain(domain)) {
    return { allowed: false, reason: "banking", domain };
  }

  // 5. Built-in Personal Email shield
  if (builtInExclusions.includes("personal_email") && isPersonalEmailDomain(domain)) {
    return { allowed: false, reason: "personal_email", domain };
  }

  // 6. User custom excluded domains (exact or subdomain match)
  const customDomains = settings?.customExcludedDomains ?? [];
  const matchesCustom = customDomains.some((pattern) => domainMatchesPattern(domain, pattern));
  if (matchesCustom) {
    return { allowed: false, reason: "custom_domain", domain };
  }

  return { allowed: true, domain };
}

export function formatGuardBeeBadgeLabel(reason?: GuardBeeReason): string {
  switch (reason) {
    case "paused":
      return "Capture Paused";
    case "incognito":
      return "Excluded · Incognito";
    case "banking":
      return "Excluded · Banking";
    case "personal_email":
      return "Excluded · Personal Email";
    case "custom_domain":
      return "Excluded · Custom Domain";
    case "internal_url":
      return "Excluded · Browser Page";
    default:
      return "Capturing";
  }
}
