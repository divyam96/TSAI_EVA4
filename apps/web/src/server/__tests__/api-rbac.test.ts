import { beforeEach, describe, expect, it } from 'vitest';
import {
  ApiErrorSchema,
  ContextWindowSchema,
  ProjectCardsResponseSchema,
  WorkspacesResponseSchema,
} from '@queinb/contracts';
import { resetMemoryStore } from '@/server/store';
import { encodeSessionCookie, SESSION_COOKIE_NAME } from '@/server/auth';

import * as sessionRoute from '@/app/api/v1/auth/session/route';
import * as meRoute from '@/app/api/v1/me/route';
import * as workspacesRoute from '@/app/api/v1/workspaces/route';
import * as themesRoute from '@/app/api/v1/themes/route';
import * as projectsRoute from '@/app/api/v1/projects/route';
import * as tasksRoute from '@/app/api/v1/tasks/route';
import * as eventsBatchRoute from '@/app/api/v1/events/batch/route';
import * as bookmarksRoute from '@/app/api/v1/bookmarks/route';
import * as bookmarkByIdRoute from '@/app/api/v1/bookmarks/[id]/route';
import * as bookmarkContextRoute from '@/app/api/v1/bookmarks/[id]/context/route';
import * as projectCardsRoute from '@/app/api/v1/projects/[id]/cards/route';
import * as projectCardsBySlugRoute from '@/app/api/v1/projects/by-slug/[slug]/cards/route';
import * as projectSharingRoute from '@/app/api/v1/projects/[id]/sharing/route';
import * as projectMembersRoute from '@/app/api/v1/projects/[id]/members/route';
import * as projectMemberByIdRoute from '@/app/api/v1/projects/[id]/members/[memberId]/route';
import * as exclusionsRoute from '@/app/api/v1/settings/exclusions/route';

const DIVYAM_AUTH = 'Bearer dev:divyam@queinb.app:Divyam';
const ALICE_AUTH = 'Bearer dev:alice@queinb.app:Alice%20Chen';
const GUEST_AUTH = 'Bearer dev:guest@example.com:Guest%20Viewer';

