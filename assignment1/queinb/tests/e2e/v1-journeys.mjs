/**
 * Queinb V1 — Wave 2 Cross-Module End-to-End Integration Suite
 * Boots the compiled Next.js server and verifies UEP Journeys 1–5 over real HTTP
 * (Cookie session for Web Dashboard M3 + Bearer token for Chrome Extension M2 -> Backend M1).
 */

import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { HttpQueinbApiClient } from '../../packages/contracts/dist/index.js';

const PORT = 3101;
const BASE_URL = `http://127.0.0.1:${PORT}`;

async function waitForServer(timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${BASE_URL}/login`);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Next.js server did not become ready on ${BASE_URL} within ${timeoutMs}ms`);
}

async function signIn(email, displayName) {
  const res = await fetch(`${BASE_URL}/api/v1/auth/session`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, displayName }),
  });
  assert.equal(res.status, 200, `Sign-in failed for ${email}`);
  const data = await res.json();
  assert.ok(data.token, 'Expected extension bearer token from sign-in');
  return data;
}

async function main() {
  const server = spawn(
    process.execPath,
    ['../../node_modules/.bin/next', 'start', '-p', String(PORT), '-H', '127.0.0.1'],
    {
      cwd: new URL('../../apps/web', import.meta.url).pathname,
      env: { ...process.env, QUEINB_DATA_MODE: 'memory' },
      stdio: ['ignore', 'pipe', 'pipe'],
    }
  );

  let stderrBuf = '';
  server.stderr.on('data', (d) => {
    stderrBuf += d.toString();
  });

  try {
    await waitForServer();

    // 1. SSR / HTML smoke check on key routes
    for (const route of ['/login', '/', '/settings', '/p/browser-extension-patterns']) {
      const res = await fetch(`${BASE_URL}${route}`);
      assert.equal(res.status, 200, `Expected 200 on ${route}, got ${res.status}`);
    }

    // 2. Journey 5 (Sign-in gate): unauthenticated Public project API must return 401
    const unauthRes = await fetch(
      `${BASE_URL}/api/v1/projects/by-slug/browser-extension-patterns/cards`
    );
    assert.equal(unauthRes.status, 401, 'Public project API must require sign-in (UEP Journey 5)');

    // 3. Journey 1 & 2 (Extension Bearer flow -> M1): Sign in as Divyam, send event batch & bookmark
    const divyamSession = await signIn('divyam@queinb.app', 'Divyam');
    const divyamClient = new HttpQueinbApiClient({
      baseUrl: BASE_URL,
      getAuthToken: () => divyamSession.token,
    });

    const now = new Date();
    const evtStart = new Date(now.getTime() - 120_000).toISOString();
    const evtEnd = now.toISOString();
    const batchRes = await divyamClient.persistEventsBatch([
      {
        id: 'evt_e2e_1',
        domain: 'developer.mozilla.org',
        url: 'https://developer.mozilla.org/en-US/docs/Web/API',
        title: 'MDN Web APIs',
        startedAt: evtStart,
        endedAt: evtEnd,
        dwellMs: 120_000,
        highlights: ['Window.postMessage enables safe cross-origin messaging'],
      },
    ]);
    assert.deepEqual(batchRes.acceptedIds, ['evt_e2e_1']);

    const created = await divyamClient.createBookmark({
      url: 'https://developer.mozilla.org/en-US/docs/Web/API',
      title: 'MDN Web APIs',
      userInsight: 'Reference for C3 extension ping/pong bridge',
      themeId: 'theme_1',
      projectId: 'proj_shared',
      anchorEventId: 'evt_e2e_1',
    });
    assert.equal(created.bookmark.visibility, 'project_level', 'Shared project bookmark defaults to project_level');
    assert.equal(created.bookmark.userInsight, 'Reference for C3 extension ping/pong bridge');
    assert.equal('summaryText' in created.bookmark, false, 'V1 strictness: no AI summaryText field');

    // 4. Journey 3 (Context Window ±5 & Editing): Fetch ±5 context and edit User Insight
    const ctx = await divyamClient.getBookmarkContext('bm_1', { limit: 5 });
    assert.equal(ctx.beforeEvents.length, 5);
    assert.equal(ctx.afterEvents.length, 5);
    assert.equal(ctx.hasMoreBefore, true);

    const edited = await divyamClient.updateBookmark(created.bookmark.id, {
      userInsight: 'Updated insight after E2E verification',
    });
    assert.equal(edited.userInsight, 'Updated insight after E2E verification');

    // 5. Journey 4 (Collaborator RBAC): Sign in as Alice (member of proj_shared)
    const aliceSession = await signIn('alice@queinb.app', 'Alice Chen');
    const aliceClient = new HttpQueinbApiClient({
      baseUrl: BASE_URL,
      getAuthToken: () => aliceSession.token,
    });

    const sharedAsAlice = await aliceClient.getProjectCards('proj_shared');
    assert.equal(sharedAsAlice.canContribute, true);
    assert.equal(sharedAsAlice.isAdmin, false);
    assert.ok(
      sharedAsAlice.cards.some((c) => c.id === created.bookmark.id),
      'Alice should see Divyam project_level bookmark'
    );
    assert.equal(
      sharedAsAlice.cards.some((c) => c.id === 'bm_3'),
      false,
      'Alice must NOT see Divyam private bookmark bm_3'
    );

    // Alice cannot edit Divyam's bookmark
    await assert.rejects(
      () => aliceClient.updateBookmark(created.bookmark.id, { userInsight: 'Blocked' }),
      (err) => err.status === 403
    );

    // Alice CAN add her own bookmark
    const aliceBm = await aliceClient.createBookmark({
      url: 'https://nextjs.org/docs',
      title: 'Next.js App Router Docs',
      userInsight: 'Good route handler patterns',
      themeId: 'theme_1',
      projectId: 'proj_shared',
    });
    assert.equal(aliceBm.bookmark.canEdit, true);

    // 6. Journey 5 (Signed-in Public Project Read-Only): Sign in as Guest Viewer
    const guestSession = await signIn('guest@example.com', 'Guest Viewer');
    const guestClient = new HttpQueinbApiClient({
      baseUrl: BASE_URL,
      getAuthToken: () => guestSession.token,
    });

    const pubCards = await guestClient.getProjectCardsBySlug('browser-extension-patterns');
    assert.equal(pubCards.canContribute, false);
    assert.equal(pubCards.isAdmin, false);
    assert.ok(pubCards.cards.length > 0);

    await assert.rejects(
      () =>
        guestClient.createBookmark({
          url: 'https://example.com',
          title: 'Blocked',
          userInsight: 'Should fail',
          themeId: 'theme_2',
          projectId: 'proj_public',
        }),
      (err) => err.status === 403
    );

    // 7. Settings (S5) Exclusions Round-Trip
    const updatedExcl = await divyamClient.updateExclusionSettings({
      captureEnabled: false,
      customExcludedDomains: ['intranet.company.com', 'hr.internal.org'],
    });
    assert.equal(updatedExcl.captureEnabled, false);
    assert.deepEqual(updatedExcl.customExcludedDomains, [
      'intranet.company.com',
      'hr.internal.org',
    ]);

    console.log('✅ All Queinb V1 Cross-Module E2E Journeys (1–5) passed against live server!');
  } finally {
    server.kill('SIGTERM');
    if (stderrBuf && !stderrBuf.includes('Ready')) {
      // ignore benign shutdown stderr
    }
  }
}

main().catch((err) => {
  console.error('❌ E2E failed:', err);
  process.exit(1);
});
