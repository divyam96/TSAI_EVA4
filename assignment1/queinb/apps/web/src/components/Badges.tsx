'use client';

import React from 'react';
import {
  Globe,
  Layers,
  Lock,
  Mail,
  Pause,
  Shield,
  ShieldOff,
  User,
} from 'lucide-react';
import type {
  BookmarkVisibility,
  ProjectRole,
  ProjectVisibility,
} from '@queinb/contracts';

export function BookmarkVisibilityBadge({
  visibility,
  compact = false,
}: {
  visibility: BookmarkVisibility;
  compact?: boolean;
}) {
  if (visibility === 'project_level') {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-[8px] bg-md-primary-container text-md-on-primary-container font-medium ${
          compact ? 'px-2 py-0.5 text-[11px] leading-[14px]' : 'px-2.5 py-1 text-[12px] leading-[16px]'
        }`}
        aria-label="Visibility: Project-level"
      >
        <Layers className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>Project-level</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-[8px] bg-md-surface-high text-md-on-surface-variant font-medium ${
        compact ? 'px-2 py-0.5 text-[11px] leading-[14px]' : 'px-2.5 py-1 text-[12px] leading-[16px]'
      }`}
      aria-label="Visibility: Private"
    >
      <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>Private</span>
    </span>
  );
}

export function ProjectVisibilityBadge({
  visibility,
  compact = false,
}: {
  visibility: ProjectVisibility;
  compact?: boolean;
}) {
  const sizeClass = compact
    ? 'px-1.5 py-0.5 text-[11px] leading-[14px]'
    : 'px-2.5 py-1 text-[12px] leading-[16px]';

  if (visibility === 'public') {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-[8px] bg-md-tertiary-container text-md-on-tertiary-container font-medium ${sizeClass}`}
        aria-label="Project visibility: Public (Read-Only)"
      >
        <Globe className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>{compact ? 'Public' : 'Public (Read-Only)'}</span>
      </span>
    );
  }

  if (visibility === 'private_group') {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-[8px] bg-md-secondary-container text-md-on-secondary-container font-medium ${sizeClass}`}
        aria-label="Project visibility: Email Group"
      >
        <Mail className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>Email Group</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-[8px] bg-md-surface-high text-md-on-surface-variant font-medium ${sizeClass}`}
      aria-label="Project visibility: Personal"
    >
      <User className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>Personal</span>
    </span>
  );
}

export function RoleBadge({ role }: { role: ProjectRole }) {
  if (role === 'admin') {
    return (
      <span
        className="inline-flex items-center gap-1 rounded-[4px] bg-md-primary-container px-1.5 py-0.5 text-[11px] font-medium leading-[14px] text-md-on-primary-container"
        aria-label="Role: Project Admin"
      >
        <Shield className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>Admin</span>
      </span>
    );
  }
  return (
    <span
      className="inline-flex items-center gap-1 rounded-[4px] bg-md-surface-high px-1.5 py-0.5 text-[11px] font-medium leading-[14px] text-md-on-surface-variant"
      aria-label="Role: Member"
    >
      <span>Member</span>
    </span>
  );
}

export function CaptureStatusBadge({
  state,
}: {
  state: 'capturing' | 'paused' | 'excluded';
}) {
  if (state === 'capturing') {
    return (
      <span
        className="inline-flex items-center gap-1.5 rounded-full bg-md-secondary-container px-3 py-1 text-[12px] font-medium text-md-on-secondary-container"
        aria-label="Capture status: Capturing"
      >
        <span className="h-2 w-2 rounded-full bg-accent-emerald" aria-hidden="true" />
        <span>Capturing</span>
      </span>
    );
  }

  if (state === 'excluded') {
    return (
      <span
        className="inline-flex items-center gap-1.5 rounded-full bg-md-primary-container px-3 py-1 text-[12px] font-medium text-md-on-primary-container"
        aria-label="Capture status: Excluded"
      >
        <ShieldOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Excluded</span>
      </span>
    );
  }

  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full bg-md-surface-high px-3 py-1 text-[12px] font-medium text-md-on-surface-variant"
      aria-label="Capture status: Capture Paused"
    >
      <Pause className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>Capture Paused</span>
    </span>
  );
}
