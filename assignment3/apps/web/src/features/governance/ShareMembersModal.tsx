"use client";

import React, { useEffect, useState } from "react";
import {
  Project,
  ProjectMember,
  ProjectRole,
  ProjectVisibility,
} from "@queinb/contracts";
import {
  AlertTriangle,
  Check,
  Copy,
  Globe,
  Link2,
  Lock,
  Shield,
  Trash2,
  User,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useHive } from "@/lib/hive-context";

export interface ShareMembersModalProps {
  project: Project;
  members: ProjectMember[];
  onClose: () => void;
  onProjectUpdated: (project: Project) => void;
  onMembersChanged: (members: ProjectMember[]) => void;
}

const VIS_RANK: Record<ProjectVisibility, number> = {
  personal: 0,
  private_group: 1,
  public: 2,
};

export function ShareMembersModal({
  project,
  members,
  onClose,
  onProjectUpdated,
  onMembersChanged,
}: ShareMembersModalProps) {
  const { client, refreshWorkspace, showToast } = useHive();
  const isAdmin = project.myRole === "admin";

  const [pendingDowngrade, setPendingDowngrade] = useState<ProjectVisibility | null>(null);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<ProjectRole>("member");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const publicUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/p/${project.slug}`
      : `http://localhost:3003/p/${project.slug}`;

  const applyVisibility = async (nextVis: ProjectVisibility) => {
    setError(null);
    try {
      const updated = await client.updateProjectSharing(project.id, nextVis);
      setPendingDowngrade(null);
      onProjectUpdated(updated);
      await refreshWorkspace();
      showToast({ message: `Updated project visibility to ${nextVis.replace("_", " ")}.` });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update sharing.");
    }
  };

  const handleSelectVisibility = (nextVis: ProjectVisibility) => {
    if (nextVis === project.visibility || !isAdmin) return;
    if (VIS_RANK[nextVis] < VIS_RANK[project.visibility]) {
      setPendingDowngrade(nextVis);
      return;
    }
    void applyVisibility(nextVis);
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    setError(null);
    try {
      const added = await client.inviteProjectMember(project.id, inviteEmail.trim(), inviteRole);
      onMembersChanged([...members, added]);
      setInviteEmail("");
      await refreshWorkspace();
      showToast({ message: `Invited ${added.displayName} (${added.role}).` });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to invite member.");
    }
  };

  const handleRoleChange = async (memberId: string, role: ProjectRole) => {
    setError(null);
    try {
      const updated = await client.updateProjectMemberRole(project.id, memberId, role);
      onMembersChanged(members.map((m) => (m.id === memberId ? updated : m)));
      showToast({ message: `Updated ${updated.displayName} to ${role}.` });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update role.");
    }
  };

  const handleRemove = async (member: ProjectMember) => {
    setError(null);
    try {
      await client.removeProjectMember(project.id, member.id);
      onMembersChanged(members.filter((m) => m.id !== member.id));
      await refreshWorkspace();
      showToast({ message: `Removed ${member.displayName} from hive.` });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to remove member.");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-surface-on/40 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-modal-title"
        className="w-full max-w-[540px] max-h-[90vh] overflow-y-auto rounded-lg bg-surface border border-outline-variant shadow-m3-3 p-6 space-y-5 text-surface-on"
      >
        <div className="flex items-start justify-between gap-4 border-b border-outline-variant pb-4">
          <div className="space-y-1">
            {isAdmin && (
              <span className="inline-flex items-center gap-1 rounded-xs bg-primary-container text-primary-on-container px-2 py-0.5 text-[11px] font-medium">
                <Shield className="w-3 h-3" /> Admin
              </span>
            )}
            <h2 id="share-modal-title" className="text-base font-semibold text-surface-on">
              Share &amp; Members — {project.name}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close sharing modal"
            onClick={onClose}
            className="rounded-sm p-1.5 text-surface-variant hover:bg-surface-low"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Visibility Tier Selector */}
        <div className="space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-surface-variant">
            Project Visibility
          </div>
          <div className="grid grid-cols-1 gap-2">
            {(
              [
                ["personal", "Personal", "Only you can open or contribute to this hive.", User],
                [
                  "private_group",
                  "Private (Email Groups)",
                  "Shared strictly with invited collaborators on the member roster.",
                  Users,
                ],
                [
                  "public",
                  "Public",
                  "Anyone with the /p/slug link can read Project-level cards; private tabs stay hidden.",
                  Globe,
                ],
              ] as const
            ).map(([val, label, desc, Icon]) => {
              const active = project.visibility === val;
              return (
                <button
                  key={val}
                  type="button"
                  disabled={!isAdmin}
                  onClick={() => handleSelectVisibility(val)}
                  className={`w-full text-left rounded-sm border p-3 flex items-start justify-between gap-3 transition-colors ${
                    active
                      ? "bg-primary-container/55 border-honey-hover"
                      : "bg-surface hover:bg-surface-low border-outline-variant"
                  } disabled:opacity-60`}
                >
                  <div className="flex items-start gap-2.5">
                    <Icon className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                    <div>
                      <div className="text-sm font-semibold text-surface-on">{label}</div>
                      <div className="text-xs text-surface-variant">{desc}</div>
                    </div>
                  </div>
                  {active && (
                    <span className="inline-flex items-center gap-1 rounded-pill bg-primary text-primary-on px-2 py-0.5 text-[11px] font-medium shrink-0">
                      <Check className="w-3 h-3" /> Active
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {pendingDowngrade && (
          <div
            role="alert"
            className="rounded-md bg-error-container text-error-on-container border border-error/40 p-4 space-y-3 text-xs"
          >
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Confirm Visibility Downgrade</p>
                <p className="mt-1">
                  Switching from <strong>{project.visibility}</strong> to{" "}
                  <strong>{pendingDowngrade}</strong> immediately revokes public or non-admin group access. Private cards remain untouched.
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => void applyVisibility(pendingDowngrade)}
                className="inline-flex items-center gap-1.5 rounded-sm bg-error text-error-on px-3 py-1.5 font-medium"
              >
                <Lock className="w-3.5 h-3.5" /> Confirm Downgrade
              </button>
              <button
                type="button"
                onClick={() => setPendingDowngrade(null)}
                className="rounded-sm border border-outline bg-surface text-surface-on px-3 py-1.5 font-medium"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {project.visibility === "public" && (
          <div className="flex items-center gap-2">
            <div className="flex-1 flex items-center gap-2 rounded-sm bg-surface-low border border-outline-variant px-3 py-2 overflow-hidden">
              <Link2 className="w-3.5 h-3.5 text-tertiary shrink-0" />
              <code className="font-mono text-xs text-surface-on truncate">{publicUrl}</code>
            </div>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(publicUrl);
                setCopied(true);
                showToast({ message: "Copied public read-only hive link." });
                setTimeout(() => setCopied(false), 2000);
              }}
              className="inline-flex items-center gap-1.5 shrink-0 rounded-sm border border-outline px-3 py-2 text-xs font-medium text-surface-on hover:bg-surface-low"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-secondary" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? "Copied" : "Copy Link"}</span>
            </button>
          </div>
        )}

        {isAdmin && (
          <form
            onSubmit={(e) => void handleInvite(e)}
            className="space-y-2 border-t border-outline-variant pt-4"
          >
            <div className="text-xs font-semibold uppercase tracking-wider text-surface-variant inline-flex items-center gap-1.5">
              <UserPlus className="h-3.5 w-3.5 text-primary" /> Invite Collaborator
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="email"
                required
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="teammate@hive.demo"
                className="flex-1 rounded-sm border border-outline bg-surface px-3 py-2 text-xs text-surface-on"
              />
              <select
                aria-label="Member role"
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value as ProjectRole)}
                className="rounded-sm border border-outline bg-surface px-2.5 py-2 text-xs text-surface-on"
              >
                <option value="member">Member</option>
                <option value="admin">Admin</option>
              </select>
              <button
                type="submit"
                className="rounded-sm bg-primary px-3.5 py-2 text-xs font-semibold text-primary-on"
              >
                Invite
              </button>
            </div>
          </form>
        )}

        {/* Roster */}
        <div className="space-y-2 border-t border-outline-variant pt-4">
          <div className="text-xs font-semibold uppercase tracking-wider text-surface-variant">
            Hive Roster ({members.length})
          </div>
          <ul className="divide-y divide-outline-variant rounded-sm border border-outline-variant bg-surface">
            {members.map((m) => (
              <li
                key={m.id}
                className="px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-pill bg-secondary-container text-secondary-on-container text-xs font-semibold">
                    {m.avatarInitials}
                  </span>
                  <div className="min-w-0">
                    <div className="font-semibold text-surface-on truncate">{m.displayName}</div>
                    <div className="font-mono text-[11px] text-surface-variant truncate">
                      {m.email}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {isAdmin ? (
                    <>
                      <select
                        aria-label={`Role for ${m.displayName}`}
                        value={m.role}
                        onChange={(e) => void handleRoleChange(m.id, e.target.value as ProjectRole)}
                        className="rounded-xs border border-outline-variant bg-surface-low px-2 py-1 text-xs text-surface-on"
                      >
                        <option value="admin">Admin</option>
                        <option value="member">Member</option>
                      </select>
                      <button
                        type="button"
                        aria-label={`Remove ${m.displayName}`}
                        onClick={() => void handleRemove(m)}
                        className="rounded-xs p-1 text-surface-variant hover:bg-error-container hover:text-error"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </>
                  ) : (
                    <span className="capitalize rounded-xs bg-surface-high px-2 py-0.5 text-[11px] font-medium text-surface-variant">
                      {m.role}
                    </span>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>

        {error && <p role="alert" className="text-xs text-error">{error}</p>}
      </div>
    </div>
  );
}
