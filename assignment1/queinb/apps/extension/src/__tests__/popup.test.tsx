import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import '@testing-library/jest-dom/vitest';
import { MockQueinbApiClient } from '@queinb/contracts';
import { App, type PopupInitialState } from '../popup/App';

// Enable React 19 act() environment flag for jsdom tests
(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT =
  true;

let activeContainer: HTMLDivElement | null = null;
let activeRoot: Root | null = null;

async function renderApp(ui: React.ReactElement): Promise<HTMLDivElement> {
  const container = document.createElement('div');
  document.body.appendChild(container);
  const root = createRoot(container);
  activeContainer = container;
  activeRoot = root;
  await act(async () => {
    root.render(ui);
  });
  return container;
}

afterEach(async () => {
  if (activeRoot) {
    await act(async () => {
      activeRoot?.unmount();
    });
    activeRoot = null;
  }
  if (activeContainer) {
    activeContainer.remove();
    activeContainer = null;
  }
});

function setNativeInputValue(
  el: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement,
  value: string
): void {
  const proto =
    el instanceof HTMLSelectElement
      ? HTMLSelectElement.prototype
      : el instanceof HTMLTextAreaElement
        ? HTMLTextAreaElement.prototype
        : HTMLInputElement.prototype;
  const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;
  setter?.call(el, value);
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
}

function findButtonByText(container: HTMLElement, text: RegExp | string): HTMLButtonElement {
  const buttons = Array.from(container.querySelectorAll('button'));
  const match = buttons.find((b) => {
    const label = `${b.textContent ?? ''} ${b.getAttribute('aria-label') ?? ''}`;
    return typeof text === 'string' ? label.includes(text) : text.test(label);
  });
  if (!match) {
    throw new Error(`Button matching ${String(text)} not found`);
  }
  return match;
}

function createInitialState(
  overrides: Partial<PopupInitialState> = {}
): PopupInitialState {
  return {
    settings: {
      captureEnabled: true,
      customExcludedDomains: [],
      apiBaseUrl: 'http://localhost:3000',
      authToken: 'test-token',
      ftueDismissed: false,
      ...(overrides.settings ?? {}),
    },
    activeTab: {
      url: 'https://developer.chrome.com/docs/extensions/mv3',
      title: 'Chrome MV3 Overview',
      isIncognito: false,
      excluded: false,
      exclusionReason: null,
      domain: 'developer.chrome.com',
      ...(overrides.activeTab ?? {}),
    },
    initialHighlight: overrides.initialHighlight,
  };
}

describe('S1 Quick-Bookmark Popover', () => {
  it('shows FTUE welcome card, live status pill, capture toggle, and 1-click exclude domain', async () => {
    const mockClient = new MockQueinbApiClient({ seed: true });
    const onToggleCapture = vi.fn();
    const onExcludeDomain = vi.fn();

    const container = await renderApp(
      <App
        apiClient={mockClient}
        initialState={createInitialState()}
        onToggleCapture={onToggleCapture}
        onExcludeDomain={onExcludeDomain}
      />
    );

    // FTUE welcome card visible on first open
    expect(container.textContent).toContain('Welcome to Queinb');
    expect(container.textContent).toMatch(/Incognito, Banking, and Personal Email/i);

    // Live Capturing pill
    const statusPill = container.querySelector('[role="status"]');
    expect(statusPill).toHaveTextContent('Capturing');

    // Dismiss FTUE
    await act(async () => {
      findButtonByText(container, 'Got it').click();
    });
    expect(container.textContent).not.toContain('Welcome to Queinb');

    // Toggle Capture Off -> immediately updates pill to Capture Paused
    const captureSwitch = container.querySelector(
      '[role="switch"][aria-label="Toggle browsing capture"]'
    ) as HTMLButtonElement;
    await act(async () => {
      captureSwitch.click();
    });
    expect(onToggleCapture).toHaveBeenCalledWith(false);
    expect(container.querySelector('[role="status"]')).toHaveTextContent(
      'Capture Paused'
    );

    // Toggle back On and click "Exclude this domain"
    await act(async () => {
      captureSwitch.click();
    });
    await act(async () => {
      findButtonByText(container, /Exclude this domain/i).click();
    });
    expect(onExcludeDomain).toHaveBeenCalledWith('developer.chrome.com');
    expect(container.querySelector('[role="status"]')).toHaveTextContent(
      'Excluded (Custom Domain)'
    );
  });

  it('auto-defaults visibility to Private on Personal projects and Project-level on shared projects (UEP Section 8 #1)', async () => {
    const mockClient = new MockQueinbApiClient({ seed: true });

    const container = await renderApp(
      <App
        apiClient={mockClient}
        initialState={createInitialState({
          settings: {
            captureEnabled: true,
            customExcludedDomains: [],
            apiBaseUrl: 'http://localhost:3000',
            authToken: 'test-token',
            ftueDismissed: true,
          },
        })}
      />
    );

    const projectSelect = container.querySelector(
      '#queinb-project-select'
    ) as HTMLSelectElement;

    await vi.waitFor(() => {
      expect(projectSelect.value).toBe('proj_personal');
    });

    const radios = Array.from(
      container.querySelectorAll('[role="radio"]')
    ) as HTMLButtonElement[];
    const privateRadio = radios.find((r) => r.textContent?.includes('Private'))!;
    const projectLevelRadio = radios.find((r) =>
      r.textContent?.includes('Project-level')
    )!;

    expect(privateRadio).toHaveAttribute('aria-checked', 'true');
    expect(projectLevelRadio).toHaveAttribute('aria-checked', 'false');

    // Switch to shared project ('Q3 Pricing & Onboarding', visibility: 'private_group')
    await act(async () => {
      setNativeInputValue(projectSelect, 'proj_shared');
    });

    expect(projectLevelRadio).toHaveAttribute('aria-checked', 'true');
    expect(privateRadio).toHaveAttribute('aria-checked', 'false');

    // User can still manually override to Private
    await act(async () => {
      privateRadio.click();
    });
    expect(privateRadio).toHaveAttribute('aria-checked', 'true');
  });

  it('supports inline + Create new for Theme, Project, and Task and non-blocking Save Bookmark with pre-filled highlight', async () => {
    const mockClient = new MockQueinbApiClient({ seed: true });
    const onOpenUrl = vi.fn();

    const container = await renderApp(
      <App
        apiClient={mockClient}
        initialState={createInitialState({
          settings: {
            captureEnabled: true,
            customExcludedDomains: [],
            apiBaseUrl: 'http://localhost:3000',
            authToken: 'test-token',
            ftueDismissed: true,
          },
          initialHighlight: 'Service workers terminate when idle.',
        })}
        onOpenUrl={onOpenUrl}
      />
    );

    await vi.waitFor(() => {
      expect(container.querySelector('#queinb-theme-select')).not.toBeDisabled();
    });

    // User Insight pre-populated with highlight
    const insightInput = container.querySelector(
      '#queinb-user-insight'
    ) as HTMLTextAreaElement;
    expect(insightInput.value).toBe('Service workers terminate when idle.');

    // Inline create Theme
    const createButtons = () =>
      Array.from(container.querySelectorAll('button')).filter((b) =>
        /Create new/i.test(b.textContent ?? '')
      );

    await act(async () => {
      createButtons()[0].click();
    });
    const themeInput = container.querySelector(
      'input[aria-label="New theme name"]'
    ) as HTMLInputElement;
    await act(async () => {
      setNativeInputValue(themeInput, 'Design Systems');
    });
    await act(async () => {
      findButtonByText(container, 'Add').click();
    });

    await vi.waitFor(() => {
      expect(
        container.querySelector('input[aria-label="New theme name"]')
      ).toBeNull();
    });

    // Inline create Project under new Theme
    await act(async () => {
      createButtons()[1].click();
    });
    const projectInput = container.querySelector(
      'input[aria-label="New project name"]'
    ) as HTMLInputElement;
    await act(async () => {
      setNativeInputValue(projectInput, 'M3 Tokens');
    });
    await act(async () => {
      findButtonByText(container, 'Add').click();
    });

    await vi.waitFor(() => {
      expect(
        container.querySelector('input[aria-label="New project name"]')
      ).toBeNull();
    });

    // Inline create Task under new Project
    await act(async () => {
      createButtons()[2].click();
    });
    const taskInput = container.querySelector(
      'input[aria-label="New task name"]'
    ) as HTMLInputElement;
    await act(async () => {
      setNativeInputValue(taskInput, 'Color Audit');
    });
    await act(async () => {
      findButtonByText(container, 'Add').click();
    });

    await vi.waitFor(() => {
      expect(
        container.querySelector('input[aria-label="New task name"]')
      ).toBeNull();
    });

    // Save Bookmark (non-blocking)
    await act(async () => {
      findButtonByText(container, /Save Bookmark/i).click();
    });

    await vi.waitFor(() => {
      expect(container.textContent).toMatch(/Bookmark saved!/i);
    });

    // Verify Open Dashboard & Settings links
    await act(async () => {
      findButtonByText(container, /Open Dashboard/i).click();
    });
    expect(onOpenUrl).toHaveBeenCalledWith(
      expect.stringMatching(/^http:\/\/localhost:3000\/projects\/proj_/)
    );

    await act(async () => {
      findButtonByText(container, /Capture and Privacy Settings/i).click();
    });
    expect(onOpenUrl).toHaveBeenCalledWith('http://localhost:3000/settings');
  });

  it('preserves User Insight text and shows Retry Save banner on save failure', async () => {
    const mockClient = new MockQueinbApiClient({ seed: true });
    const onSaveBookmark = vi
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        queued: false,
        error: 'Offline: network unavailable',
        attachedBeforeCount: 0,
        anchorEventId: null,
      })
      .mockResolvedValueOnce({
        ok: true,
        queued: false,
        attachedBeforeCount: 3,
        anchorEventId: 'evt_1',
      });

    const container = await renderApp(
      <App
        apiClient={mockClient}
        initialState={createInitialState({
          settings: {
            captureEnabled: true,
            customExcludedDomains: [],
            apiBaseUrl: 'http://localhost:3000',
            authToken: 'test-token',
            ftueDismissed: true,
          },
        })}
        onSaveBookmark={onSaveBookmark}
      />
    );

    await vi.waitFor(() => {
      expect(
        (container.querySelector('#queinb-project-select') as HTMLSelectElement)
          .value
      ).toBe('proj_personal');
    });

    const insightInput = container.querySelector(
      '#queinb-user-insight'
    ) as HTMLTextAreaElement;
    await act(async () => {
      setNativeInputValue(insightInput, 'Important note that must not be lost');
    });

    await act(async () => {
      findButtonByText(container, /Save Bookmark/i).click();
    });

    await vi.waitFor(() => {
      expect(container.textContent).toMatch(/Offline: network unavailable/i);
    });
    expect(insightInput.value).toBe('Important note that must not be lost');

    // Retry Save succeeds
    await act(async () => {
      findButtonByText(container, /Retry Save/i).click();
    });
    await vi.waitFor(() => {
      expect(container.textContent).toMatch(
        /Bookmark saved! \(3 prior events linked\)/i
      );
    });
  });

  it('hides extension UI when unauthenticated, shows Sign in required, and opens dashboard login', async () => {
    const { QueinbApiError } = await import('@queinb/contracts');
    const mockClient = new MockQueinbApiClient({ seed: true });
    vi.spyOn(mockClient, 'getWorkspaces').mockRejectedValue(
      new QueinbApiError(
        { code: 'UNAUTHORIZED', message: 'Sign in required', retryable: false },
        401
      )
    );
    const onOpenUrl = vi.fn();

    const container = await renderApp(
      <App
        apiClient={mockClient}
        initialState={createInitialState()}
        onOpenUrl={onOpenUrl}
      />
    );

    await vi.waitFor(() => {
      expect(container.textContent).toContain('Sign in required');
    });
    expect(container.querySelector('#queinb-user-insight')).toBeNull();
    expect(container.querySelector('[role="switch"]')).toBeNull();

    await act(async () => {
      findButtonByText(container, /Sign in/i).click();
    });
    expect(onOpenUrl).toHaveBeenCalledWith('http://localhost:3000/login');
  });
});
