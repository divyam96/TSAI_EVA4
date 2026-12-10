import { describe, expect, it } from 'vitest';
import {
  checkUrlExclusion,
  isValidDomainPattern,
  MockQueinbApiClient,
  QueinbApiError,
} from '../index.js';

describe('@queinb/contracts — Privacy Exclusion Rules (PDP Pillar 1)', () => {
  it('excludes incognito, banking, personal email, and custom domains', () => {
    expect(checkUrlExclusion('https://example.com', { isIncognito: true })).toMatchObject({
      excluded: true,
      reason: 'incognito',
    });
    expect(checkUrlExclusion('https://secure.chase.com/dashboard')).toMatchObject({
      excluded: true,
      reason: 'banking',
    });
    expect(checkUrlExclusion('https://mail.google.com/mail/u/0/')).toMatchObject({
      excluded: true,
      reason: 'personal_email',
    });
    expect(
      checkUrlExclusion('https://docs.intranet.company.com/hr', {
        customExcludedDomains: ['intranet.company.com'],
      })
    ).toMatchObject({
      excluded: true,
      reason: 'custom',
    });
    expect(checkUrlExclusion('https://developer.chrome.com/docs/extensions')).toMatchObject({
      excluded: false,
      reason: null,
    });
  });

  it('validates custom domain patterns cleanly', () => {
    expect(isValidDomainPattern('intranet.company.com')).toBe(true);
    expect(isValidDomainPattern('https://sub.example.org/path')).toBe(true);
    expect(isValidDomainPattern('not a domain')).toBe(false);
    expect(isValidDomainPattern('localhost')).toBe(false);
  });
});

describe('@queinb/contracts — MockQueinbApiClient RBAC & ±5 Context Window', () => {
  it('enforces default bookmark visibility (project_level on shared, private on personal)', async () => {
    const client = new MockQueinbApiClient();

    const sharedRes = await client.createBookmark({
      url: 'https://react.dev/reference',
      title: 'React Docs',
      userInsight: 'Great hook patterns',
      themeId: 'theme_1',
      projectId: 'proj_shared',
    });
    expect(sharedRes.bookmark.visibility).toBe('project_level');

    const personalRes = await client.createBookmark({
      url: 'https://vitest.dev/guide',
      title: 'Vitest Guide',
      userInsight: 'Fast runner',
      themeId: 'theme_1',
      projectId: 'proj_personal',
    });
    expect(personalRes.bookmark.visibility).toBe('private');
  });

  it('returns ±5 context window and supports browsing earlier/later', async () => {
    const client = new MockQueinbApiClient();
    const ctx = await client.getBookmarkContext('bm_1', { limit: 5 });
    expect(ctx.beforeEvents).toHaveLength(5);
    expect(ctx.afterEvents).toHaveLength(5);
    expect(ctx.hasMoreBefore).toBe(true);
    expect(ctx.hasMoreAfter).toBe(true);

    const earlier = await client.getBookmarkContext('bm_1', {
      limit: 5,
      beforeCursor: ctx.beforeCursor ?? undefined,
    });
    expect(earlier.beforeEvents.length).toBeGreaterThan(0);
    expect(earlier.beforeEvents[0].id).toBe('evt_1');
  });

  it('enforces member-only contributions on Public projects and creator-only bookmark edits', async () => {
    const client = new MockQueinbApiClient();

    // Switch to non-member signed-in viewer
    client.setCurrentUser({
      id: 'user_viewer',
      email: 'guest@example.com',
      displayName: 'Guest Viewer',
    });

    // Can read Public project cards read-only
    const pub = await client.getProjectCardsBySlug('browser-extension-patterns');
    expect(pub.canContribute).toBe(false);
    expect(pub.isAdmin).toBe(false);
    expect(pub.cards.length).toBeGreaterThan(0);

    // Cannot add a bookmark to Public project if not an added member
    await expect(
      client.createBookmark({
        url: 'https://example.com',
        title: 'Unauthorized',
        userInsight: 'Should fail',
        themeId: 'theme_2',
        projectId: 'proj_public',
      })
    ).rejects.toBeInstanceOf(QueinbApiError);

    // Switch to Alice (member of proj_shared, not creator of bm_1)
    client.setCurrentUser({
      id: 'user_alice',
      email: 'alice@queinb.app',
      displayName: 'Alice Chen',
    });

    // Alice cannot see Divyam's private bm_3 in proj_shared
    const shared = await client.getProjectCards('proj_shared');
    expect(shared.cards.find((c) => c.id === 'bm_3')).toBeUndefined();
    expect(shared.canContribute).toBe(true);
    expect(shared.isAdmin).toBe(false);

    // Alice cannot edit Divyam's bm_1
    await expect(
      client.updateBookmark('bm_1', { userInsight: 'Hijacked' })
    ).rejects.toBeInstanceOf(QueinbApiError);

    // Alice cannot change project sharing
    await expect(
      client.updateProjectSharing('proj_shared', 'public')
    ).rejects.toBeInstanceOf(QueinbApiError);
  });

  it('discovers uncontributed Public projects and pins/unpins them in workspace', async () => {
    const client = new MockQueinbApiClient();

    // Divyam sees Alice's public project (and not his own proj_public)
    const explore = await client.getPublicProjects();
    const alicePub = explore.projects.find(
      (p) => p.project.id === 'proj_public_alice'
    );
    expect(alicePub).toBeDefined();
    expect(alicePub?.inWorkspace).toBe(false);
    expect(
      explore.projects.find((p) => p.project.id === 'proj_public')
    ).toBeUndefined();

    // Follow -> appears in getWorkspaces().followedProjects
    await client.followPublicProject('proj_public_alice');
    const ws = await client.getWorkspaces();
    expect(
      ws.followedProjects?.some((p) => p.id === 'proj_public_alice')
    ).toBe(true);

    // Unfollow -> removed from followedProjects
    await client.unfollowPublicProject('proj_public_alice');
    const wsAfter = await client.getWorkspaces();
    expect(
      wsAfter.followedProjects?.some((p) => p.id === 'proj_public_alice')
    ).toBe(false);
  });
});