function makeReq(
  path: string,
  options: {
    method?: string;
    auth?: string;
    cookie?: string;
    body?: unknown;
    rawBody?: string;
  } = {}
): Request {
  const headers: Record<string, string> = {};
  if (options.auth) headers['Authorization'] = options.auth;
  if (options.cookie) headers['Cookie'] = options.cookie;
  if (options.body !== undefined || options.rawBody !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  return new Request(`http://localhost:3000${path}`, {
    method: options.method ?? 'GET',
    headers,
    body:
      options.rawBody !== undefined
        ? options.rawBody
        : options.body !== undefined
          ? JSON.stringify(options.body)
          : undefined,
  });
}

describe('Queinb V1 M1 API Routes & RBAC', () => {
  beforeEach(() => {
    resetMemoryStore();
  });

  describe('Authentication & UEP Journey 5 Public Sign-In Gate', () => {
    it('returns 401 UNAUTHORIZED for unauthenticated requests to protected and Public project endpoints', async () => {
      const checks = [
        meRoute.GET(makeReq('/api/v1/me')),
        workspacesRoute.GET(makeReq('/api/v1/workspaces')),
        bookmarksRoute.GET(makeReq('/api/v1/bookmarks')),
        exclusionsRoute.GET(makeReq('/api/v1/settings/exclusions')),
        projectCardsRoute.GET(makeReq('/api/v1/projects/proj_public/cards'), {
          params: Promise.resolve({ id: 'proj_public' }),
        }),
        projectCardsBySlugRoute.GET(
          makeReq('/api/v1/projects/by-slug/browser-extension-patterns/cards'),
          { params: Promise.resolve({ slug: 'browser-extension-patterns' }) }
        ),
      ];

      const responses = await Promise.all(checks);
      for (const res of responses) {
        expect(res.status).toBe(401);
        const json = await res.json();
        const parsed = ApiErrorSchema.parse(json);
        expect(parsed).toEqual({
          code: 'UNAUTHORIZED',
          message: 'Sign in required',
          retryable: false,
        });
      }
    });

    it('supports cookie sign-in, session inspection, and sign-out via /api/v1/auth/session', async () => {
      const signInRes = await sessionRoute.POST(
        makeReq('/api/v1/auth/session', {
          method: 'POST',
          body: { email: 'divyam@queinb.app', displayName: 'Divyam' },
        })
      );
      expect(signInRes.status).toBe(200);
      const setCookie = signInRes.headers.get('set-cookie');
      expect(setCookie).toContain(`${SESSION_COOKIE_NAME}=`);
      expect(setCookie).toContain('HttpOnly');

      const cookiePair = setCookie!.split(';')[0];
      const meRes = await meRoute.GET(
        makeReq('/api/v1/me', { cookie: cookiePair })
      );
      expect(meRes.status).toBe(200);
      const meJson = await meRes.json();
      expect(meJson.user).toEqual({
        id: 'user_divyam',
        email: 'divyam@queinb.app',
        displayName: 'Divyam',
      });

      const signOutRes = await sessionRoute.DELETE();
      expect(signOutRes.status).toBe(200);
      expect(signOutRes.headers.get('set-cookie')).toContain('Max-Age=0');
    });

    it('accepts base64url queinb_session cookie directly on protected routes', async () => {
      const cookieVal = encodeSessionCookie({
        id: 'user_alice',
        email: 'alice@queinb.app',
        displayName: 'Alice Chen',
      });
      const res = await workspacesRoute.GET(
        makeReq('/api/v1/workspaces', {
          cookie: `${SESSION_COOKIE_NAME}=${cookieVal}`,
        })
      );
      expect(res.status).toBe(200);
      const data = WorkspacesResponseSchema.parse(await res.json());
      expect(data.user.email).toBe('alice@queinb.app');
    });
  });

  describe('Creator-Only Bookmark Edit & Delete (PDP Pillar 3)', () => {
    it('prevents non-creators (including Project Admins) from editing or deleting others bookmarks', async () => {
      // Alice tries to edit Divyam's bm_1 -> 403
      const aliceEdit = await bookmarkByIdRoute.PATCH(
        makeReq('/api/v1/bookmarks/bm_1', {
          method: 'PATCH',
          auth: ALICE_AUTH,
          body: { userInsight: 'Tampered insight' },
        }),
        { params: Promise.resolve({ id: 'bm_1' }) }
      );
      expect(aliceEdit.status).toBe(403);
      expect((await aliceEdit.json()).code).toBe('FORBIDDEN');

      // Alice tries to delete Divyam's bm_1 -> 403
      const aliceDelete = await bookmarkByIdRoute.DELETE(
        makeReq('/api/v1/bookmarks/bm_1', {
          method: 'DELETE',
          auth: ALICE_AUTH,
        }),
        { params: Promise.resolve({ id: 'bm_1' }) }
      );
      expect(aliceDelete.status).toBe(403);

      // Divyam (Project Admin) tries to edit Alice's bm_2 -> 403
      const adminEditOthers = await bookmarkByIdRoute.PATCH(
        makeReq('/api/v1/bookmarks/bm_2', {
          method: 'PATCH',
          auth: DIVYAM_AUTH,
          body: { userInsight: 'Admin overwrite' },
        }),
        { params: Promise.resolve({ id: 'bm_2' }) }
      );
      expect(adminEditOthers.status).toBe(403);

      // Divyam (Project Admin) tries to delete Alice's bm_2 -> 403
      const adminDeleteOthers = await bookmarkByIdRoute.DELETE(
        makeReq('/api/v1/bookmarks/bm_2', {
          method: 'DELETE',
          auth: DIVYAM_AUTH,
        }),
        { params: Promise.resolve({ id: 'bm_2' }) }
      );
      expect(adminDeleteOthers.status).toBe(403);

      // Alice CAN edit and delete her own bookmark bm_2
      const aliceOwnEdit = await bookmarkByIdRoute.PATCH(
        makeReq('/api/v1/bookmarks/bm_2', {
          method: 'PATCH',
          auth: ALICE_AUTH,
          body: { userInsight: 'Updated by creator Alice' },
        }),
        { params: Promise.resolve({ id: 'bm_2' }) }
      );
      expect(aliceOwnEdit.status).toBe(200);
      const editedJson = await aliceOwnEdit.json();
      expect(editedJson.bookmark.userInsight).toBe('Updated by creator Alice');
      expect(editedJson.bookmark).not.toHaveProperty('summaryText');
      expect(editedJson.bookmark).not.toHaveProperty('summaryStatus');

      const aliceOwnDelete = await bookmarkByIdRoute.DELETE(
        makeReq('/api/v1/bookmarks/bm_2', {
          method: 'DELETE',
          auth: ALICE_AUTH,
        }),
        { params: Promise.resolve({ id: 'bm_2' }) }
      );
      expect(aliceOwnDelete.status).toBe(200);
      expect(await aliceOwnDelete.json()).toEqual({ deletedId: 'bm_2' });
    });
  });

  describe('Admin-Only Sharing, Member Management & Promotion', () => {
    it('blocks non-admin members from changing visibility or inviting/promoting members, then allows after promotion', async () => {
      // Alice is a regular member on proj_shared -> cannot change visibility
      const aliceShare = await projectSharingRoute.PATCH(
        makeReq('/api/v1/projects/proj_shared/sharing', {
          method: 'PATCH',
          auth: ALICE_AUTH,
          body: { visibility: 'public' },
        }),
        { params: Promise.resolve({ id: 'proj_shared' }) }
      );
      expect(aliceShare.status).toBe(403);

      // Alice cannot invite a member
      const aliceInvite = await projectMembersRoute.POST(
        makeReq('/api/v1/projects/proj_shared/members', {
          method: 'POST',
          auth: ALICE_AUTH,
          body: { email: 'bob@queinb.app' },
        }),
        { params: Promise.resolve({ id: 'proj_shared' }) }
      );
      expect(aliceInvite.status).toBe(403);

      // Admin Divyam promotes Alice (mem_3) to admin
      const promoteRes = await projectMemberByIdRoute.PATCH(
        makeReq('/api/v1/projects/proj_shared/members/mem_3', {
          method: 'PATCH',
          auth: DIVYAM_AUTH,
          body: { role: 'admin' },
        }),
        { params: Promise.resolve({ id: 'proj_shared', memberId: 'mem_3' }) }
      );
      expect(promoteRes.status).toBe(200);
      expect((await promoteRes.json()).member.role).toBe('admin');

      // Now Alice CAN invite bob@queinb.app and change visibility
      const aliceInviteAfter = await projectMembersRoute.POST(
        makeReq('/api/v1/projects/proj_shared/members', {
          method: 'POST',
          auth: ALICE_AUTH,
          body: { email: 'bob@queinb.app' },
        }),
        { params: Promise.resolve({ id: 'proj_shared' }) }
      );
      expect(aliceInviteAfter.status).toBe(201);
      const bobMember = (await aliceInviteAfter.json()).member;
      expect(bobMember.email).toBe('bob@queinb.app');

      // Creator (mem_2) cannot be demoted or removed even by another Admin
      const demoteCreator = await projectMemberByIdRoute.PATCH(
        makeReq('/api/v1/projects/proj_shared/members/mem_2', {
          method: 'PATCH',
          auth: ALICE_AUTH,
          body: { role: 'member' },
        }),
        { params: Promise.resolve({ id: 'proj_shared', memberId: 'mem_2' }) }
      );
      expect(demoteCreator.status).toBe(403);

      const removeCreator = await projectMemberByIdRoute.DELETE(
        makeReq('/api/v1/projects/proj_shared/members/mem_2', {
          method: 'DELETE',
          auth: ALICE_AUTH,
        }),
        { params: Promise.resolve({ id: 'proj_shared', memberId: 'mem_2' }) }
      );
      expect(removeCreator.status).toBe(403);

      // Alice CAN remove Bob
      const removeBob = await projectMemberByIdRoute.DELETE(
        makeReq(`/api/v1/projects/proj_shared/members/${bobMember.id}`, {
          method: 'DELETE',
          auth: ALICE_AUTH,
        }),
        { params: Promise.resolve({ id: 'proj_shared', memberId: bobMember.id }) }
      );
      expect(removeBob.status).toBe(200);
      expect(await removeBob.json()).toEqual({ removedId: bobMember.id });
    });
  });

  describe('Public Project Read-Only & Member-Only Contributions', () => {
    it('allows signed-in non-members to view Public project read-only, blocks bookmark/task writes until added', async () => {
      // Guest views Public project by slug -> 200 read-only
      const viewRes = await projectCardsBySlugRoute.GET(
        makeReq('/api/v1/projects/by-slug/browser-extension-patterns/cards', {
          auth: GUEST_AUTH,
        }),
        { params: Promise.resolve({ slug: 'browser-extension-patterns' }) }
      );
      expect(viewRes.status).toBe(200);
      const data = ProjectCardsResponseSchema.parse(await viewRes.json());
      expect(data.canContribute).toBe(false);
      expect(data.isAdmin).toBe(false);
      expect(data.cards.length).toBeGreaterThan(0);
      expect(data.cards.every((c) => c.visibility === 'project_level')).toBe(true);

      // Guest cannot create a bookmark on Public project -> 403
      const guestBookmark = await bookmarksRoute.POST(
        makeReq('/api/v1/bookmarks', {
          method: 'POST',
          auth: GUEST_AUTH,
          body: {
            url: 'https://developer.mozilla.org/en-US/docs/Web',
            title: 'MDN Web Docs',
            userInsight: 'Unauthorized contribution attempt',
            themeId: 'theme_2',
            projectId: 'proj_public',
          },
        })
      );
      expect(guestBookmark.status).toBe(403);

      // Guest cannot create a task on Public project -> 403
      const guestTask = await tasksRoute.POST(
        makeReq('/api/v1/tasks', {
          method: 'POST',
          auth: GUEST_AUTH,
          body: { projectId: 'proj_public', name: 'Injected Task' },
        })
      );
      expect(guestTask.status).toBe(403);

      // Admin Divyam adds Guest to proj_public
      const addRes = await projectMembersRoute.POST(
        makeReq('/api/v1/projects/proj_public/members', {
          method: 'POST',
          auth: DIVYAM_AUTH,
          body: { email: 'guest@example.com', role: 'member' },
        }),
        { params: Promise.resolve({ id: 'proj_public' }) }
      );
      expect(addRes.status).toBe(201);

      // Now Guest CAN contribute and defaults to 'project_level' on shared/public project
      const allowedBookmark = await bookmarksRoute.POST(
        makeReq('/api/v1/bookmarks', {
          method: 'POST',
          auth: GUEST_AUTH,
          body: {
            url: 'https://developer.mozilla.org/en-US/docs/Web',
            title: 'MDN Web Docs',
            userInsight: 'Helpful reference for service workers',
            themeId: 'theme_2',
            projectId: 'proj_public',
          },
        })
      );
      expect(allowedBookmark.status).toBe(201);
      const created = await allowedBookmark.json();
      expect(created.bookmark.visibility).toBe('project_level');
      expect(created.bookmark.canEdit).toBe(true);
    });
  });

  describe('Private Bookmark Isolation on Shared Projects', () => {
    it('hides creator Private bookmarks from other project members and blocks context access', async () => {
      // Divyam sees bm_3 (private) on proj_shared
      const divyamCardsRes = await projectCardsRoute.GET(
        makeReq('/api/v1/projects/proj_shared/cards', { auth: DIVYAM_AUTH }),
        { params: Promise.resolve({ id: 'proj_shared' }) }
      );
      expect(divyamCardsRes.status).toBe(200);
      const divyamCards = ProjectCardsResponseSchema.parse(
        await divyamCardsRes.json()
      );
      expect(divyamCards.cards.some((c) => c.id === 'bm_3')).toBe(true);

      // Alice (member of proj_shared) does NOT see bm_3
      const aliceCardsRes = await projectCardsRoute.GET(
        makeReq('/api/v1/projects/proj_shared/cards', { auth: ALICE_AUTH }),
        { params: Promise.resolve({ id: 'proj_shared' }) }
      );
      expect(aliceCardsRes.status).toBe(200);
      const aliceCards = ProjectCardsResponseSchema.parse(
        await aliceCardsRes.json()
      );
      expect(aliceCards.cards.some((c) => c.id === 'bm_3')).toBe(false);
      expect(aliceCards.cards.some((c) => c.id === 'bm_1')).toBe(true);

      // Alice gets 403 trying to fetch context of Divyam's private bm_3
      const alicePrivateCtx = await bookmarkContextRoute.GET(
        makeReq('/api/v1/bookmarks/bm_3/context', { auth: ALICE_AUTH }),
        { params: Promise.resolve({ id: 'bm_3' }) }
      );
      expect(alicePrivateCtx.status).toBe(403);
      expect((await alicePrivateCtx.json()).code).toBe('FORBIDDEN');

      // Alice CAN fetch context of project_level bm_1
      const aliceSharedCtx = await bookmarkContextRoute.GET(
        makeReq('/api/v1/bookmarks/bm_1/context', { auth: ALICE_AUTH }),
        { params: Promise.resolve({ id: 'bm_1' }) }
      );
      expect(aliceSharedCtx.status).toBe(200);
    });
  });

  describe('±5 Context Window & Pagination', () => {
    it('returns ±5 events around bookmark anchor and paginates earlier/later events', async () => {
      const initialRes = await bookmarkContextRoute.GET(
        makeReq('/api/v1/bookmarks/bm_1/context?limit=5', { auth: DIVYAM_AUTH }),
        { params: Promise.resolve({ id: 'bm_1' }) }
      );
      expect(initialRes.status).toBe(200);
      const initial = ContextWindowSchema.parse(await initialRes.json());
      expect(initial.beforeEvents.map((e) => e.id)).toEqual([
        'evt_2',
        'evt_3',
        'evt_4',
        'evt_5',
        'evt_6',
      ]);
      expect(initial.afterEvents.map((e) => e.id)).toEqual([
        'evt_8',
        'evt_9',
        'evt_10',
        'evt_11',
        'evt_12',
      ]);
      expect(initial.hasMoreBefore).toBe(true);
      expect(initial.hasMoreAfter).toBe(true);
      expect(initial.beforeCursor).toBe('evt_2');
      expect(initial.afterCursor).toBe('evt_12');

      // Load earlier events using beforeCursor
      const earlierRes = await bookmarkContextRoute.GET(
        makeReq(
          `/api/v1/bookmarks/bm_1/context?beforeCursor=${initial.beforeCursor}&limit=5`,
          { auth: DIVYAM_AUTH }
        ),
        { params: Promise.resolve({ id: 'bm_1' }) }
      );
      expect(earlierRes.status).toBe(200);
      const earlier = ContextWindowSchema.parse(await earlierRes.json());
      expect(earlier.beforeEvents.map((e) => e.id)).toEqual(['evt_1']);
      expect(earlier.hasMoreBefore).toBe(false);

      // Load later events using afterCursor
      const laterRes = await bookmarkContextRoute.GET(
        makeReq(
          `/api/v1/bookmarks/bm_1/context?afterCursor=${initial.afterCursor}&limit=5`,
          { auth: DIVYAM_AUTH }
        ),
        { params: Promise.resolve({ id: 'bm_1' }) }
      );
      expect(laterRes.status).toBe(200);
      const later = ContextWindowSchema.parse(await laterRes.json());
      expect(later.afterEvents.map((e) => e.id)).toEqual(['evt_13']);
      expect(later.hasMoreAfter).toBe(false);
    });
  });

  describe('Inline Tag Creation, Batch Events, Exclusions & Zod Validation Errors', () => {
    it('supports creating theme, project (personal default), task, events batch, and exclusions', async () => {
      const themeRes = await themesRoute.POST(
        makeReq('/api/v1/themes', {
          method: 'POST',
          auth: DIVYAM_AUTH,
          body: { name: 'Design Systems' },
        })
      );
      expect(themeRes.status).toBe(201);
      const { theme } = await themeRes.json();

      const projRes = await projectsRoute.POST(
        makeReq('/api/v1/projects', {
          method: 'POST',
          auth: DIVYAM_AUTH,
          body: { themeId: theme.id, name: 'M3 Token Audit' },
        })
      );
      expect(projRes.status).toBe(201);
      const { project } = await projRes.json();
      expect(project.visibility).toBe('personal');

      const taskRes = await tasksRoute.POST(
        makeReq('/api/v1/tasks', {
          method: 'POST',
          auth: DIVYAM_AUTH,
          body: { projectId: project.id, name: 'Color Contrast' },
        })
      );
      expect(taskRes.status).toBe(201);

      const eventsRes = await eventsBatchRoute.POST(
        makeReq('/api/v1/events/batch', {
          method: 'POST',
          auth: DIVYAM_AUTH,
          body: {
            events: [
              {
                id: 'evt_live_1',
                domain: 'm3.material.io',
                url: 'https://m3.material.io/styles/color/roles',
                title: 'M3 Color Roles',
                startedAt: '2026-12-09T10:00:00.000Z',
                endedAt: '2026-12-09T10:04:00.000Z',
                dwellMs: 240000,
                highlights: ['Surface container roles'],
              },
            ],
          },
        })
      );
      expect(eventsRes.status).toBe(200);
      expect(await eventsRes.json()).toEqual({ acceptedIds: ['evt_live_1'] });

      const exclRes = await exclusionsRoute.PUT(
        makeReq('/api/v1/settings/exclusions', {
          method: 'PUT',
          auth: DIVYAM_AUTH,
          body: {
            captureEnabled: false,
            customExcludedDomains: ['intranet.company.com'],
          },
        })
      );
      expect(exclRes.status).toBe(200);
      const excl = await exclRes.json();
      expect(excl.captureEnabled).toBe(false);
      expect(excl.customExcludedDomains).toEqual(['intranet.company.com']);
    });

    it('returns standardized Zod VALIDATION_ERROR and INVALID_JSON payloads', async () => {
      const badBookmark = await bookmarksRoute.POST(
        makeReq('/api/v1/bookmarks', {
          method: 'POST',
          auth: DIVYAM_AUTH,
          body: {
            url: 'not-a-url',
            title: '',
            themeId: 'theme_1',
            projectId: 'proj_shared',
          },
        })
      );
      expect(badBookmark.status).toBe(400);
      const errBody = ApiErrorSchema.parse(await badBookmark.json());
      expect(errBody.code).toBe('VALIDATION_ERROR');
      expect(errBody.retryable).toBe(false);
      expect(errBody.details).toBeDefined();

      const badEmail = await projectMembersRoute.POST(
        makeReq('/api/v1/projects/proj_shared/members', {
          method: 'POST',
          auth: DIVYAM_AUTH,
          body: { email: 'not-an-email' },
        }),
        { params: Promise.resolve({ id: 'proj_shared' }) }
      );
      expect(badEmail.status).toBe(400);
      expect((await badEmail.json()).code).toBe('VALIDATION_ERROR');

      const badJson = await themesRoute.POST(
        makeReq('/api/v1/themes', {
          method: 'POST',
          auth: DIVYAM_AUTH,
          rawBody: '{ invalid json',
        })
      );
      expect(badJson.status).toBe(400);
      expect((await badJson.json()).code).toBe('INVALID_JSON');

      const badDomain = await exclusionsRoute.PUT(
        makeReq('/api/v1/settings/exclusions', {
          method: 'PUT',
          auth: DIVYAM_AUTH,
          body: { customExcludedDomains: ['not a domain'] },
        })
      );
      expect(badDomain.status).toBe(400);
      expect((await badDomain.json()).code).toBe('INVALID_DOMAIN');
    });
  });
});
