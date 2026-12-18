"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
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
  Eye,
  Globe,
  Link2,
  Lock,
  Mail,
  Shield,
  Trash2,
  User,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useHive } from "@/lib/hive-context";

const VISIBILITY_OPTIONS: Array<{
  value: ProjectVisibility;
  label: string;
  badgeLabel: string;
  description: string;
  pillClassName: string;
  Icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
}> = [
  {
    value: "personal",
    label: "Personal",
    badgeLabel: "Personal",
    description: "Only you can open or contribute to this hive.",
    pillClassName: "bg-surface-high text-surface-variant",
    Icon: User,
  },
  {
    value: "private_group",
    label: "Private (Email Groups)",
    badgeLabel: "Email Group",
    description: "Shared strictly with invited collaborators on the member roster.",
    pillClassName: "bg-secondary-container text-secondary-on-container",
    Icon: Users,
  },
  {
    value: "public",
    label: "Public",
    badgeLabel: "Public (Read-Only)",
    description: "Anyone with the public link can read Project-level cards; only added members contribute.",
    pillClassName: "bg-tertiary-container text-tertiary-on-container",
    Icon: Globe,
  },
];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ShareMembersModal({
  project,
  open,
  onClose,
  onProjectUpdated,
}: {
  project: Project;
  open: boolean;
  onClose: () => void;
  onProjectUpdated: (updated: Project) => void;
}) {
  const { client, workspace, refreshWorkspace, showToast } = useHive();

  const [currentProject, setCurrentProject] = useState<Project>(project);
  const [members, setMembers] = useState<ProjectMember[]>([]);
  const [loadingMembers, setLoadingMembers] = useState<boolean>(false);
  const [rosterError, setRosterError] = useState<string | null>(null);

  const [pendingDowngrade, setPendingDowngrade] = useState<boolean>(false);
  const [savingVisibility, setSavingVisibility] = useState<boolean>(false);

  const [inviteEmail, setInviteEmail] = useState<string>("");
  const [inviteRole, setInviteRole] = useState<ProjectRole>("member");
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [inviting, setInviting] = useState<boolean>(false);

  const [busyMemberId, setBusyMemberId] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);

  useEffect(() => {
    setCurrentProject(project);
    setPendingDowngrade(false);
    setInviteError(null);
  }, [project]);

  const isAdmin = useMemo(() => {
    if (currentProject.myRole !== undefined) {
      return currentProject.myRole === "admin";
    }
    const activeUserId = workspace?.currentUser.id ?? client.getCurrentUserId();
    return currentProject.createdBy === activeUserId;
  }, [client, currentProject.createdBy, currentProject.myRole, workspace?.currentUser.id]);

  // Close on Escape key
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onClose]);

  // Load member roster when dialog opens
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoadingMembers(true);
    setRosterError(null);
    setPendingDowngrade(false);
    setCopiedLink(false);

    client
      .getProjectMembers(project.id)
      .then((list) => {
        if (!cancelled) {
          setMembers(list);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setRosterError(
            err instanceof Error ? err.message : "Failed to load hive members."
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingMembers(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [client, open, project.id]);

  const impactedCollaboratorCount = useMemo(() => {
    if (members.length > 0) {
      return members.filter((m) => m.userId !== currentProject.createdBy).length;
    }
    return Math.max(0, currentProject.memberCount - 1);
  }, [currentProject.createdBy, currentProject.memberCount, members]);

  const sharePath = useMemo(() => {
    if (currentProject.visibility === "public") {
      return `/p/${currentProject.slug}`;
    }
    if (currentProject.visibility === "private_group") {
      return `/projects/${currentProject.id}`;
    }
    return null;
  }, [currentProject.id, currentProject.slug, currentProject.visibility]);

  const fullShareUrl = useMemo(() => {
    if (!sharePath) return "";
    const origin =
      typeof window !== "undefined" && window.location?.origin
        ? window.location.origin
        : "https://queinb.hive";
    return `${origin}${sharePath}`;
  }, [sharePath]);

  const commitVisibilityChange = useCallback(
    async (targetVisibility: ProjectVisibility) => {
      setSavingVisibility(true);
      try {
        const updated = await client.updateProjectSharing(currentProject.id, targetVisibility);
        setCurrentProject(updated);
        setPendingDowngrade(false);
        onProjectUpdated(updated);
        void refreshWorkspace();
        showToast({
          message: `Project visibility updated to ${
            VISIBILITY_OPTIONS.find((o) => o.value === targetVisibility)?.label ??
            targetVisibility
          }.`,
        });
      } catch (err) {
        showToast({
          message:
            err instanceof Error ? err.message : "Couldn't update project visibility.",
        });
      } finally {
        setSavingVisibility(false);
      }
    },
    [client, currentProject.id, onProjectUpdated, refreshWorkspace, showToast]
  );

  const handleSelectVisibility = (target: ProjectVisibility) => {
    if (!isAdmin || savingVisibility) return;
    if (target === currentProject.visibility) {
      setPendingDowngrade(false);
      return;
    }

    // Destructive downgrade safeguard: private_group or public -> personal
    if (
      target === "personal" &&
      (currentProject.visibility === "private_group" ||
        currentProject.visibility === "public")
    ) {
      setPendingDowngrade(true);
      return;
    }

    setPendingDowngrade(false);
    void commitVisibilityChange(target);
  };

  const handleCopyShareLink = async () => {
    if (!fullShareUrl) return;
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(fullShareUrl);
      }
      setCopiedLink(true);
      showToast({ message: "Share link copied to clipboard." });
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      setCopiedLink(true);
      showToast({ message: `Share link ready: ${sharePath}` });
    }
  };

  const handleInviteSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!isAdmin) return;

    const trimmed = inviteEmail.trim();
    if (!trimmed || !EMAIL_PATTERN.test(trimmed)) {
      setInviteError(
        "Please enter a valid collaborator email address (e.g., maya@hive.research)."
      );
      return;
    }

    const duplicate = members.some(
      (m) => m.email.toLowerCase() === trimmed.toLowerCase()
    );
    if (duplicate) {
      setInviteError(`${trimmed} is already a member of this Project hive.`);
      return;
    }

    setInviting(true);
    setInviteError(null);
    try {
      const added = await client.inviteProjectMember(
        currentProject.id,
        trimmed,
        inviteRole
      );
      const nextMembers = [...members, added];
      setMembers(nextMembers);
      setInviteEmail("");
      setInviteRole("member");

      const updatedProject: Project = {
        ...currentProject,
        memberCount: Math.max(1, nextMembers.length),
      };
      setCurrentProject(updatedProject);
      onProjectUpdated(updatedProject);
      void refreshWorkspace();
      showToast({
        message: `Invited ${added.displayName} (${added.email}) as ${
          added.role === "admin" ? "Admin" : "Member"
        }.`,
      });
    } catch (err) {
      // Preserve existing roster and typed email on error!
      setInviteError(
        err instanceof Error ? err.message : "Unable to invite collaborator."
      );
    } finally {
      setInviting(false);
    }
  };

  const handleToggleMemberRole = async (member: ProjectMember) => {
    if (!isAdmin || member.userId === currentProject.createdBy) return;
    const nextRole: ProjectRole = member.role === "admin" ? "member" : "admin";
    setBusyMemberId(member.id);
    try {
      const updatedMember = await client.updateProjectMemberRole(
        currentProject.id,
        member.id,
        nextRole
      );
      setMembers((prev) =>
        prev.map((m) => (m.id === member.id ? updatedMember : m))
      );
      showToast({
        message: `${member.displayName} is now ${
          nextRole === "admin" ? "a Project Admin" : "a Project Member"
        }.`,
      });
    } catch (err) {
      showToast({
        message: err instanceof Error ? err.message : "Couldn't update member role.",
      });
    } finally {
      setBusyMemberId(null);
    }
  };

  const handleRemoveMember = async (member: ProjectMember) => {
    if (!isAdmin || member.userId === currentProject.createdBy) return;
    setBusyMemberId(member.id);
    try {
      await client.removeProjectMember(currentProject.id, member.id);
      const nextMembers = members.filter((m) => m.id !== member.id);
      setMembers(nextMembers);
      const updatedProject: Project = {
        ...currentProject,
        memberCount: Math.max(1, nextMembers.length),
      };
      setCurrentProject(updatedProject);
      onProjectUpdated(updatedProject);
      void refreshWorkspace();
      showToast({
        message: `Removed ${member.displayName} from ${currentProject.name}.`,
      });
    } catch (err) {
      showToast({
        message: err instanceof Error ? err.message : "Couldn't remove member.",
      });
    } finally {
      setBusyMemberId(null);
    }
  };

  if (!open) return null;

  const activeVisibilityMeta =
    VISIBILITY_OPTIONS.find((opt) => opt.value === currentProject.visibility) ??
    VISIBILITY_OPTIONS[0];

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
        aria-labelledby="share-members-dialog-title"
        className="w-full max-w-[540px] max-h-[90vh] overflow-y-auto rounded-lg bg-surface border border-outline-variant shadow-m3-3 p-6 space-y-5 text-surface-on"
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 border-b border-outline-variant pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 rounded-pill px-2.5 py-0.5 text-xs font-medium ${activeVisibilityMeta.pillClassName}`}
              >
                <activeVisibilityMeta.Icon className="w-3.5 h-3.5" aria-hidden={true} />
                <span>{activeVisibilityMeta.badgeLabel}</span>
              </span>
              {isAdmin ? (
                <span className="inline-flex items-center gap-1 rounded-xs bg-primary-container text-primary-on-container px-2 py-0.5 text-[11px] font-medium">
                  <Shield className="w-3 h-3" aria-hidden="true" />
                  <span>Admin</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-xs bg-surface-container text-surface-variant px-2 py-0.5 text-[11px] font-medium">
                  <Eye className="w-3 h-3" aria-hidden="true" />
                  <span>Read-only roster</span>
                </span>
              )}
            </div>
            <h2
              id="share-members-dialog-title"
              className="text-base font-semibold text-surface-on"
            >
              Share &amp; Members — {currentProject.name}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Share and Members dialog"
            className="rounded-sm p-1.5 text-surface-variant hover:bg-surface-low transition-colors"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Visibility Governance Section */}
        <section aria-label="Project visibility" className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-surface-variant">
              Project Visibility
            </h3>
            <span className="text-xs text-surface-variant">
              Private bookmarks always remain creator-only
            </span>
          </div>

          {isAdmin ? (
            <div className="grid grid-cols-1 gap-2">
              {VISIBILITY_OPTIONS.map((option) => {
                const isSelected = currentProject.visibility === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    disabled={savingVisibility}
                    aria-pressed={isSelected}
                    onClick={() => handleSelectVisibility(option.value)}
                    className={`w-full text-left rounded-sm border p-3 flex items-start justify-between gap-3 transition-colors ${
                      isSelected
                        ? "bg-primary-container/55 border-honey-hover"
                        : "bg-surface hover:bg-surface-low border-outline-variant"
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      <option.Icon
                        className="w-4 h-4 text-primary shrink-0 mt-0.5"
                        aria-hidden={true}
                      />
                      <div className="space-y-0.5">
                        <span className="block text-sm font-semibold text-surface-on">
                          {option.label}
                        </span>
                        <span className="block text-xs text-surface-variant">
                          {option.description}
                        </span>
                      </div>
                    </div>
                    {isSelected && (
                      <span className="inline-flex items-center gap-1 rounded-pill bg-primary text-primary-on px-2 py-0.5 text-[11px] font-medium shrink-0">
                        <Check className="w-3 h-3" aria-hidden="true" />
                        <span>Active</span>
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="rounded-sm bg-surface-low border border-outline-variant p-3.5 space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-surface-on">
                <activeVisibilityMeta.Icon className="w-4 h-4 text-primary" aria-hidden={true} />
                <span>{activeVisibilityMeta.label}</span>
              </div>
              <p className="text-xs text-surface-variant leading-relaxed">
                {activeVisibilityMeta.description} Only Project Admins can change hive visibility or invite/remove members.
              </p>
            </div>
          )}

          {/* Destructive Downgrade Confirmation Banner */}
          {isAdmin && pendingDowngrade && (
            <div
              role="alert"
              className="rounded-md bg-error-container text-error-on-container border border-error/40 p-4 space-y-3"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-1 text-xs leading-relaxed">
                  <p className="font-semibold">
                    Downgrade shared hive to Personal?
                  </p>
                  <p>
                    {impactedCollaboratorCount > 0
                      ? `${impactedCollaboratorCount} invited ${
                          impactedCollaboratorCount === 1 ? "member" : "members"
                        }${
                          currentProject.visibility === "public"
                            ? " and all public read-only viewers"
                            : ""
                        } will immediately lose access to this Project hive and its Catch-Up Brief.`
                      : currentProject.visibility === "public"
                        ? "All public link viewers (and 0 invited collaborators) will immediately lose read-only access to this Project hive."
                        : "0 other invited members are currently on the roster, and all shared invite links will stop working immediately."}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={savingVisibility}
                  onClick={() => void commitVisibilityChange("personal")}
                  className="inline-flex items-center gap-1.5 rounded-sm bg-error text-error-on px-3 py-1.5 text-xs font-medium disabled:opacity-50"
                >
                  <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Confirm Downgrade to Personal</span>
                </button>
                <button
                  type="button"
                  disabled={savingVisibility}
                  onClick={() => setPendingDowngrade(false)}
                  className="inline-flex items-center rounded-sm border border-outline bg-surface text-surface-on px-3 py-1.5 text-xs font-medium"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Copyable Share Link Box */}
        <section aria-label="Project share link" className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-surface-variant">
            Share Link
          </h3>
          {sharePath ? (
            <div className="flex items-center gap-2">
              <div className="flex-1 flex items-center gap-2 rounded-sm bg-surface-low border border-outline-variant px-3 py-2 overflow-hidden">
                <Link2 className="w-3.5 h-3.5 text-tertiary shrink-0" aria-hidden="true" />
                <code className="font-mono text-xs text-surface-on truncate">
                  {sharePath}
                </code>
              </div>
              <button
                type="button"
                onClick={() => void handleCopyShareLink()}
                className="inline-flex items-center gap-1.5 shrink-0 rounded-sm border border-outline px-3 py-2 text-xs font-medium text-surface-on hover:bg-surface-low transition-colors"
              >
                {copiedLink ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-secondary" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Copy Link</span>
                  </>
                )}
              </button>
            </div>
          ) : (
            <div className="rounded-sm bg-surface-low border border-outline-variant px-3 py-2.5 flex items-center gap-2 text-xs text-surface-variant">
              <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                Share links are disabled while this Project is set to Personal. Switch to Private (Email Groups) or Public to share.
              </span>
            </div>
          )}
        </section>

        {/* Email Invite Form (Admins Only) */}
        {isAdmin && (
          <section aria-label="Invite collaborator" className="space-y-2.5 border-t border-outline-variant pt-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-surface-variant">
              Invite Collaborator by Email
            </h3>
            <form onSubmit={(e) => void handleInviteSubmit(e)} noValidate className="space-y-2">
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Mail
                    className="w-3.5 h-3.5 text-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
                    aria-hidden="true"
                  />
                  <input
                    type="email"
                    aria-label="Collaborator email"
                    placeholder="collaborator@hive.research"
                    value={inviteEmail}
                    onChange={(e) => {
                      setInviteEmail(e.target.value);
                      if (inviteError) setInviteError(null);
                    }}
                    className="w-full rounded-sm border border-outline bg-surface pl-8 pr-3 py-2 text-xs text-surface-on focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>

                <select
                  aria-label="Collaborator role"
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as ProjectRole)}
                  className="rounded-sm border border-outline bg-surface px-2.5 py-2 text-xs text-surface-on focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="member">Member</option>
                  <option value="admin">Admin</option>
                </select>

                <button
                  type="submit"
                  disabled={inviting}
                  className="inline-flex items-center justify-center gap-1.5 rounded-sm bg-primary text-primary-on px-3.5 py-2 text-xs font-medium shrink-0 disabled:opacity-50"
                >
                  <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Invite</span>
                </button>
              </div>

              {inviteError && (
                <p role="alert" className="text-xs text-error">
                  {inviteError}
                </p>
              )}
            </form>
          </section>
        )}

        {/* Member Roster */}
        <section aria-label="Member roster" className="space-y-2.5 border-t border-outline-variant pt-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-surface-variant">
              Hive Roster ({members.length})
            </h3>
            <span className="text-[11px] text-surface-variant">
              Members edit only their own bookmarks
            </span>
          </div>

          {loadingMembers && members.length === 0 ? (
            <div className="queinb-shimmer h-14 rounded-sm border border-outline-variant" />
          ) : rosterError ? (
            <p role="alert" className="text-xs text-error">
              {rosterError}
            </p>
          ) : (
            <ul className="divide-y divide-outline-variant rounded-sm border border-outline-variant bg-surface">
              {members.map((member) => {
                const isCreator = member.userId === currentProject.createdBy;
                const isBusy = busyMemberId === member.id;
                return (
                  <li
                    key={member.id}
                    className="px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-pill bg-secondary-container text-secondary-on-container text-xs font-semibold"
                        aria-hidden="true"
                      >
                        {member.avatarInitials}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-semibold text-surface-on truncate">
                            {member.displayName}
                          </span>
                          {member.role === "admin" ? (
                            <span className="inline-flex items-center gap-1 rounded-xs bg-primary-container text-primary-on-container px-1.5 py-0.5 text-[11px] font-medium">
                              <Shield className="w-3 h-3" aria-hidden="true" />
                              <span>Admin</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-xs bg-surface-high text-surface-variant px-1.5 py-0.5 text-[11px] font-medium">
                              <User className="w-3 h-3" aria-hidden="true" />
                              <span>Member</span>
                            </span>
                          )}
                          {isCreator && (
                            <span className="font-mono text-[10px] text-surface-variant">
                              (Creator)
                            </span>
                          )}
                        </div>
                        <p className="font-mono text-[11px] text-surface-variant truncate">
                          {member.email}
                        </p>
                      </div>
                    </div>

                    {isAdmin && !isCreator && (
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleToggleMemberRole(member)}
                          className="rounded-sm border border-outline-variant hover:border-honey-hover bg-surface-low px-2.5 py-1 text-[11px] font-medium text-surface-on transition-colors disabled:opacity-50"
                        >
                          {member.role === "admin"
                            ? "Demote to Member"
                            : "Promote to Admin"}
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          aria-label={`Remove ${member.displayName}`}
                          onClick={() => void handleRemoveMember(member)}
                          className="inline-flex items-center gap-1 rounded-sm px-2 py-1 text-[11px] font-medium text-error hover:bg-error-container transition-colors disabled:opacity-50"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Remove</span>
                        </button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
