import {
  MockQueinbApiClient,
  type QueinbApiClient,
  type UserProfile,
} from '@queinb/contracts';
import { SupabaseQueinbRepository } from './supabase-repo';

export type DataMode = 'memory' | 'supabase';

export function getDataMode(): DataMode {
  return process.env.QUEINB_DATA_MODE === 'supabase' ? 'supabase' : 'memory';
}

interface GlobalStoreState {
  mockClient: MockQueinbApiClient;
  lock: Promise<void>;
}

const globalForQueinb = globalThis as unknown as {
  __queinbStoreState?: GlobalStoreState;
};

function getGlobalMemoryState(): GlobalStoreState {
  if (!globalForQueinb.__queinbStoreState) {
    globalForQueinb.__queinbStoreState = {
      mockClient: new MockQueinbApiClient({ seed: true }),
      lock: Promise.resolve(),
    };
  }
  return globalForQueinb.__queinbStoreState;
}

/**
 * Resets the shared in-memory singleton store to a fresh seeded state (used in tests).
 */
export function resetMemoryStore(): void {
  globalForQueinb.__queinbStoreState = {
    mockClient: new MockQueinbApiClient({ seed: true }),
    lock: Promise.resolve(),
  };
}

/**
 * Runs a single operation against the shared MockQueinbApiClient scoped to `user`,
 * serialized through a lightweight promise mutex so concurrent requests for different
 * users never interleave `currentUser`.
 */
function runScopedMemoryOp<T>(
  user: UserProfile,
  fn: (client: MockQueinbApiClient) => Promise<T>
): Promise<T> {
  const state = getGlobalMemoryState();
  const next = state.lock.then(async () => {
    state.mockClient.setCurrentUser(user);
    return fn(state.mockClient);
  });
  state.lock = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

function createUserScopedMemoryClient(user: UserProfile): QueinbApiClient {
  return {
    getMe: () => runScopedMemoryOp(user, (c) => c.getMe()),
    getWorkspaces: () => runScopedMemoryOp(user, (c) => c.getWorkspaces()),
    createTheme: (name) => runScopedMemoryOp(user, (c) => c.createTheme(name)),
    createProject: (input) => runScopedMemoryOp(user, (c) => c.createProject(input)),
    createTask: (input) => runScopedMemoryOp(user, (c) => c.createTask(input)),
    persistEventsBatch: (events) =>
      runScopedMemoryOp(user, (c) => c.persistEventsBatch(events)),
    createBookmark: (input) => runScopedMemoryOp(user, (c) => c.createBookmark(input)),
    updateBookmark: (id, input) =>
      runScopedMemoryOp(user, (c) => c.updateBookmark(id, input)),
    deleteBookmark: (id) => runScopedMemoryOp(user, (c) => c.deleteBookmark(id)),
    getProjectCards: (projectId) =>
      runScopedMemoryOp(user, (c) => c.getProjectCards(projectId)),
    getProjectCardsBySlug: (slug) =>
      runScopedMemoryOp(user, (c) => c.getProjectCardsBySlug(slug)),
    getPublicProjects: () => runScopedMemoryOp(user, (c) => c.getPublicProjects()),
    followPublicProject: (projectId) =>
      runScopedMemoryOp(user, (c) => c.followPublicProject(projectId)),
    unfollowPublicProject: (projectId) =>
      runScopedMemoryOp(user, (c) => c.unfollowPublicProject(projectId)),
    getAllMyBookmarks: (filter) =>
      runScopedMemoryOp(user, (c) => c.getAllMyBookmarks(filter)),
    getBookmarkContext: (bookmarkId, query) =>
      runScopedMemoryOp(user, (c) => c.getBookmarkContext(bookmarkId, query)),
    updateProjectSharing: (projectId, visibility) =>
      runScopedMemoryOp(user, (c) => c.updateProjectSharing(projectId, visibility)),
    addProjectMember: (projectId, input) =>
      runScopedMemoryOp(user, (c) => c.addProjectMember(projectId, input)),
    updateProjectMemberRole: (projectId, memberId, role) =>
      runScopedMemoryOp(user, (c) =>
        c.updateProjectMemberRole(projectId, memberId, role)
      ),
    removeProjectMember: (projectId, memberId) =>
      runScopedMemoryOp(user, (c) => c.removeProjectMember(projectId, memberId)),
    getExclusionSettings: () =>
      runScopedMemoryOp(user, (c) => c.getExclusionSettings()),
    updateExclusionSettings: (input) =>
      runScopedMemoryOp(user, (c) => c.updateExclusionSettings(input)),
  };
}

export function getStoreForUser(user: UserProfile): QueinbApiClient {
  if (getDataMode() === 'supabase') {
    return new SupabaseQueinbRepository(user);
  }
  return createUserScopedMemoryClient(user);
}
