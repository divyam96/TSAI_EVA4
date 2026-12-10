// Contract C3: Extension Bridge & Shared Privacy Exclusion Matching

export const QUEINB_EXT_PING = 'QUEINB_EXT_PING' as const;
export const QUEINB_EXT_PONG = 'QUEINB_EXT_PONG' as const;

export interface ExtensionPingMessage {
  type: typeof QUEINB_EXT_PING;
  requestId: string;
}

export interface ExtensionPongMessage {
  type: typeof QUEINB_EXT_PONG;
  requestId: string;
  version: string;
  captureEnabled: boolean;
}

/**
 * Checks whether the Queinb Chrome extension content bridge is active on the current web page.
 * Resolves to false safely in non-browser environments or if no extension responds within timeoutMs.
 */
export function detectQueinbExtension(timeoutMs = 350): Promise<{
  installed: boolean;
  version?: string;
  captureEnabled?: boolean;
}> {
  if (typeof window === 'undefined') {
    return Promise.resolve({ installed: false });
  }

  return new Promise((resolve) => {
    const requestId = `qping_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    let settled = false;

    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        window.removeEventListener('message', onMessage);
        resolve({ installed: false });
      }
    }, timeoutMs);

    function onMessage(event: MessageEvent) {
      if (event.source !== window) return;
      const data = event.data as Partial<ExtensionPongMessage> | null;
      if (data && data.type === QUEINB_EXT_PONG && data.requestId === requestId) {
        if (!settled) {
          settled = true;
          window.clearTimeout(timer);
          window.removeEventListener('message', onMessage);
          resolve({
            installed: true,
            version: data.version,
            captureEnabled: data.captureEnabled,
          });
        }
      }
    }

    window.addEventListener('message', onMessage);
    const payload: ExtensionPingMessage = { type: QUEINB_EXT_PING, requestId };
    window.postMessage(payload, window.location.origin);
  });
}

// --- Built-in Sensitive Domain Exclusion Rules (PDP Pillar 1) ---

export const BUILT_IN_BANKING_DOMAINS = [
  'chase.com',
  'bankofamerica.com',
  'wellsfargo.com',
  'citi.com',
  'citibank.com',
  'capitalone.com',
  'americanexpress.com',
  'paypal.com',
  'venmo.com',
  'stripe.com',
  'hdfcbank.com',
  'icicibank.com',
  'sbi.co.in',
  'axisbank.com',
  'hsbc.com',
  'barclays.co.uk',
  'revolut.com',
  'wise.com',
  'mercury.com',
  'schwab.com',
  'fidelity.com',
  'vanguard.com',
] as const;

export const BUILT_IN_PERSONAL_EMAIL_DOMAINS = [
  'mail.google.com',
  'outlook.live.com',
  'outlook.office.com',
  'mail.yahoo.com',
  'mail.proton.me',
  'protonmail.com',
  'icloud.com',
  'fastmail.com',
  'hey.com',
  'zoho.com',
] as const;

export type ExclusionReason =
  | 'incognito'
  | 'non_http'
  | 'banking'
  | 'personal_email'
  | 'custom'
  | null;

export function normalizeDomainPattern(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, '')
    .replace(/^\*\./, '')
    .replace(/\/.*$/, '')
    .replace(/:\d+$/, '');
}

export function isValidDomainPattern(input: string): boolean {
  const normalized = normalizeDomainPattern(input);
  if (!normalized || normalized.length > 253) return false;
  return /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/.test(
    normalized
  );
}

function hostMatchesPattern(host: string, pattern: string): boolean {
  const cleanHost = host.toLowerCase();
  const cleanPattern = normalizeDomainPattern(pattern);
  if (!cleanPattern) return false;
  return cleanHost === cleanPattern || cleanHost.endsWith(`.${cleanPattern}`);
}

export function checkUrlExclusion(
  rawUrl: string,
  options: {
    isIncognito?: boolean;
    customExcludedDomains?: string[];
  } = {}
): { excluded: boolean; reason: ExclusionReason; domain: string } {
  if (options.isIncognito) {
    return { excluded: true, reason: 'incognito', domain: '' };
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return { excluded: true, reason: 'non_http', domain: '' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { excluded: true, reason: 'non_http', domain: parsed.hostname };
  }

  const host = parsed.hostname.toLowerCase();

  for (const bank of BUILT_IN_BANKING_DOMAINS) {
    if (hostMatchesPattern(host, bank)) {
      return { excluded: true, reason: 'banking', domain: host };
    }
  }

  // Also catch common banking subdomains (e.g. netbanking.*, onlinebanking.*)
  if (/(^|\.)(netbanking|onlinebanking|ebanking|mybank)\./.test(host)) {
    return { excluded: true, reason: 'banking', domain: host };
  }

  for (const mail of BUILT_IN_PERSONAL_EMAIL_DOMAINS) {
    if (hostMatchesPattern(host, mail)) {
      return { excluded: true, reason: 'personal_email', domain: host };
    }
  }

  for (const custom of options.customExcludedDomains ?? []) {
    if (hostMatchesPattern(host, custom)) {
      return { excluded: true, reason: 'custom', domain: host };
    }
  }

  return { excluded: false, reason: null, domain: host };
}
