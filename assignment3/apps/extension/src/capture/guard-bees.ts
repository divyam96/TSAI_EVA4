import { PrivacySettings } from "@queinb/contracts";

export type GuardBeeBlockReason =
  | "capture_paused"
  | "incognito"
  | "non_http_scheme"
  | "banking_domain"
  | "personal_email_domain"
  | "custom_excluded_domain"
  | "intent_sensitive_ask_once";

export interface SensitiveDomSignals {
  title?: string;
  headings?: string[];
  hasPasswordField?: boolean;
  hasAccountBalancePattern?: boolean;
  hasMedicalOrPayrollTerms?: boolean;
  bodySample?: string;
}

export interface GuardBeeDecision {
  allowed: boolean;
  canOverrideOnce: boolean;
  reason?: GuardBeeBlockReason;
  matchedSignal?: string;
}

const BANKING_DOMAINS = [
  "hdfcbank.com",
  "icicibank.com",
  "sbi.co.in",
  "onlinesbi.sbi",
  "chase.com",
  "bankofamerica.com",
  "wellsfargo.com",
  "citibank.com",
  "paypal.com",
  "razorpay.com",
  "zerodha.com",
];

const PERSONAL_EMAIL_DOMAINS = [
  "mail.google.com",
  "gmail.com",
  "outlook.live.com",
  "outlook.office.com",
  "mail.yahoo.com",
  "proton.me",
  "mail.proton.me",
];

const SENSITIVE_INTENT_PATTERNS: { label: string; regex: RegExp }[] = [
  {
    label: "medical_portal",
    regex: /\b(patient portal|lab results|prescription|diagnosis|electronic health record|pathology report)\b/i,
  },
  {
    label: "payroll_or_hr",
    regex: /\b(payslip|salary slip|payroll|form 16|compensation review|direct deposit|tax return)\b/i,
  },
  {
    label: "financial_account",
    regex: /\b(available balance|account statement|routing number|ifsc|netbanking|otp verification)\b/i,
  },
  {
    label: "auth_credentials",
    regex: /\b(two-factor authentication|recovery codes|api secret key|reset your password)\b/i,
  },
];

function matchesDomainList(hostname: string, list: string[]): string | undefined {
  const cleanHost = hostname.toLowerCase().replace(/^www\./, "");
  return list.find((d) => {
    const target = d.toLowerCase().trim().replace(/^www\./, "");
    return target.length > 0 && (cleanHost === target || cleanHost.endsWith(`.${target}`));
  });
}

export function inspectSensitiveDomSignals(signals?: SensitiveDomSignals): {
  isSensitiveOrUncertain: boolean;
  matchedSignal?: string;
} {
  if (!signals) return { isSensitiveOrUncertain: false };
  if (signals.hasPasswordField) {
    return { isSensitiveOrUncertain: true, matchedSignal: "password_field_present" };
  }
  if (signals.hasAccountBalancePattern) {
    return { isSensitiveOrUncertain: true, matchedSignal: "account_balance_pattern" };
  }
  if (signals.hasMedicalOrPayrollTerms) {
    return { isSensitiveOrUncertain: true, matchedSignal: "medical_or_payroll_signal" };
  }

  const combined = [
    signals.title ?? "",
    ...(signals.headings ?? []),
    (signals.bodySample ?? "").slice(0, 1200),
  ].join(" ");

  for (const pat of SENSITIVE_INTENT_PATTERNS) {
    if (pat.regex.test(combined)) {
      return { isSensitiveOrUncertain: true, matchedSignal: pat.label };
    }
  }
  return { isSensitiveOrUncertain: false };
}

/**
 * Two-Layer Guard Bees:
 * 1. Deterministic floor: Incognito, non-http(s), banking, personal email, custom domains (cannot override).
 * 2. Intent-Aware Guard Bees: Inspect local DOM/semantic signals on unfamiliar domains and FAIL CLOSED
 *    (`canOverrideOnce: true`, `reason: "intent_sensitive_ask_once"`) so nothing leaves the device
 *    unless the researcher explicitly taps "Capture anyway".
 */
export function evaluateGuardBees(params: {
  url: string;
  isIncognito: boolean;
  privacy: Pick<
    PrivacySettings,
    "captureEnabled" | "intentGuardBeesEnabled" | "customExcludedDomains"
  >;
  domSignals?: SensitiveDomSignals;
  allowOnceOverride?: boolean;
}): GuardBeeDecision {
  const { url, isIncognito, privacy, domSignals, allowOnceOverride } = params;

  if (!privacy.captureEnabled) {
    return { allowed: false, canOverrideOnce: false, reason: "capture_paused" };
  }

  if (isIncognito) {
    return { allowed: false, canOverrideOnce: false, reason: "incognito" };
  }

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return { allowed: false, canOverrideOnce: false, reason: "non_http_scheme" };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return { allowed: false, canOverrideOnce: false, reason: "non_http_scheme" };
  }

  const bankMatch = matchesDomainList(parsed.hostname, BANKING_DOMAINS);
  if (bankMatch) {
    return {
      allowed: false,
      canOverrideOnce: false,
      reason: "banking_domain",
      matchedSignal: bankMatch,
    };
  }

  const emailMatch = matchesDomainList(parsed.hostname, PERSONAL_EMAIL_DOMAINS);
  if (emailMatch) {
    return {
      allowed: false,
      canOverrideOnce: false,
      reason: "personal_email_domain",
      matchedSignal: emailMatch,
    };
  }

  const customMatch = matchesDomainList(parsed.hostname, privacy.customExcludedDomains);
  if (customMatch) {
    return {
      allowed: false,
      canOverrideOnce: false,
      reason: "custom_excluded_domain",
      matchedSignal: customMatch,
    };
  }

  // Layer 2: Intent-Aware Guard Bees (fail-closed when sensitive or uncertain)
  if (privacy.intentGuardBeesEnabled && !allowOnceOverride) {
    const check = inspectSensitiveDomSignals(domSignals);
    if (check.isSensitiveOrUncertain) {
      return {
        allowed: false,
        canOverrideOnce: true,
        reason: "intent_sensitive_ask_once",
        matchedSignal: check.matchedSignal,
      };
    }
  }

  return { allowed: true, canOverrideOnce: false };
}
