'use client';

import React, { useEffect, useState } from 'react';
import { Chrome, Download, X } from 'lucide-react';
import { detectQueinbExtension } from '@queinb/contracts';

export interface ExtensionInstallBannerProps {
  /** Optional detector override for testing */
  detectExtension?: typeof detectQueinbExtension;
  /** Optional custom install URL */
  installUrl?: string;
  /** Compact variant for Public read-only view */
  contextLabel?: string;
}

export function ExtensionInstallBanner({
  detectExtension = detectQueinbExtension,
  installUrl = 'https://chromewebstore.google.com',
  contextLabel,
}: ExtensionInstallBannerProps) {
  const [checked, setChecked] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    let active = true;
    detectExtension(350)
      .then((res) => {
        if (!active) return;
        setInstalled(res.installed);
        setChecked(true);
      })
      .catch(() => {
        if (!active) return;
        setInstalled(false);
        setChecked(true);
      });
    return () => {
      active = false;
    };
  }, [detectExtension]);

  if (!checked || installed || dismissed) {
    return null;
  }

  return (
    <div
      role="region"
      aria-label="Install Queinb Chrome Extension"
      className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-md-outline-variant bg-md-primary-container px-4 py-3 text-md-on-primary-container"
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-md-surface-lowest text-md-primary border border-md-outline-variant">
          <Chrome className="h-4 w-4" aria-hidden="true" />
        </div>
        <div>
          <p className="text-[14px] font-semibold leading-[20px]">
            Install the Queinb Chrome Extension
          </p>
          <p className="text-[12px] leading-[18px] opacity-90">
            {contextLabel ??
              'Continuously capture ±5 browsing context and save bookmarks with User Insights in under 10 seconds without leaving your tab.'}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <a
          href={installUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-[8px] bg-md-primary px-3 py-1.5 text-[12px] font-medium text-md-on-primary transition-opacity hover:opacity-95"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Install Chrome Extension</span>
        </a>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss extension install prompt"
          className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-md-on-primary-container transition-colors hover:bg-md-surface-lowest/50"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
