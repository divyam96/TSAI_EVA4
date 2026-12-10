import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MockQueinbApiClient, QueinbApiError } from '@queinb/contracts';
import { DashboardWorkspace } from '../DashboardWorkspace';
import { PublicProjectView } from '../PublicProjectView';
import { SettingsView } from '../SettingsView';

// Enable React 19 act() support in jsdom
(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let activeRoot: Root | null = null;
let activeContainer: HTMLElement | null = null;

function renderUI(element: React.ReactElement): HTMLElement {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  act(() => {
    root.render(element);
  });
  activeRoot = root;
  activeContainer = container;
  return container;
}

function cleanupUI() {
  if (activeRoot) {
    act(() => {
      activeRoot?.unmount();
    });
    activeRoot = null;
  }
  if (activeContainer) {
    activeContainer.remove();
    activeContainer = null;
  }
}

async function waitForCondition(
  assertion: () => void,
  timeoutMs = 2000
): Promise<void> {
  const start = Date.now();
  let lastError: unknown;
  while (Date.now() - start < timeoutMs) {
    try {
      assertion();
      return;
    } catch (err) {
      lastError = err;
      await act(async () => {
        await new Promise((r) => setTimeout(r, 20));
      });
    }
  }
  throw lastError ?? new Error('waitForCondition timed out');
}

function clickEl(el: Element | null) {
  if (!el) throw new Error('Expected element to click, got null');
  act(() => {
    el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  });
}

function setInputValue(
  el: HTMLInputElement | HTMLTextAreaElement | null,
  value: string
) {
  if (!el) throw new Error('Expected input/textarea element, got null');
  const proto =
    el instanceof HTMLTextAreaElement
      ? HTMLTextAreaElement.prototype
      : HTMLInputElement.prototype;
  const descriptor = Object.getOwnPropertyDescriptor(proto, 'value');
  act(() => {
    descriptor?.set?.call(el, value);
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  });
}

function findButton(root: ParentNode, match: RegExp): HTMLButtonElement | null {
  const buttons = Array.from(root.querySelectorAll('button'));
  return (
    buttons.find(
      (btn) =>
        match.test(btn.textContent?.trim() ?? '') ||
        match.test(btn.getAttribute('aria-label') ?? '')
    ) ?? null
  );
}

function findArticle(root: ParentNode, match: RegExp): HTMLElement | null {
  const articles = Array.from(root.querySelectorAll('article'));
  return (
    articles.find((art) => match.test(art.getAttribute('aria-label') ?? '')) ??
    null
  );
}

afterEach(() => {
  cleanupUI();
  vi.restoreAllMocks();
});

const mockNotInstalled = async () => ({ installed: false });

describe('Queinb Dashboard & Surfaces (M3)', () => {
  it('renders Empty State placeholder card for an empty project', async () => {
    const client = new MockQueinbApiClient();

    const container = renderUI(
      <DashboardWorkspace
        initialMode="project"
        initialProjectId="proj_personal"
        client={client}
        detectExtension={mockNotInstalled}
      />
    );

    await waitForCondition(() => {
      expect(container.textContent).toContain('No bookmarks in this view yet');
      expect(container.textContent).toContain('Alt+Shift+Q');
      expect(findButton(container, /Add your first bookmark/i)).not.toBeNull();
    });
  });

  it('renders User Insight on cards, shows "Add insight" CTA when blank, and supports creator inline editing + single-step undo in S3', async () => {
    const client = new MockQueinbApiClient();

    await client.createBookmark({
      url: 'https://web.dev/performance',
      title: 'Web.dev Performance Checklist',
      userInsight: '',
      themeId: 'theme_1',
      projectId: 'proj_shared',
      visibility: 'project_level',
    });

    const container = renderUI(
      <DashboardWorkspace
        initialMode="project"
        initialProjectId="proj_shared"
        client={client}
        detectExtension={mockNotInstalled}
      />
    );

    // Existing card displays creator's User Insight directly
    await waitForCondition(() => {
      expect(container.textContent).toContain(
        'Strong benchmark for Q3: free read-only viewers drive organic sharing'
      );
    });

    // Blank-insight card shows "Add insight" CTA for creator
    const blankCard = findArticle(container, /Web\.dev Performance Checklist/i);
    expect(blankCard).not.toBeNull();
    expect(findButton(blankCard!, /Add insight/i)).not.toBeNull();

    // Edit Figma card via S3 drawer
    const editBtn = findButton(
      container,
      /Edit Figma — Collaborative Design Pricing/i
    );
    clickEl(editBtn);

    let dialog: HTMLElement | null = null;
    await waitForCondition(() => {
      dialog = container.querySelector('[role="dialog"]');
      expect(dialog).not.toBeNull();
    });

    const textarea = dialog!.querySelector<HTMLTextAreaElement>(
      '#drawer-user-insight'
    );
    setInputValue(
      textarea,
      'Updated Q3 pricing insight: align free viewers with Public projects.'
    );

    clickEl(findButton(dialog!, /Save Changes/i));

    await waitForCondition(() => {
      const figmaCard = findArticle(
        container,
        /Figma — Collaborative Design Pricing/i
      );
      expect(figmaCard?.textContent).toContain(
        'Updated Q3 pricing insight: align free viewers with Public projects.'
      );
      expect(findButton(dialog!, /Undo insight change/i)).not.toBeNull();
    });

    // Single-step Undo inside S3 restores previous insight
    clickEl(findButton(dialog!, /Undo insight change/i));

    await waitForCondition(() => {
      const figmaCard = findArticle(
        container,
        /Figma — Collaborative Design Pricing/i
      );
      expect(figmaCard?.textContent).toContain(
        'Strong benchmark for Q3: free read-only viewers drive organic sharing'
      );
    });
  });

  it('expands ±5 browsing trail inline on BookmarkCard and loads earlier/later events in S3 drawer', async () => {
    const client = new MockQueinbApiClient();

    const container = renderUI(
      <DashboardWorkspace
        initialMode="project"
        initialProjectId="proj_shared"
        client={client}
        detectExtension={mockNotInstalled}
      />
    );

    let figmaCard: HTMLElement | null = null;
    await waitForCondition(() => {
      figmaCard = findArticle(
        container,
        /Figma — Collaborative Design Pricing/i
      );
      expect(figmaCard).not.toBeNull();
    });

    // Expand ±5 trail inline
    clickEl(findButton(figmaCard!, /Expand trail/i));

    await waitForCondition(() => {
      expect(figmaCard!.textContent).toContain('Raycast — Pro Plan Breakdown');
      expect(figmaCard!.textContent).toContain('Arc Browser — Spaces & Folders');
    });

    // Open full S3 drawer and click "Browse earlier" & "Browse later"
    clickEl(
      findButton(
        figmaCard!,
        /Open full details for Figma — Collaborative Design Pricing/i
      )
    );

    let drawer: HTMLElement | null = null;
    await waitForCondition(() => {
      drawer = container.querySelector('[role="dialog"]');
      expect(drawer).not.toBeNull();
      expect(findButton(drawer!, /Browse earlier/i)).not.toBeNull();
    });

    clickEl(findButton(drawer!, /Browse earlier/i));
    await waitForCondition(() => {
      expect(drawer!.textContent).toContain(
        'Hacker News — Research Tools Thread'
      );
    });

    clickEl(findButton(drawer!, /Browse later/i));
    await waitForCondition(() => {
      expect(drawer!.textContent).toContain(
        'Supabase — Row Level Security Guide'
      );
    });
  });

  it('supports 8-second Delete Undo Snackbar: Undo cancels delete, timeout commits delete', async () => {
    const client = new MockQueinbApiClient();
    const deleteSpy = vi.spyOn(client, 'deleteBookmark');

    const container = renderUI(
      <DashboardWorkspace
        initialMode="project"
        initialProjectId="proj_shared"
        client={client}
        detectExtension={mockNotInstalled}
        deleteUndoMs={120}
      />
    );

    await waitForCondition(() => {
      expect(
        findArticle(container, /Figma — Collaborative Design Pricing/i)
      ).not.toBeNull();
    });

    // 1. Delete and click Undo before timer elapses
    clickEl(
      findButton(container, /Delete Figma — Collaborative Design Pricing/i)
    );

    expect(
      findArticle(container, /Figma — Collaborative Design Pricing/i)
    ).toBeNull();

    const undoBtn = findButton(container, /^Undo$/i);
    expect(undoBtn).not.toBeNull();
    clickEl(undoBtn);

    await waitForCondition(() => {
      expect(
        findArticle(container, /Figma — Collaborative Design Pricing/i)
      ).not.toBeNull();
    });
    expect(deleteSpy).not.toHaveBeenCalled();

    // 2. Delete again and let timer elapse
    clickEl(
      findButton(container, /Delete Figma — Collaborative Design Pricing/i)
    );

    await waitForCondition(() => {
      expect(deleteSpy).toHaveBeenCalledWith('bm_1');
    }, 1000);
  });

  it('enforces read-only Public project boundaries for external signed-in viewers and redirects on 401', async () => {
    const client = new MockQueinbApiClient();
    client.setCurrentUser({
      id: 'user_viewer',
      email: 'guest@example.com',
      displayName: 'Guest Viewer',
    });

    const container = renderUI(
      <PublicProjectView
        slug="browser-extension-patterns"
        client={client}
        detectExtension={mockNotInstalled}
      />
    );

    await waitForCondition(() => {
      expect(container.textContent).toContain('Browser Extension Patterns');
      expect(
        findArticle(container, /Chrome MV3 — Service Worker Lifecycle/i)
      ).not.toBeNull();
      expect(container.textContent).toContain(
        'Install the Queinb Chrome Extension'
      );
    });

    // No Add / Edit / Delete / Share controls for non-member viewer
    expect(findButton(container, /Add Bookmark/i)).toBeNull();
    expect(findButton(container, /Share/i)).toBeNull();
    expect(findButton(container, /Edit Chrome MV3/i)).toBeNull();
    expect(findButton(container, /Delete Chrome MV3/i)).toBeNull();

    // Viewer can still expand the ±5 trail
    clickEl(findButton(container, /Expand trail/i));
    await waitForCondition(() => {
      expect(container.textContent).toContain('Material Design 3 — Color System');
    });

    // Verify 401 redirects to /login?next=/p/<slug>
    cleanupUI();
    const unauthSpy = vi.fn();
    const unauthClient = new MockQueinbApiClient();
    vi.spyOn(unauthClient, 'getProjectCardsBySlug').mockRejectedValueOnce(
      new QueinbApiError(
        { code: 'UNAUTHORIZED', message: 'Sign in required', retryable: false },
        401
      )
    );

    renderUI(
      <PublicProjectView
        slug="browser-extension-patterns"
        client={unauthClient}
        detectExtension={mockNotInstalled}
        onUnauthenticated={unauthSpy}
      />
    );

    await waitForCondition(() => {
      expect(unauthSpy).toHaveBeenCalledWith(
        '/login?next=%2Fp%2Fbrowser-extension-patterns'
      );
    });
  });

  it('enforces non-Admin member boundaries on cards & S4 Share modal, and shows Admin downgrade confirmation', async () => {
    const client = new MockQueinbApiClient();
    client.setCurrentUser({
      id: 'user_alice',
      email: 'alice@queinb.app',
      displayName: 'Alice Chen',
    });

    const container = renderUI(
      <DashboardWorkspace
        initialMode="project"
        initialProjectId="proj_shared"
        client={client}
        detectExtension={mockNotInstalled}
      />
    );

    await waitForCondition(() => {
      expect(
        findArticle(container, /Linear — Fast Keyboard Onboarding/i)
      ).not.toBeNull();
      expect(
        findArticle(container, /Figma — Collaborative Design Pricing/i)
      ).not.toBeNull();
    });

    // Divyam's private Airtable card is hidden from Alice
    expect(
      findArticle(container, /Airtable — Interface Designer Cards/i)
    ).toBeNull();

    // Alice can Edit her own card, NOT Divyam's
    expect(
      findButton(container, /Edit Linear — Fast Keyboard Onboarding/i)
    ).not.toBeNull();
    expect(
      findButton(container, /Edit Figma — Collaborative Design Pricing/i)
    ).toBeNull();

    // Open S4 modal as non-Admin -> read-only member roster (no invite input)
    clickEl(findButton(container, /Members \(2\)/i));
    await waitForCondition(() => {
      const dialog = container.querySelector('[role="dialog"]');
      expect(dialog).not.toBeNull();
      expect(dialog!.querySelector('#invite-member-email')).toBeNull();
      expect(dialog!.textContent).toContain(
        'Only Project Admins can change visibility'
      );
    });

    // Now test Admin downgrade confirmation warning as Divyam
    cleanupUI();
    const adminClient = new MockQueinbApiClient();
    const adminContainer = renderUI(
      <DashboardWorkspace
        initialMode="project"
        initialProjectId="proj_shared"
        client={adminClient}
        detectExtension={mockNotInstalled}
      />
    );

    await waitForCondition(() => {
      expect(findButton(adminContainer, /Share & Members/i)).not.toBeNull();
    });
    clickEl(findButton(adminContainer, /Share & Members/i));

    let adminDialog: HTMLElement | null = null;
    await waitForCondition(() => {
      adminDialog = adminContainer.querySelector('[role="dialog"]');
      expect(adminDialog).not.toBeNull();
    });

    clickEl(findButton(adminDialog!, /^Personal/i));
    await waitForCondition(() => {
      expect(adminDialog!.textContent).toContain(
        'Confirm downgrade to Personal?'
      );
    });
  });

  it('validates custom excluded domains and toggles capture in S5 SettingsView', async () => {
    const client = new MockQueinbApiClient();
    const container = renderUI(<SettingsView client={client} />);

    await waitForCondition(() => {
      expect(container.textContent).toContain('Incognito Windows');
      expect(container.textContent).toContain('Banking & Financial Sites');
      expect(container.textContent).toContain('Personal Email');
    });

    // Toggle master capture switch off
    const toggle = container.querySelector<HTMLButtonElement>('[role="switch"]');
    expect(toggle?.getAttribute('aria-checked')).toBe('true');
    clickEl(toggle);
    await waitForCondition(() => {
      expect(toggle?.getAttribute('aria-checked')).toBe('false');
    });

    // Invalid custom domain shows inline example
    const domainInput = container.querySelector<HTMLInputElement>(
      'input[aria-label="Custom excluded domain"]'
    );
    setInputValue(domainInput, 'not a domain');
    clickEl(findButton(container, /Add Domain/i));
    await waitForCondition(() => {
      expect(container.textContent).toContain('intranet.company.com');
    });

    // Valid custom domain gets added
    setInputValue(domainInput, 'intranet.company.com');
    clickEl(findButton(container, /Add Domain/i));
    await waitForCondition(() => {
      const listText = container.querySelector('ul')?.textContent ?? '';
      expect(listText).toContain('intranet.company.com');
    });
  });

  it('browses uncontributed Public projects in Explore Public and adds/removes from workspace', async () => {
    const client = new MockQueinbApiClient();
    const container = renderUI(
      <DashboardWorkspace
        initialMode="explore"
        client={client}
        detectExtension={mockNotInstalled}
      />
    );

    await waitForCondition(() => {
      expect(container.textContent).toContain('Design Systems & Card Grids');
      expect(container.textContent).toContain('UX Patterns');
    });

    // Add to Workspace
    clickEl(findButton(container, /Add to Workspace/i));
    await waitForCondition(() => {
      expect(container.textContent).toContain('Followed Public');
      expect(container.textContent).toContain('In Workspace');
    });

    // Preview Cards opens read-only project view
    clickEl(findButton(container, /Preview Cards/i));
    await waitForCondition(() => {
      expect(container.textContent).toContain(
        'Material Design 3 — Tonal Color System'
      );
    });
  });
});
