'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  Globe,
  Mail,
  Shield,
  Trash2,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import type {
  Project,
  ProjectMember,
  ProjectRole,
  ProjectVisibility,
  QueinbApiClient,
} from '@queinb/contracts';
import { useQueinbClient } from '@/lib/client/api-client';
import { ProjectVisibilityBadge, RoleBadge } from './Badges';

export interface ShareProjectModalProps {
  open: boolean;
  project: Project;
  members: ProjectMember[];
  isAdmin: boolean;
  client?: QueinbApiClient;
  onClose: () => void;
  onProjectUpdated: (project: Project) => void;
  onMembersUpdated: (members: ProjectMember[]) => void;
}

const VISIBILITY_OPTIONS: Array<{
  value: ProjectVisibility;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    value: 'personal',
    label: 'Personal',
    description: 'Only visible to you. Default for all new Projects.',
    icon: User,
  },
  {
    value: 'private_group',
    label: 'Private (Email Groups)',
    description: 'Shared with invited email members who can view and contribute.',
    icon: Mail,
  },
  {
    value: 'public',
    label: 'Public',
    description: 'Anyone signed in can view read-only; only added members can contribute.',
    icon: Globe,
  },
];

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ShareProjectModal({
  open,
  project,
  members,
  isAdmin,
  client: clientProp,
  onClose,
  onProjectUpdated,
  onMembersUpdated,
}: ShareProjectModalProps) {
  const client = useQueinbClient(clientProp);
  const [updatingVisibility, setUpdatingVisibility] = useState(false);
  const [pendingDowngrade, setPendingDowngrade] = useState(false);
  const [visibilityError, setVisibilityError] = useState<string | null>(null);

  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<ProjectRole>('member');
  const [inviting, setInviting] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);

  const [busyMemberId, setBusyMemberId] = useState<string | null>(null);
  const [memberError, setMemberError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) return;
    setPendingDowngrade(false);
    setVisibilityError(null);
    setInviteError(null);
    setMemberError(null);

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const otherMembersCount = members.filter(
    (m) => m.userId !== project.createdBy
  ).length;

  const shareUrl =
    typeof window !== 'undefined'
      ? project.visibility === 'public'
        ? `${window.location.origin}/p/${project.slug}`
        : `${window.location.origin}/projects/${project.id}`
      : project.visibility === 'public'
      ? `/p/${project.slug}`
      : `/projects/${project.id}`;

  async function applyVisibility(next: ProjectVisibility) {
    setUpdatingVisibility(true);
    setVisibilityError(null);
    try {
      const updated = await client.updateProjectSharing(project.id, next);
      onProjectUpdated(updated);
      setPendingDowngrade(false);
    } catch (err) {
      setVisibilityError(
        err instanceof Error ? err.message : 'Unable to update visibility'
      );
    } finally {
      setUpdatingVisibility(false);
    }
  }

  function handleSelectVisibility(next: ProjectVisibility) {
    if (!isAdmin || next === project.visibility || updatingVisibility) return;
    if (
      next === 'personal' &&
      (project.visibility === 'public' || project.visibility === 'private_group')
    ) {
      setPendingDowngrade(true);
      return;
    }
    setPendingDowngrade(false);
    void applyVisibility(next);
  }

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    if (!isAdmin) return;
    const trimmed = inviteEmail.trim();
    if (!EMAIL_RE.test(trimmed)) {
      setInviteError(`"${trimmed || 'empty'}" is not a valid email address.`);
      return;
    }
    setInviting(true);
    setInviteError(null);
    try {
      const added = await client.addProjectMember(project.id, {
        email: trimmed,
        role: inviteRole,
      });
      const exists = members.some((m) => m.id === added.id);
      if (!exists) {
        onMembersUpdated([...members, added]);
      }
      setInviteEmail('');
      setInviteRole('member');
    } catch (err) {
      setInviteError(
        err instanceof Error ? err.message : 'Unable to invite member'
      );
    } finally {
      setInviting(false);
    }
  }

  async function handleToggleRole(member: ProjectMember) {
    if (!isAdmin) return;
    const nextRole: ProjectRole = member.role === 'admin' ? 'member' : 'admin';
    setBusyMemberId(member.id);
    setMemberError(null);
    try {
      const updated = await client.updateProjectMemberRole(
        project.id,
        member.id,
        nextRole
      );
      onMembersUpdated(
        members.map((m) => (m.id === member.id ? updated : m))
      );
    } catch (err) {
      setMemberError(
        err instanceof Error ? err.message : 'Unable to update member role'
      );
    } finally {
      setBusyMemberId(null);
    }
  }

  async function handleRemoveMember(member: ProjectMember) {
    if (!isAdmin) return;
    setBusyMemberId(member.id);
    setMemberError(null);
    try {
      await client.removeProjectMember(project.id, member.id);
      onMembersUpdated(members.filter((m) => m.id !== member.id));
    } catch (err) {
      setMemberError(
        err instanceof Error ? err.message : 'Unable to remove member'
      );
    } finally {
      setBusyMemberId(null);
    }
  }

  async function handleCopyLink() {
    try {
      await navigator.clipboard?.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback: ignore clipboard unavailability in headless environments
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Share and members for ${project.name}`}
    >
      {/* M3 Scrim */}
      <div
        className="fixed inset-0 bg-[#17191E]/35"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* M3 Basic Dialog */}
      <div className="relative z-10 w-full max-w-[540px] max-h-[90vh] overflow-y-auto rounded-[16px] border border-md-outline-variant bg-md-surface p-6 shadow-[0_12px_32px_rgba(23,25,30,0.12)]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-[18px] font-semibold text-md-on-surface">
              Share &amp; Members
            </h2>
            <div className="mt-1 flex items-center gap-2">
              <span className="text-[13px] text-md-on-surface-variant">
                {project.name}
              </span>
              <ProjectVisibilityBadge visibility={project.visibility} compact />
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share modal"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] text-md-on-surface-variant hover:bg-md-surface-container hover:text-md-on-surface"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Visibility Section */}
        <div className="mt-5">
          <h3 className="text-[13px] font-semibold text-md-on-surface">
            Project Access Level
          </h3>

          {isAdmin ? (
            <div className="mt-2.5 space-y-2">
              {VISIBILITY_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = project.visibility === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={updatingVisibility}
                    onClick={() => handleSelectVisibility(opt.value)}
                    aria-pressed={active}
                    className={`flex w-full items-start gap-3 rounded-[10px] border p-3 text-left transition-colors ${
                      active
                        ? 'border-md-primary bg-md-primary-container/50'
                        : 'border-md-outline-variant bg-md-surface-lowest hover:bg-md-surface-low'
                    }`}
                  >
                    <Icon
                      className={`mt-0.5 h-4 w-4 shrink-0 ${
                        active ? 'text-md-primary' : 'text-md-on-surface-variant'
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] font-semibold text-md-on-surface">
                        {opt.label}
                      </p>
                      <p className="text-[12px] text-md-on-surface-variant">
                        {opt.description}
                      </p>
                    </div>
                  </button>
                );
              })}

              {/* Downgrade Confirmation Warning */}
              {pendingDowngrade && (
                <div
                  role="alert"
                  className="mt-3 rounded-[10px] border border-md-error/30 bg-md-error-container p-3.5 text-md-on-error-container"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle
                      className="mt-0.5 h-4 w-4 shrink-0 text-md-error"
                      aria-hidden="true"
                    />
                    <div className="flex-1 text-[12px] leading-[18px]">
                      <p className="font-semibold">
                        Confirm downgrade to Personal?
                      </p>
                      <p className="mt-0.5">
                        {project.visibility === 'public'
                          ? `External Public link viewers and ${otherMembersCount} invited member(s) will immediately lose access to this Project.`
                          : `${otherMembersCount} invited member(s) will immediately lose access to this Project.`}
                      </p>
                      <div className="mt-3 flex items-center gap-2">
                        <button
                          type="button"
                          disabled={updatingVisibility}
                          onClick={() => void applyVisibility('personal')}
                          className="rounded-[8px] bg-md-error px-3 py-1.5 text-[12px] font-medium text-md-on-error"
                        >
                          {updatingVisibility
                            ? 'Updating…'
                            : 'Confirm downgrade to Personal'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDowngrade(false)}
                          className="rounded-[8px] border border-md-outline bg-md-surface-lowest px-3 py-1.5 text-[12px] font-medium text-md-on-surface"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {visibilityError && (
                <p role="alert" className="text-[12px] text-md-error">
                  {visibilityError}
                </p>
              )}
            </div>
          ) : (
            <p className="mt-1.5 rounded-[8px] bg-md-surface-low px-3 py-2 text-[12px] text-md-on-surface-variant">
              Only Project Admins can change visibility or manage members. Private bookmark entries remain visible only to their creator.
            </p>
          )}
        </div>

        {/* Copy Share URL (for shared/public projects) */}
        {project.visibility !== 'personal' && (
          <div className="mt-4 rounded-[10px] border border-md-outline-variant bg-md-surface-low p-3">
            <p className="mb-1.5 text-[12px] font-medium text-md-on-surface-variant">
              {project.visibility === 'public'
                ? 'Public Read-Only Link (requires sign-in)'
                : 'Shared Project Link'}
            </p>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={shareUrl}
                aria-label="Share URL"
                className="h-8 flex-1 rounded-[6px] border border-md-outline-variant bg-md-surface-lowest px-2.5 font-mono text-[11px] text-md-on-surface"
              />
              <button
                type="button"
                onClick={() => void handleCopyLink()}
                className="inline-flex h-8 items-center gap-1 rounded-[6px] border border-md-outline bg-md-surface-lowest px-2.5 text-[12px] font-medium text-md-on-surface hover:bg-md-surface-container"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-md-secondary" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copy link</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Admin Invite Form */}
        {isAdmin && (
          <form onSubmit={handleInvite} className="mt-5">
            <label
              htmlFor="invite-member-email"
              className="block text-[13px] font-semibold text-md-on-surface"
            >
              Invite Member by Email
            </label>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <input
                id="invite-member-email"
                type="email"
                value={inviteEmail}
                onChange={(e) => {
                  setInviteEmail(e.target.value);
                  if (inviteError) setInviteError(null);
                }}
                placeholder="teammate@company.com"
                className="h-9 min-w-[200px] flex-1 rounded-[8px] border border-md-outline-variant bg-md-surface-lowest px-3 text-[13px] text-md-on-surface placeholder:text-md-on-surface-variant focus:border-md-primary"
              />
              <select
                aria-label="Invited member role"
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value as ProjectRole)}
                className="h-9 rounded-[8px] border border-md-outline-variant bg-md-surface-lowest px-2.5 text-[12px] text-md-on-surface"
              >
                <option value="member">Member</option>
                <option value="admin">Admin</option>
              </select>
              <button
                type="submit"
                disabled={inviting}
                className="inline-flex h-9 items-center gap-1.5 rounded-[8px] bg-md-primary px-3.5 text-[12px] font-medium text-md-on-primary hover:opacity-95 disabled:opacity-50"
              >
                <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{inviting ? 'Inviting…' : 'Invite'}</span>
              </button>
            </div>
            {inviteError && (
              <p role="alert" className="mt-1.5 text-[12px] text-md-error">
                {inviteError}
              </p>
            )}
          </form>
        )}

        {/* Member Roster */}
        <div className="mt-5">
          <h3 className="text-[13px] font-semibold text-md-on-surface">
            Members ({members.length})
          </h3>
          {memberError && (
            <p role="alert" className="mt-1.5 text-[12px] text-md-error">
              {memberError}
            </p>
          )}
          <ul className="mt-2 divide-y divide-md-outline-variant rounded-[10px] border border-md-outline-variant bg-md-surface-lowest">
            {members.map((member) => {
              const isCreator = member.userId === project.createdBy;
              const isBusy = busyMemberId === member.id;
              return (
                <li
                  key={member.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-[13px] font-medium text-md-on-surface">
                        {member.displayName ?? member.email}
                      </span>
                      <RoleBadge role={member.role} />
                      {isCreator && (
                        <span className="text-[11px] text-md-on-surface-variant">
                          (Creator)
                        </span>
                      )}
                    </div>
                    <p className="truncate font-mono text-[11px] text-md-on-surface-variant">
                      {member.email}
                    </p>
                  </div>

                  {isAdmin && !isCreator && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleToggleRole(member)}
                        className="inline-flex items-center gap-1 rounded-[6px] border border-md-outline-variant px-2 py-1 text-[11px] font-medium text-md-on-surface-variant hover:bg-md-surface-container hover:text-md-on-surface disabled:opacity-40"
                      >
                        <Shield className="h-3 w-3" aria-hidden="true" />
                        <span>
                          {member.role === 'admin' ? 'Demote' : 'Make Admin'}
                        </span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleRemoveMember(member)}
                        aria-label={`Remove ${member.email}`}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] text-md-on-surface-variant hover:bg-md-error-container hover:text-md-error disabled:opacity-40"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}
