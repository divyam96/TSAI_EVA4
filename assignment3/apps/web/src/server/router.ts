import {
  BatchEventsInputSchema,
  CombSuggestInputSchema,
  CreateBookmarkInputSchema,
  CreateProjectInputSchema,
  CreateTaskInputSchema,
  CreateThemeInputSchema,
  InviteMemberInputSchema,
  MutateWisdomThemeInputSchema,
  PinGuidingQuestionInputSchema,
  PinnableCardFieldSchema,
  ProjectRoleSchema,
  QueinbContractError,
  SaveCorrectionInputSchema,
  UpdateBookmarkInputSchema,
  UpdateCardFieldInputSchema,
  UpdatePrivacyInputSchema,
  UpdateSharingInputSchema,
} from "@queinb/contracts";
import { z } from "zod";
import {
  executeCatchUpStream,
  executeCreateBookmarkStream,
  executeProjectRefreshStream,
  executeRegenerateCardStream,
  executeSuggestCombAndRibbon,
  executeUnderstandingStream,
  executeWisdomTraceStream,
} from "./ai-runner";
import { corsOptions, jsonError, jsonOk, parseJsonBody, streamNdjson } from "./http";
import { getScopedClient } from "./store";

export async function handleApiV1Request(
  request: Request,
  segments: string[]
): Promise<Response> {
  const method = request.method.toUpperCase();
  if (method === "OPTIONS") {
    return corsOptions();
  }

  const url = new URL(request.url);
  const client = getScopedClient(request);

  try {
    // GET /api/v1/workspace
    if (segments.length === 1 && segments[0] === "workspace" && method === "GET") {
      return jsonOk(await client.getWorkspace());
    }

    // POST /api/v1/themes
    if (segments.length === 1 && segments[0] === "themes" && method === "POST") {
      const body = CreateThemeInputSchema.parse(await parseJsonBody(request));
      return jsonOk(await client.createTheme(body), 201);
    }

    // POST /api/v1/projects
    if (segments.length === 1 && segments[0] === "projects" && method === "POST") {
      const body = CreateProjectInputSchema.parse(await parseJsonBody(request));
      return jsonOk(await client.createProject(body), 201);
    }

    // POST /api/v1/tasks
    if (segments.length === 1 && segments[0] === "tasks" && method === "POST") {
      const body = CreateTaskInputSchema.parse(await parseJsonBody(request));
      return jsonOk(await client.createTask(body), 201);
    }

    // POST /api/v1/comb-suggest
    if (segments.length === 1 && segments[0] === "comb-suggest" && method === "POST") {
      const body = CombSuggestInputSchema.parse(await parseJsonBody(request));
      return jsonOk(await executeSuggestCombAndRibbon(request, body));
    }

    // POST /api/v1/events/batch
    if (
      segments.length === 2 &&
      segments[0] === "events" &&
      segments[1] === "batch" &&
      method === "POST"
    ) {
      const body = BatchEventsInputSchema.parse(await parseJsonBody(request));
      return jsonOk(await client.ingestEvents(body.events));
    }

    // GET /api/v1/cards
    if (segments.length === 1 && segments[0] === "cards" && method === "GET") {
      const privateOnly = url.searchParams.get("privateOnly") === "true";
      const cards = await client.getAllMyCards({ privateOnly });
      return jsonOk({ cards });
    }

    // POST /api/v1/bookmarks (NDJSON stream)
    if (segments.length === 1 && segments[0] === "bookmarks" && method === "POST") {
      const body = CreateBookmarkInputSchema.parse(await parseJsonBody(request));
      return streamNdjson((emit) => executeCreateBookmarkStream(request, body, emit));
    }

    // /api/v1/bookmarks/:bookmarkId[...]
    if (segments[0] === "bookmarks" && segments.length >= 2) {
      const bookmarkId = segments[1];

      if (segments.length === 2 && method === "PATCH") {
        const body = UpdateBookmarkInputSchema.parse(await parseJsonBody(request));
        return jsonOk(await client.updateBookmark(bookmarkId, body));
      }

      if (segments.length === 2 && method === "DELETE") {
        return jsonOk(await client.deleteBookmark(bookmarkId));
      }

      if (segments.length === 3 && segments[2] === "restore" && method === "POST") {
        return jsonOk(await client.restoreBookmark(bookmarkId));
      }

      if (segments.length === 3 && segments[2] === "context" && method === "GET") {
        const beforeOffset = url.searchParams.has("beforeOffset")
          ? Number(url.searchParams.get("beforeOffset"))
          : undefined;
        const afterOffset = url.searchParams.has("afterOffset")
          ? Number(url.searchParams.get("afterOffset"))
          : undefined;
        const limit = url.searchParams.has("limit")
          ? Number(url.searchParams.get("limit"))
          : undefined;
        return jsonOk(
          await client.getContextWindow(bookmarkId, { beforeOffset, afterOffset, limit })
        );
      }

      if (segments.length === 3 && segments[2] === "card-field" && method === "PATCH") {
        const body = UpdateCardFieldInputSchema.parse(await parseJsonBody(request));
        return jsonOk(
          await client.updateKnowledgeCardField(bookmarkId, body.field, body.value)
        );
      }

      if (segments.length === 3 && segments[2] === "unpin" && method === "POST") {
        const body = z
          .object({ field: PinnableCardFieldSchema })
          .parse(await parseJsonBody(request));
        return jsonOk(await client.unpinKnowledgeCardField(bookmarkId, body.field));
      }

      if (segments.length === 3 && segments[2] === "regenerate" && method === "POST") {
        return streamNdjson((emit) => executeRegenerateCardStream(request, bookmarkId, emit));
      }
    }

    // GET /api/v1/projects/by-slug/:slug
    if (
      segments.length === 3 &&
      segments[0] === "projects" &&
      segments[1] === "by-slug" &&
      method === "GET"
    ) {
      return jsonOk(await client.getProjectBySlug(segments[2]));
    }

    // /api/v1/projects/:projectId/...
    if (segments[0] === "projects" && segments.length >= 3) {
      const projectId = segments[1];
      const sub = segments[2];

      if (segments.length === 3 && sub === "cards" && method === "GET") {
        return jsonOk(await client.getProjectCards(projectId));
      }

      if (segments.length === 3 && sub === "refresh" && method === "POST") {
        return streamNdjson(async (emit) => {
          const cards = await executeProjectRefreshStream(request, projectId, emit);
          return { cards };
        });
      }

      // S6: Understanding Tab + Calibration
      if (segments.length === 3 && sub === "understanding" && method === "GET") {
        return jsonOk(await client.getUnderstandingTab(projectId));
      }

      if (
        segments.length === 4 &&
        sub === "understanding" &&
        segments[3] === "corrections" &&
        method === "POST"
      ) {
        const body = SaveCorrectionInputSchema.parse(await parseJsonBody(request));
        return jsonOk(
          await client.saveUnderstandingCorrection(
            projectId,
            body.statementId,
            body.action,
            body.userText
          )
        );
      }

      if (
        segments.length === 4 &&
        sub === "understanding" &&
        segments[3] === "corrections" &&
        method === "DELETE"
      ) {
        const statementId = url.searchParams.get("statementId")?.trim();
        if (!statementId) {
          throw new QueinbContractError("VALIDATION_ERROR", "Missing statementId query parameter.");
        }
        return jsonOk(await client.clearUnderstandingCorrection(projectId, statementId));
      }

      if (
        segments.length === 4 &&
        sub === "understanding" &&
        segments[3] === "stream" &&
        method === "POST"
      ) {
        return streamNdjson((emit) => executeUnderstandingStream(request, projectId, emit));
      }

      // S7: Queen Bee Catch-Up Brief
      if (segments.length === 3 && sub === "catch-up" && method === "GET") {
        return jsonOk(await client.getCatchUpBrief(projectId));
      }

      if (
        segments.length === 4 &&
        sub === "catch-up" &&
        segments[3] === "stream" &&
        method === "POST"
      ) {
        return streamNdjson((emit) => executeCatchUpStream(request, projectId, emit));
      }

      // S8: Private Wisdom Tracer
      if (segments.length === 3 && sub === "wisdom-trace" && method === "GET") {
        return jsonOk(await client.getWisdomTrace(projectId));
      }

      if (
        segments.length === 4 &&
        sub === "wisdom-trace" &&
        segments[3] === "stream" &&
        method === "POST"
      ) {
        return streamNdjson((emit) => executeWisdomTraceStream(request, projectId, emit));
      }

      if (
        segments.length === 4 &&
        sub === "wisdom-trace" &&
        segments[3] === "pin" &&
        method === "POST"
      ) {
        const body = PinGuidingQuestionInputSchema.parse(await parseJsonBody(request));
        return jsonOk(await client.pinGuidingQuestion(projectId, body));
      }

      if (
        segments.length === 4 &&
        sub === "wisdom-trace" &&
        segments[3] === "mutate" &&
        method === "POST"
      ) {
        const body = MutateWisdomThemeInputSchema.parse(await parseJsonBody(request));
        return jsonOk(await client.mutateWisdomTheme(projectId, body));
      }

      if (
        segments.length === 4 &&
        sub === "wisdom-trace" &&
        segments[3] === "restore" &&
        method === "POST"
      ) {
        const body = z
          .object({ themeId: z.string().min(1) })
          .parse(await parseJsonBody(request));
        return jsonOk(await client.restoreDismissedWisdomTheme(projectId, body.themeId));
      }

      // S4: Governance & Members
      if (segments.length === 3 && sub === "sharing" && method === "PATCH") {
        const body = UpdateSharingInputSchema.parse(await parseJsonBody(request));
        return jsonOk(await client.updateProjectSharing(projectId, body.visibility));
      }

      if (segments.length === 3 && sub === "members" && method === "GET") {
        const members = await client.getProjectMembers(projectId);
        return jsonOk({ members });
      }

      if (segments.length === 3 && sub === "members" && method === "POST") {
        const body = InviteMemberInputSchema.parse(await parseJsonBody(request));
        return jsonOk(
          await client.inviteProjectMember(projectId, body.email, body.role, body.displayName),
          201
        );
      }

      if (segments.length === 4 && sub === "members" && method === "PATCH") {
        const body = z
          .object({ role: ProjectRoleSchema })
          .parse(await parseJsonBody(request));
        return jsonOk(await client.updateProjectMemberRole(projectId, segments[3], body.role));
      }

      if (segments.length === 4 && sub === "members" && method === "DELETE") {
        await client.removeProjectMember(projectId, segments[3]);
        return jsonOk({ ok: true });
      }
    }

    // S5: Privacy & Capture Coach Settings
    if (
      segments.length === 2 &&
      segments[0] === "settings" &&
      segments[1] === "privacy"
    ) {
      if (method === "GET") {
        return jsonOk(await client.getPrivacySettings());
      }
      if (method === "PUT") {
        const body = UpdatePrivacyInputSchema.parse(await parseJsonBody(request));
        return jsonOk(await client.updatePrivacySettings(body));
      }
    }

    throw new QueinbContractError(
      "NOT_FOUND",
      `No route matches ${method} /api/v1/${segments.join("/")}`
    );
  } catch (err) {
    return jsonError(err);
  }
}
