import { BrowsingEvent, DiscoveryOrigin } from "@queinb/contracts";

export interface RawTabTransition {
  url: string;
  title: string;
  openerEventId?: string | null;
  referrerUrl?: string | null;
  openedInBackground?: boolean;
  typedOrPasted?: boolean;
}

/**
 * Journey Tracer:
 * Classifies how each foraging page was discovered (`click_link`, `search_query`,
 * `pasted_link`, `background_tab`, or `direct`) and extracts any search query.
 */
export function traceDiscoveryJourney(transition: RawTabTransition): {
  discoveryOrigin: DiscoveryOrigin;
  clickSourceEventId: string | null;
  searchQuery: string | null;
} {
  let searchQuery: string | null = null;
  try {
    const parsed = new URL(transition.url);
    if (/(google\.|bing\.com|duckduckgo\.com|search\.)/i.test(parsed.hostname)) {
      searchQuery = parsed.searchParams.get("q") || parsed.searchParams.get("query");
    } else if (transition.referrerUrl) {
      const ref = new URL(transition.referrerUrl);
      if (/(google\.|bing\.com|duckduckgo\.com)/i.test(ref.hostname)) {
        searchQuery = ref.searchParams.get("q") || null;
      }
    }
  } catch {
    // ignore malformed URLs
  }

  if (searchQuery) {
    return {
      discoveryOrigin: "search_query",
      clickSourceEventId: transition.openerEventId ?? null,
      searchQuery,
    };
  }
  if (transition.openedInBackground) {
    return {
      discoveryOrigin: "background_tab",
      clickSourceEventId: transition.openerEventId ?? null,
      searchQuery: null,
    };
  }
  if (transition.openerEventId) {
    return {
      discoveryOrigin: "click_link",
      clickSourceEventId: transition.openerEventId,
      searchQuery: null,
    };
  }
  if (transition.typedOrPasted) {
    return {
      discoveryOrigin: "pasted_link",
      clickSourceEventId: null,
      searchQuery: null,
    };
  }
  return {
    discoveryOrigin: "direct",
    clickSourceEventId: null,
    searchQuery: null,
  };
}

function extractTopicSignature(evt: Pick<BrowsingEvent, "title" | "domain">): Set<string> {
  return new Set(
    `${evt.title} ${evt.domain}`
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length >= 4)
  );
}

/**
 * Session Segmenter:
 * Separates interleaved tabs (e.g. a rooftop solar calculator tab next to a
 * sourdough starter tab) into coherent `sessionIntentCluster` IDs.
 */
export function segmentEventsByIntentCluster(events: BrowsingEvent[]): BrowsingEvent[] {
  const clusters: { id: string; tokens: Set<string>; lastEventIds: Set<string> }[] = [];

  return events.map((evt) => {
    if (evt.sessionIntentCluster) return evt;
    const sig = extractTopicSignature(evt);

    // Match by explicit click-link parent first, then lexical overlap
    let matched = clusters.find(
      (c) => evt.clickSourceEventId && c.lastEventIds.has(evt.clickSourceEventId)
    );
    if (!matched) {
      matched = clusters.find((c) => {
        let overlap = 0;
        for (const tok of sig) {
          if (c.tokens.has(tok)) overlap += 1;
        }
        return overlap >= 2;
      });
    }

    if (!matched) {
      const label = Array.from(sig).slice(0, 2).join("-") || "general";
      matched = {
        id: `cluster-${label}-${clusters.length + 1}`,
        tokens: new Set(sig),
        lastEventIds: new Set([evt.id]),
      };
      clusters.push(matched);
    } else {
      for (const tok of sig) matched.tokens.add(tok);
      matched.lastEventIds.add(evt.id);
    }

    return {
      ...evt,
      sessionIntentCluster: matched.id,
    };
  });
}
