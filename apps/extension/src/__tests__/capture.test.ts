import { describe, expect, it, vi } from 'vitest';
import {
  QUEINB_EXT_PING,
  QUEINB_EXT_PONG,
  type ExtensionPongMessage,
} from '@queinb/contracts';
import { PartitionedCaptureEngine } from '../capture/partitioner';
import { registerExtensionPingListener } from '../content/index';

describe('PartitionedCaptureEngine', () => {
  it('partitions browsing by website and continuous time interval with dwell, highlights, and excerpt', () => {
    let now = 1_700_000_000_000;
    const finalized: string[] = [];
    const engine = new PartitionedCaptureEngine({
      now: () => now,
      onPartitionFinalized: (evt) => finalized.push(evt.domain),
    });

    // Visit github.com/a
    const r1 = engine.onTabVisit({
      url: 'https://github.com/queinb/repo',
      title: 'Queinb Repo',
    });
    expect(r1.recorded).toBe(true);
    expect(r1.finalizedEvent).toBeNull();

    // Dwell 30s on same domain -> navigates to another path on github.com -> stays in same partition
    now += 30_000;
    const r2 = engine.onTabVisit({
      url: 'https://github.com/queinb/repo/issues',
      title: 'Queinb Issues',
    });
    expect(r2.recorded).toBe(true);
    expect(r2.finalizedEvent).toBeNull();

    // Record highlight & sanitized excerpt after 15s
    now += 15_000;
    const engaged = engine.recordEngagement({
      url: 'https://github.com/queinb/repo/issues',
      highlights: ['MV3 service worker lifecycle'],
      pageExcerpt: '   Some   messy\n\nwhitespace   content   ',
    });
    expect(engaged).toBe(true);

    // Lose window focus for 20s -> should NOT add to dwellMs
    engine.onWindowFocusChanged(false);
    now += 20_000;
    engine.onWindowFocusChanged(true);
    now += 10_000;

    // Switch to a different domain -> finalizes github.com partition
    const r3 = engine.onTabVisit({
      url: 'https://m3.material.io/styles/color',
      title: 'Material Design 3 Color',
    });
    expect(r3.recorded).toBe(true);
    expect(r3.finalizedEvent).not.toBeNull();
    expect(r3.finalizedEvent?.domain).toBe('github.com');
    expect(r3.finalizedEvent?.dwellMs).toBe(55_000); // 30s + 15s + 10s (excludes 20s unfocused)
    expect(r3.finalizedEvent?.highlights).toEqual(['MV3 service worker lifecycle']);
    expect(r3.finalizedEvent?.pageExcerpt).toBe('Some messy whitespace content');
    expect(finalized).toEqual(['github.com']);
  });

  it('skips Incognito, built-in Banking, Personal Email, and custom excluded domains BEFORE recording or syncing', () => {
    let now = 1_700_000_000_000;
    const engine = new PartitionedCaptureEngine({
      now: () => now,
      customExcludedDomains: ['intranet.company.com'],
    });

    // Incognito
    const inc = engine.onTabVisit({
      url: 'https://developer.chrome.com/docs',
      title: 'Chrome Docs',
      isIncognito: true,
    });
    expect(inc.recorded).toBe(false);
    expect(inc.excluded).toBe(true);
    expect(inc.reason).toBe('incognito');

    // Built-in banking
    const bank = engine.onTabVisit({
      url: 'https://www.chase.com/personal/checking',
      title: 'Chase',
    });
    expect(bank.recorded).toBe(false);
    expect(bank.excluded).toBe(true);
    expect(bank.reason).toBe('banking');

    // Built-in personal email
    const email = engine.onTabVisit({
      url: 'https://mail.google.com/mail/u/0/#inbox',
      title: 'Gmail',
    });
    expect(email.recorded).toBe(false);
    expect(email.excluded).toBe(true);
    expect(email.reason).toBe('personal_email');

    // Custom excluded subdomain
    const custom = engine.onTabVisit({
      url: 'https://hr.intranet.company.com/payroll',
      title: 'HR Portal',
    });
    expect(custom.recorded).toBe(false);
    expect(custom.excluded).toBe(true);
    expect(custom.reason).toBe('custom');

    // Nothing recorded or queued for sync
    expect(engine.getActivePartitionSnapshot()).toBeNull();
    expect(engine.getRollingBuffer()).toHaveLength(0);
    expect(engine.getPendingSyncQueue()).toHaveLength(0);

    // Adding active domain to exclusions drops active partition without syncing
    engine.onTabVisit({
      url: 'https://docs.internal.dev/spec',
      title: 'Internal Spec',
    });
    expect(engine.getActivePartitionSnapshot()?.domain).toBe('docs.internal.dev');
    engine.addExcludedDomain('internal.dev');
    expect(engine.getActivePartitionSnapshot()).toBeNull();
    expect(engine.getPendingSyncQueue()).toHaveLength(0);
  });

  it('immediately halts new recording when captureEnabled is set to false', () => {
    let now = 1_700_000_000_000;
    const engine = new PartitionedCaptureEngine({ now: () => now });

    engine.onTabVisit({ url: 'https://linear.app/features', title: 'Linear' });
    now += 10_000;

    // Pause capture -> finalizes active partition and refuses subsequent visits/engagements
    const finalized = engine.setCaptureEnabled(false);
    expect(finalized?.domain).toBe('linear.app');
    expect(engine.isCaptureEnabled()).toBe(false);

    now += 5_000;
    const blockedVisit = engine.onTabVisit({
      url: 'https://notion.so/docs',
      title: 'Notion',
    });
    expect(blockedVisit.recorded).toBe(false);
    expect(engine.getActivePartitionSnapshot()).toBeNull();

    const blockedEngagement = engine.recordEngagement({
      url: 'https://notion.so/docs',
      highlights: ['Should not be captured'],
    });
    expect(blockedEngagement).toBe(false);
    expect(engine.getRollingBuffer()).toHaveLength(1);
  });

  it('attaches -5 prior events on bookmark save and links +5 trailing events as browsing continues', () => {
    let now = 1_700_000_000_000;
    const linkedEvents: Array<{ bookmarkId: string; domain: string }> = [];
    const engine = new PartitionedCaptureEngine({
      now: () => now,
      onTrailingEventLinked: (bookmarkId, evt) =>
        linkedEvents.push({ bookmarkId, domain: evt.domain }),
    });

    // Browse 7 distinct domains before bookmarking on domain 8
    for (let i = 1; i <= 8; i++) {
      now += 15_000;
      engine.onTabVisit({
        url: `https://site${i}.example.com/page`,
        title: `Site ${i}`,
      });
    }

    // Save bookmark while on site8 -> should attach last 5 finalized (site3..site7) + active anchor (site8)
    const ctx = engine.getBookmarkContextPayload(5);
    expect(ctx.anchorEventId).toBeTruthy();
    expect(ctx.recentEvents.map((e) => e.domain)).toEqual([
      'site3.example.com',
      'site4.example.com',
      'site5.example.com',
      'site6.example.com',
      'site7.example.com',
      'site8.example.com',
    ]);

    engine.registerTrailingBookmark('bm_101', ctx.anchorEventId, 5);

    // Continue browsing 6 more domains -> only the first +5 trailing finalized events should link
    for (let i = 9; i <= 15; i++) {
      now += 15_000;
      engine.onTabVisit({
        url: `https://site${i}.example.com/page`,
        title: `Site ${i}`,
      });
    }

    const trailing = engine.getTrailingEventsForBookmark('bm_101');
    expect(trailing).toHaveLength(5);
    expect(trailing.map((e) => e.domain)).toEqual([
      'site9.example.com',
      'site10.example.com',
      'site11.example.com',
      'site12.example.com',
      'site13.example.com',
    ]);
    expect(linkedEvents).toHaveLength(5);
  });
});

describe('Contract C3 Extension Ping Bridge', () => {
  it('answers QUEINB_EXT_PING with QUEINB_EXT_PONG', async () => {
    const cleanup = registerExtensionPingListener(() => true);
    const pongReceived = vi.fn();

    const onPong = (event: MessageEvent) => {
      const data = event.data as Partial<ExtensionPongMessage> | null;
      if (data?.type === QUEINB_EXT_PONG) {
        pongReceived(data);
      }
    };
    window.addEventListener('message', onPong);

    window.dispatchEvent(
      new MessageEvent('message', {
        source: window,
        origin: window.location.origin,
        data: { type: QUEINB_EXT_PING, requestId: 'req_test_1' },
      })
    );

    await vi.waitFor(() => {
      expect(pongReceived).toHaveBeenCalledWith({
        type: QUEINB_EXT_PONG,
        requestId: 'req_test_1',
        version: '1.0.0',
        captureEnabled: true,
      });
    });

    window.removeEventListener('message', onPong);
    cleanup();
  });
});
