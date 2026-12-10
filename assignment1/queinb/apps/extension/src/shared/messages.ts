import type {
  CreateBookmarkRequest,
  CreateBookmarkResponse,
  ExclusionReason,
} from '@queinb/contracts';
import type { ExtensionSettings, LocalBrowsingEvent, PendingHighlight } from './storage';

export interface ActiveTabSnapshot {
  tabId?: number;
  url: string;
  title: string;
  isIncognito: boolean;
  excluded: boolean;
  exclusionReason: ExclusionReason;
  domain: string;
  selectedText?: string;
}

export interface CaptureStateSnapshot {
  settings: ExtensionSettings;
  activeTab: ActiveTabSnapshot;
  recentEventsCount: number;
  pendingHighlight: PendingHighlight | null;
}

export type ExtensionRuntimeMessage =
  | {
      type: 'CAPTURE_PAGE_SIGNALS';
      payload: {
        url: string;
        title: string;
        highlights?: string[];
        pageExcerpt?: string;
      };
    }
  | {
      type: 'GET_CAPTURE_STATE';
    }
  | {
      type: 'SET_CAPTURE_ENABLED';
      payload: { enabled: boolean };
    }
  | {
      type: 'EXCLUDE_DOMAIN';
      payload: { domain: string };
    }
  | {
      type: 'DISMISS_FTUE';
    }
  | {
      type: 'UPDATE_LAST_SELECTION';
      payload: { themeId: string; projectId: string };
    }
  | {
      type: 'CLEAR_PENDING_HIGHLIGHT';
    }
  | {
      type: 'SAVE_BOOKMARK_BACKGROUND';
      payload: Omit<CreateBookmarkRequest, 'recentEvents' | 'anchorEventId'>;
    }
  | {
      type: 'GET_PAGE_CONTEXT';
    }
  | {
      type: 'GET_RECENT_EVENTS';
    };

export interface SaveBookmarkBackgroundResult {
  ok: boolean;
  queued: boolean;
  result?: CreateBookmarkResponse;
  error?: string;
  attachedBeforeCount: number;
  anchorEventId: string | null;
  recentEventsSnapshot?: LocalBrowsingEvent[];
}
