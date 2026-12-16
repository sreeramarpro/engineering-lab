import {
  validateAndNormalizeWorkspacePath,
  validateWorkspaceFileContent,
  WORKSPACE_MAX_FILES,
  WORKSPACE_MAX_TOTAL_BYTES,
} from '@/lib/workspace/pathSafety';
import type { LearnerState } from '@/types/curriculum';
import type {
  DraftScope,
  EditorDraftRecord,
  ExecutionHistoryRecord,
  MigrationCheckpointRecord,
  RuntimeFileEntry,
  SubmissionRecord,
  WorkspaceActionResult,
  WorkspaceErrorCode,
  WorkspaceErrorInfo,
  WorkspaceFileRecord,
  WorkspaceRecord,
} from '@/types/workspace';

export const WORKSPACE_DB_NAME = 'engineering-lab-learner-workspace';
export const WORKSPACE_DB_VERSION = 1;

export const STORE_WORKSPACES = 'workspaces';
export const STORE_WORKSPACE_FILES = 'workspace_files';
export const STORE_EDITOR_DRAFTS = 'editor_drafts';
export const STORE_SUBMISSIONS = 'submissions';
export const STORE_EXECUTION_HISTORY = 'execution_history';
export const STORE_MIGRATION_META = 'migration_meta';

export const MAX_EXECUTIONS_PER_TARGET = 15;
export const MIGRATION_CHECKPOINT_KEY = 'learner-state-to-workspace-v1';

function makeError(code: WorkspaceErrorCode, message: string): WorkspaceErrorInfo {
  return { code, message, at: new Date().toISOString() };
}

function classifyIDBError(err: unknown, fallback: string): WorkspaceErrorInfo {
  const domErr = err as { name?: string; message?: string } | null;
  const name = domErr?.name ?? '';
  const msg = domErr?.message ? `${fallback}: ${domErr.message}` : fallback;
  if (name === 'QuotaExceededError' || name === 'NS_ERROR_DOM_QUOTA_REACHED') {
    return makeError('IDB_QUOTA', `Browser IndexedDB storage quota exceeded (${msg}).`);
  }
  if (name === 'AbortError') {
    return makeError('IDB_ABORTED', `IndexedDB transaction aborted (${msg}).`);
  }
  if (name === 'SecurityError' || name === 'InvalidStateError') {
    return makeError('IDB_UNAVAILABLE', `IndexedDB unavailable (${msg}).`);
  }
  return makeError('UNKNOWN', msg);
}

function reqToPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB request failed'));
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed'));
    tx.onabort = () =>
      reject(tx.error ?? Object.assign(new Error('Transaction aborted'), { name: 'AbortError' }));
  });
}

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function sanitizeDraft(raw: unknown): EditorDraftRecord | null {
  if (!isPlainObject(raw)) return null;
  if (typeof raw.draftId !== 'string' || typeof raw.content !== 'string') return null;
  return {
    draftId: raw.draftId,
    scope:
      raw.scope === 'exercise' ||
      raw.scope === 'assessment' ||
      raw.scope === 'mastery' ||
      raw.scope === 'experiment' ||
      raw.scope === 'short-answer' ||
      raw.scope === 'capstone'
        ? raw.scope
        : 'exercise',
    bookId: typeof raw.bookId === 'string' ? raw.bookId : undefined,
    lessonId: typeof raw.lessonId === 'string' ? raw.lessonId : undefined,
    exerciseId: typeof raw.exerciseId === 'string' ? raw.exerciseId : undefined,
    milestoneId: typeof raw.milestoneId === 'string' ? raw.milestoneId : undefined,
    content: raw.content,
    isEmptyIntentional: Boolean(raw.isEmptyIntentional),
    revision: typeof raw.revision === 'number' && raw.revision >= 0 ? raw.revision : 1,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
  };
}

function sanitizeWorkspace(raw: unknown): WorkspaceRecord | null {
  if (!isPlainObject(raw)) return null;
  if (typeof raw.workspaceId !== 'string' || typeof raw.entryFile !== 'string') return null;
  return {
    workspaceId: raw.workspaceId,
    kind:
      raw.kind === 'capstone-milestone' || raw.kind === 'experiment' || raw.kind === 'project'
        ? raw.kind
        : 'project',
    title: typeof raw.title === 'string' ? raw.title : raw.workspaceId,
    bookId: typeof raw.bookId === 'string' ? raw.bookId : undefined,
    lessonId: typeof raw.lessonId === 'string' ? raw.lessonId : undefined,
    milestoneId: typeof raw.milestoneId === 'string' ? raw.milestoneId : undefined,
    entryFile: raw.entryFile,
    activeFile: typeof raw.activeFile === 'string' ? raw.activeFile : raw.entryFile,
    revision: typeof raw.revision === 'number' && raw.revision >= 0 ? raw.revision : 1,
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
  };
}

function sanitizeWorkspaceFile(raw: unknown): WorkspaceFileRecord | null {
  if (!isPlainObject(raw)) return null;
  if (
    typeof raw.fileKey !== 'string' ||
    typeof raw.workspaceId !== 'string' ||
    typeof raw.relativePath !== 'string' ||
    typeof raw.content !== 'string'
  ) {
    return null;
  }
  const pathCheck = validateAndNormalizeWorkspacePath(raw.relativePath);
  if (!pathCheck.ok) return null;
  return {
    fileKey: raw.fileKey,
    workspaceId: raw.workspaceId,
    relativePath: pathCheck.path,
    content: raw.content,
    sizeBytes:
      typeof raw.sizeBytes === 'number'
        ? raw.sizeBytes
        : new TextEncoder().encode(raw.content).byteLength,
    revision: typeof raw.revision === 'number' && raw.revision >= 0 ? raw.revision : 1,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
  };
}

export function buildExerciseDraftId(
  scope: DraftScope,
  lessonId: string,
  exerciseId: string
): string {
  return `${scope}:${lessonId}::${exerciseId}`;
}

export function buildExperimentDraftId(lessonId: string): string {
  return `experiment:${lessonId}`;
}

export function buildCapstoneWorkspaceId(milestoneId: string): string {
  return `capstone:${milestoneId}`;
}

export function buildExerciseTargetKey(lessonId: string, exerciseId: string): string {
  return `lesson:${lessonId}::${exerciseId}`;
}

export function buildCapstoneTargetKey(milestoneId: string): string {
  return `capstone:${milestoneId}`;
}

export interface WorkspaceStore {
  isAvailable: () => boolean;
  getDraft: (draftId: string) => Promise<WorkspaceActionResult<EditorDraftRecord | null>>;
  getAllDrafts: () => Promise<WorkspaceActionResult<EditorDraftRecord[]>>;
  saveDraft: (params: {
    draftId: string;
    scope: DraftScope;
    content: string;
    bookId?: string;
    lessonId?: string;
    exerciseId?: string;
    milestoneId?: string;
    expectedRevision?: number;
    forceOverwrite?: boolean;
  }) => Promise<WorkspaceActionResult<EditorDraftRecord>>;
  ensureWorkspace: (params: {
    workspaceId: string;
    kind: WorkspaceRecord['kind'];
    title: string;
    entryFile: string;
    starterContent: string;
    bookId?: string;
    lessonId?: string;
    milestoneId?: string;
  }) => Promise<
    WorkspaceActionResult<{ workspace: WorkspaceRecord; files: WorkspaceFileRecord[] }>
  >;
  getWorkspaceWithFiles: (
    workspaceId: string
  ) => Promise<
    WorkspaceActionResult<{ workspace: WorkspaceRecord; files: WorkspaceFileRecord[] } | null>
  >;
  saveWorkspaceFile: (params: {
    workspaceId: string;
    relativePath: string;
    content: string;
    expectedWorkspaceRevision?: number;
    forceOverwrite?: boolean;
  }) => Promise<
    WorkspaceActionResult<{ workspace: WorkspaceRecord; file: WorkspaceFileRecord }>
  >;
  deleteWorkspaceFile: (
    workspaceId: string,
    relativePath: string
  ) => Promise<WorkspaceActionResult<{ workspace: WorkspaceRecord; files: WorkspaceFileRecord[] }>>;
  deleteWorkspaceDirectory: (
    workspaceId: string,
    dirPath: string
  ) => Promise<WorkspaceActionResult<{ workspace: WorkspaceRecord; files: WorkspaceFileRecord[]; deletedPaths: string[] }>>;
  renameWorkspaceFile: (
    workspaceId: string,
    oldPath: string,
    newPath: string
  ) => Promise<WorkspaceActionResult<{ workspace: WorkspaceRecord; files: WorkspaceFileRecord[] }>>;
  setWorkspaceActiveFile: (
    workspaceId: string,
    relativePath: string
  ) => Promise<WorkspaceActionResult<WorkspaceRecord>>;
  syncWorkspaceRuntimeFiles: (params: {
    workspaceId: string;
    runtimeFiles: RuntimeFileEntry[];
    protectedPaths?: string[];
  }) => Promise<
    WorkspaceActionResult<{
      workspace: WorkspaceRecord;
      files: WorkspaceFileRecord[];
      changedPaths: string[];
    }>
  >;
  recordSubmission: (
    submission: Omit<SubmissionRecord, 'submissionId' | 'attemptNumber' | 'submittedAt'>
  ) => Promise<WorkspaceActionResult<SubmissionRecord>>;
  getSubmissionsForTarget: (
    targetKey: string
  ) => Promise<WorkspaceActionResult<SubmissionRecord[]>>;
  recordExecution: (
    entry: Omit<ExecutionHistoryRecord, 'execId' | 'executedAt'>
  ) => Promise<WorkspaceActionResult<ExecutionHistoryRecord>>;
  getExecutionsForTarget: (
    targetKey: string
  ) => Promise<WorkspaceActionResult<ExecutionHistoryRecord[]>>;
  migrateFromLearnerState: (
    learnerState: LearnerState
  ) => Promise<WorkspaceActionResult<MigrationCheckpointRecord>>;
  clearAll: () => Promise<WorkspaceActionResult<void>>;
}

export function createIndexedDBWorkspaceStore(injectedFactory?: IDBFactory | null): WorkspaceStore {
  const getFactory = (): IDBFactory | null => {
    if (injectedFactory !== undefined) return injectedFactory;
    if (typeof window === 'undefined') return null;
    try {
      return window.indexedDB ?? null;
    } catch {
      return null;
    }
  };

  const isAvailable = () => getFactory() !== null;

  // Serialize writes per logical key so older debounced writes cannot overtake newer ones.
  const writeChains = new Map<string, Promise<unknown>>();
  const enqueueKeyed = <T>(key: string, task: () => Promise<T>): Promise<T> => {
    const prev = writeChains.get(key) ?? Promise.resolve();
    const next = prev.then(task, task);
    const settled = next.then(
      () => undefined,
      () => undefined
    );
    writeChains.set(key, settled);
    void settled.then(() => {
      if (writeChains.get(key) === settled) {
        writeChains.delete(key);
      }
    });
    return next;
  };

  const openDb = (): Promise<IDBDatabase> => {
    const factory = getFactory();
    if (!factory) {
      return Promise.reject(
        Object.assign(new Error('IndexedDB unavailable'), { name: 'SecurityError' })
      );
    }
    return new Promise((resolve, reject) => {
      let req: IDBOpenDBRequest;
      try {
        req = factory.open(WORKSPACE_DB_NAME, WORKSPACE_DB_VERSION);
      } catch (err) {
        reject(err);
        return;
      }
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_WORKSPACES)) {
          db.createObjectStore(STORE_WORKSPACES, { keyPath: 'workspaceId' });
        }
        if (!db.objectStoreNames.contains(STORE_WORKSPACE_FILES)) {
          const filesStore = db.createObjectStore(STORE_WORKSPACE_FILES, { keyPath: 'fileKey' });
          filesStore.createIndex('by_workspace', 'workspaceId', { unique: false });
        }
        if (!db.objectStoreNames.contains(STORE_EDITOR_DRAFTS)) {
          db.createObjectStore(STORE_EDITOR_DRAFTS, { keyPath: 'draftId' });
        }
        if (!db.objectStoreNames.contains(STORE_SUBMISSIONS)) {
          const subStore = db.createObjectStore(STORE_SUBMISSIONS, { keyPath: 'submissionId' });
          subStore.createIndex('by_target', 'targetKey', { unique: false });
        }
        if (!db.objectStoreNames.contains(STORE_EXECUTION_HISTORY)) {
          const execStore = db.createObjectStore(STORE_EXECUTION_HISTORY, { keyPath: 'execId' });
          execStore.createIndex('by_target', 'targetKey', { unique: false });
        }
        if (!db.objectStoreNames.contains(STORE_MIGRATION_META)) {
          db.createObjectStore(STORE_MIGRATION_META, { keyPath: 'key' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error ?? new Error('Failed to open workspace IndexedDB'));
    });
  };

  const getDraft = async (
    draftId: string
  ): Promise<WorkspaceActionResult<EditorDraftRecord | null>> => {
    if (!isAvailable()) {
      return { ok: false, error: makeError('IDB_UNAVAILABLE', 'IndexedDB is unavailable.') };
    }
    let db: IDBDatabase | null = null;
    try {
      db = await openDb();
      const tx = db.transaction(STORE_EDITOR_DRAFTS, 'readonly');
      const raw = await reqToPromise(tx.objectStore(STORE_EDITOR_DRAFTS).get(draftId));
      await txDone(tx);
      return { ok: true, data: sanitizeDraft(raw) };
    } catch (err) {
      return { ok: false, error: classifyIDBError(err, 'Failed to load editor draft') };
    } finally {
      db?.close();
    }
  };

  const getAllDrafts = async (): Promise<WorkspaceActionResult<EditorDraftRecord[]>> => {
    if (!isAvailable()) {
      return { ok: false, error: makeError('IDB_UNAVAILABLE', 'IndexedDB is unavailable.') };
    }
    let db: IDBDatabase | null = null;
    try {
      db = await openDb();
      const tx = db.transaction(STORE_EDITOR_DRAFTS, 'readonly');
      const rows = (await reqToPromise(tx.objectStore(STORE_EDITOR_DRAFTS).getAll())) as unknown[];
      await txDone(tx);
      return {
        ok: true,
        data: rows.map(sanitizeDraft).filter((x): x is EditorDraftRecord => x !== null),
      };
    } catch (err) {
      return { ok: false, error: classifyIDBError(err, 'Failed to list editor drafts') };
    } finally {
      db?.close();
    }
  };

  const saveDraft: WorkspaceStore['saveDraft'] = (params) =>
    enqueueKeyed(`draft:${params.draftId}`, async () => {
      if (!isAvailable()) {
        return { ok: false, error: makeError('IDB_UNAVAILABLE', 'IndexedDB is unavailable.') };
      }
      const contentCheck = validateWorkspaceFileContent(params.content);
      if (!contentCheck.ok) {
        return { ok: false, error: makeError('VALIDATION_FAILED', contentCheck.message) };
      }
      let db: IDBDatabase | null = null;
      try {
        db = await openDb();
        const tx = db.transaction(STORE_EDITOR_DRAFTS, 'readwrite');
        const store = tx.objectStore(STORE_EDITOR_DRAFTS);
        const existingRaw = await reqToPromise(store.get(params.draftId));
        const existing = sanitizeDraft(existingRaw);

        if (
          !params.forceOverwrite &&
          params.expectedRevision !== undefined &&
          existing &&
          existing.revision > params.expectedRevision &&
          existing.content !== params.content
        ) {
          tx.abort();
          return {
            ok: false,
            error: makeError(
              'CONFLICT',
              `Draft "${params.draftId}" was updated in another tab (rev ${existing.revision} > ${params.expectedRevision}).`
            ),
          };
        }

        const nextRevision = (existing?.revision ?? 0) + 1;
        const record: EditorDraftRecord = {
          draftId: params.draftId,
          scope: params.scope,
          bookId: params.bookId,
          lessonId: params.lessonId,
          exerciseId: params.exerciseId,
          milestoneId: params.milestoneId,
          content: params.content,
          isEmptyIntentional: params.content === '',
          revision: nextRevision,
          updatedAt: new Date().toISOString(),
        };
        store.put(record);
        await txDone(tx);
        return { ok: true, data: record };
      } catch (err) {
        return { ok: false, error: classifyIDBError(err, 'Failed to save editor draft') };
      } finally {
        db?.close();
      }
    });

  const readWorkspaceFilesInTx = async (
    filesStore: IDBObjectStore,
    workspaceId: string
  ): Promise<WorkspaceFileRecord[]> => {
    const all = (await reqToPromise(filesStore.getAll())) as unknown[];
    return all
      .map(sanitizeWorkspaceFile)
      .filter((f): f is WorkspaceFileRecord => f !== null && f.workspaceId === workspaceId)
      .sort((a, b) => a.relativePath.localeCompare(b.relativePath));
  };

  const ensureWorkspace: WorkspaceStore['ensureWorkspace'] = (params) =>
    enqueueKeyed(`ws:${params.workspaceId}`, async () => {
      if (!isAvailable()) {
        return { ok: false, error: makeError('IDB_UNAVAILABLE', 'IndexedDB is unavailable.') };
      }
      const pathCheck = validateAndNormalizeWorkspacePath(params.entryFile);
      if (!pathCheck.ok) {
        return { ok: false, error: makeError('VALIDATION_FAILED', pathCheck.message) };
      }
      const contentCheck = validateWorkspaceFileContent(params.starterContent);
      if (!contentCheck.ok) {
        return { ok: false, error: makeError('VALIDATION_FAILED', contentCheck.message) };
      }

      let db: IDBDatabase | null = null;
      try {
        db = await openDb();
        const tx = db.transaction([STORE_WORKSPACES, STORE_WORKSPACE_FILES], 'readwrite');
        const wsStore = tx.objectStore(STORE_WORKSPACES);
        const filesStore = tx.objectStore(STORE_WORKSPACE_FILES);
        const existingWs = sanitizeWorkspace(await reqToPromise(wsStore.get(params.workspaceId)));
        const existingFiles = await readWorkspaceFilesInTx(filesStore, params.workspaceId);

        if (existingWs && existingFiles.length > 0) {
          await txDone(tx);
          return { ok: true, data: { workspace: existingWs, files: existingFiles } };
        }

        const now = new Date().toISOString();
        const workspace: WorkspaceRecord = existingWs ?? {
          workspaceId: params.workspaceId,
          kind: params.kind,
          title: params.title,
          bookId: params.bookId,
          lessonId: params.lessonId,
          milestoneId: params.milestoneId,
          entryFile: pathCheck.path,
          activeFile: pathCheck.path,
          revision: 1,
          createdAt: now,
          updatedAt: now,
        };
        const entryRecord: WorkspaceFileRecord = {
          fileKey: `${params.workspaceId}::${pathCheck.path}`,
          workspaceId: params.workspaceId,
          relativePath: pathCheck.path,
          content: params.starterContent,
          sizeBytes: contentCheck.sizeBytes,
          revision: 1,
          updatedAt: now,
        };

        wsStore.put(workspace);
        if (existingFiles.length === 0) {
          filesStore.put(entryRecord);
        }
        await txDone(tx);
        return {
          ok: true,
          data: {
            workspace,
            files: existingFiles.length > 0 ? existingFiles : [entryRecord],
          },
        };
      } catch (err) {
        return { ok: false, error: classifyIDBError(err, 'Failed to initialize workspace') };
      } finally {
        db?.close();
      }
    });

  const getWorkspaceWithFiles: WorkspaceStore['getWorkspaceWithFiles'] = async (workspaceId) => {
    if (!isAvailable()) {
      return { ok: false, error: makeError('IDB_UNAVAILABLE', 'IndexedDB is unavailable.') };
    }
    let db: IDBDatabase | null = null;
    try {
      db = await openDb();
      const tx = db.transaction([STORE_WORKSPACES, STORE_WORKSPACE_FILES], 'readonly');
      const ws = sanitizeWorkspace(await reqToPromise(tx.objectStore(STORE_WORKSPACES).get(workspaceId)));
      if (!ws) {
        await txDone(tx);
        return { ok: true, data: null };
      }
      const files = await readWorkspaceFilesInTx(tx.objectStore(STORE_WORKSPACE_FILES), workspaceId);
      await txDone(tx);
      return { ok: true, data: { workspace: ws, files } };
    } catch (err) {
      return { ok: false, error: classifyIDBError(err, 'Failed to read workspace') };
    } finally {
      db?.close();
    }
  };

  const saveWorkspaceFile: WorkspaceStore['saveWorkspaceFile'] = (params) =>
    enqueueKeyed(`ws:${params.workspaceId}`, async () => {
      if (!isAvailable()) {
        return { ok: false, error: makeError('IDB_UNAVAILABLE', 'IndexedDB is unavailable.') };
      }
      const pathCheck = validateAndNormalizeWorkspacePath(params.relativePath);
      if (!pathCheck.ok) {
        return { ok: false, error: makeError('VALIDATION_FAILED', pathCheck.message) };
      }
      const contentCheck = validateWorkspaceFileContent(params.content);
      if (!contentCheck.ok) {
        return { ok: false, error: makeError('VALIDATION_FAILED', contentCheck.message) };
      }

      let db: IDBDatabase | null = null;
      try {
        db = await openDb();
        const tx = db.transaction([STORE_WORKSPACES, STORE_WORKSPACE_FILES], 'readwrite');
        const wsStore = tx.objectStore(STORE_WORKSPACES);
        const filesStore = tx.objectStore(STORE_WORKSPACE_FILES);

        const ws = sanitizeWorkspace(await reqToPromise(wsStore.get(params.workspaceId)));
        if (!ws) {
          tx.abort();
          return {
            ok: false,
            error: makeError('NOT_FOUND', `Workspace "${params.workspaceId}" does not exist.`),
          };
        }

        if (
          !params.forceOverwrite &&
          params.expectedWorkspaceRevision !== undefined &&
          ws.revision > params.expectedWorkspaceRevision
        ) {
          tx.abort();
          return {
            ok: false,
            error: makeError(
              'CONFLICT',
              `Workspace "${params.workspaceId}" was updated in another tab (rev ${ws.revision} > ${params.expectedWorkspaceRevision}).`
            ),
          };
        }

        const existingFiles = await readWorkspaceFilesInTx(filesStore, params.workspaceId);
        const fileKey = `${params.workspaceId}::${pathCheck.path}`;
        const prevFile = existingFiles.find((f) => f.fileKey === fileKey);

        if (!prevFile && existingFiles.length >= WORKSPACE_MAX_FILES) {
          tx.abort();
          return {
            ok: false,
            error: makeError(
              'VALIDATION_FAILED',
              `Workspace file limit reached (${WORKSPACE_MAX_FILES} files).`
            ),
          };
        }

        const totalBytes =
          existingFiles.reduce((s, f) => s + (f.fileKey === fileKey ? 0 : f.sizeBytes), 0) +
          contentCheck.sizeBytes;
        if (totalBytes > WORKSPACE_MAX_TOTAL_BYTES) {
          tx.abort();
          return {
            ok: false,
            error: makeError('IDB_QUOTA', 'Workspace exceeds 10 MB size limit.'),
          };
        }

        const now = new Date().toISOString();
        const nextFile: WorkspaceFileRecord = {
          fileKey,
          workspaceId: params.workspaceId,
          relativePath: pathCheck.path,
          content: params.content,
          sizeBytes: contentCheck.sizeBytes,
          revision: (prevFile?.revision ?? 0) + 1,
          updatedAt: now,
        };
        const nextWs: WorkspaceRecord = {
          ...ws,
          revision: ws.revision + 1,
          updatedAt: now,
        };
        filesStore.put(nextFile);
        wsStore.put(nextWs);
        await txDone(tx);
        return { ok: true, data: { workspace: nextWs, file: nextFile } };
      } catch (err) {
        return { ok: false, error: classifyIDBError(err, 'Failed to save workspace file') };
      } finally {
        db?.close();
      }
    });

  const deleteWorkspaceFile: WorkspaceStore['deleteWorkspaceFile'] = (workspaceId, relativePath) =>
    enqueueKeyed(`ws:${workspaceId}`, async () => {
      if (!isAvailable()) {
        return { ok: false, error: makeError('IDB_UNAVAILABLE', 'IndexedDB is unavailable.') };
      }
      const pathCheck = validateAndNormalizeWorkspacePath(relativePath);
      if (!pathCheck.ok) {
        return { ok: false, error: makeError('VALIDATION_FAILED', pathCheck.message) };
      }
      let db: IDBDatabase | null = null;
      try {
        db = await openDb();
        const tx = db.transaction([STORE_WORKSPACES, STORE_WORKSPACE_FILES], 'readwrite');
        const wsStore = tx.objectStore(STORE_WORKSPACES);
        const filesStore = tx.objectStore(STORE_WORKSPACE_FILES);
        const ws = sanitizeWorkspace(await reqToPromise(wsStore.get(workspaceId)));
        if (!ws) {
          tx.abort();
          return { ok: false, error: makeError('NOT_FOUND', `Workspace "${workspaceId}" not found.`) };
        }
        const existingFiles = await readWorkspaceFilesInTx(filesStore, workspaceId);
        if (!existingFiles.some((f) => f.relativePath === pathCheck.path)) {
          tx.abort();
          return {
            ok: false,
            error: makeError('NOT_FOUND', `File "${pathCheck.path}" does not exist in workspace.`),
          };
        }
        if (existingFiles.length <= 1 && existingFiles[0]?.relativePath === pathCheck.path) {
          tx.abort();
          return {
            ok: false,
            error: makeError('VALIDATION_FAILED', 'Cannot delete the last remaining file in a workspace.'),
          };
        }
        const fileKey = `${workspaceId}::${pathCheck.path}`;
        filesStore.delete(fileKey);
        const remaining = existingFiles.filter((f) => f.relativePath !== pathCheck.path);
        const nextActive =
          ws.activeFile === pathCheck.path ? (remaining[0]?.relativePath ?? ws.entryFile) : ws.activeFile;
        const nextEntry =
          ws.entryFile === pathCheck.path ? (remaining[0]?.relativePath ?? ws.entryFile) : ws.entryFile;
        const nextWs: WorkspaceRecord = {
          ...ws,
          activeFile: nextActive,
          entryFile: nextEntry,
          revision: ws.revision + 1,
          updatedAt: new Date().toISOString(),
        };
        wsStore.put(nextWs);
        await txDone(tx);
        return { ok: true, data: { workspace: nextWs, files: remaining } };
      } catch (err) {
        return { ok: false, error: classifyIDBError(err, 'Failed to delete workspace file') };
      } finally {
        db?.close();
      }
    });

  const deleteWorkspaceDirectory: WorkspaceStore['deleteWorkspaceDirectory'] = (
    workspaceId,
    dirPath
  ) =>
    enqueueKeyed(`ws:${workspaceId}`, async () => {
      if (!isAvailable()) {
        return { ok: false, error: makeError('IDB_UNAVAILABLE', 'IndexedDB is unavailable.') };
      }
      const pathCheck = validateAndNormalizeWorkspacePath(dirPath);
      if (!pathCheck.ok) {
        return { ok: false, error: makeError('VALIDATION_FAILED', pathCheck.message) };
      }
      const prefix = `${pathCheck.path}/`;
      let db: IDBDatabase | null = null;
      try {
        db = await openDb();
        const tx = db.transaction([STORE_WORKSPACES, STORE_WORKSPACE_FILES], 'readwrite');
        const wsStore = tx.objectStore(STORE_WORKSPACES);
        const filesStore = tx.objectStore(STORE_WORKSPACE_FILES);
        const ws = sanitizeWorkspace(await reqToPromise(wsStore.get(workspaceId)));
        if (!ws) {
          tx.abort();
          return { ok: false, error: makeError('NOT_FOUND', `Workspace "${workspaceId}" not found.`) };
        }
        const existingFiles = await readWorkspaceFilesInTx(filesStore, workspaceId);
        const targets = existingFiles.filter((f) => f.relativePath.startsWith(prefix));
        if (targets.length === 0) {
          tx.abort();
          return {
            ok: false,
            error: makeError('NOT_FOUND', `Directory "${pathCheck.path}" not found or has no files.`),
          };
        }
        const remaining = existingFiles.filter((f) => !f.relativePath.startsWith(prefix));
        if (remaining.length === 0) {
          tx.abort();
          return {
            ok: false,
            error: makeError(
              'VALIDATION_FAILED',
              'Cannot delete directory because it contains the only remaining workspace files.'
            ),
          };
        }
        for (const t of targets) {
          filesStore.delete(t.fileKey);
        }
        const deletedSet = new Set(targets.map((t) => t.relativePath));
        const nextActive = deletedSet.has(ws.activeFile) ? remaining[0].relativePath : ws.activeFile;
        const nextEntry = deletedSet.has(ws.entryFile) ? remaining[0].relativePath : ws.entryFile;
        const nextWs: WorkspaceRecord = {
          ...ws,
          activeFile: nextActive,
          entryFile: nextEntry,
          revision: ws.revision + 1,
          updatedAt: new Date().toISOString(),
        };
        wsStore.put(nextWs);
        await txDone(tx);
        return {
          ok: true,
          data: {
            workspace: nextWs,
            files: remaining,
            deletedPaths: targets.map((t) => t.relativePath),
          },
        };
      } catch (err) {
        return { ok: false, error: classifyIDBError(err, 'Failed to delete workspace directory') };
      } finally {
        db?.close();
      }
    });

  const renameWorkspaceFile: WorkspaceStore['renameWorkspaceFile'] = (workspaceId, oldPath, newPath) =>
    enqueueKeyed(`ws:${workspaceId}`, async () => {
      if (!isAvailable()) {
        return { ok: false, error: makeError('IDB_UNAVAILABLE', 'IndexedDB is unavailable.') };
      }
      const oldCheck = validateAndNormalizeWorkspacePath(oldPath);
      const newCheck = validateAndNormalizeWorkspacePath(newPath);
      if (!oldCheck.ok) {
        return { ok: false, error: makeError('VALIDATION_FAILED', oldCheck.message) };
      }
      if (!newCheck.ok) {
        return { ok: false, error: makeError('VALIDATION_FAILED', newCheck.message) };
      }
      let db: IDBDatabase | null = null;
      try {
        db = await openDb();
        const tx = db.transaction([STORE_WORKSPACES, STORE_WORKSPACE_FILES], 'readwrite');
        const wsStore = tx.objectStore(STORE_WORKSPACES);
        const filesStore = tx.objectStore(STORE_WORKSPACE_FILES);
        const ws = sanitizeWorkspace(await reqToPromise(wsStore.get(workspaceId)));
        if (!ws) {
          tx.abort();
          return { ok: false, error: makeError('NOT_FOUND', `Workspace "${workspaceId}" not found.`) };
        }
        const existingFiles = await readWorkspaceFilesInTx(filesStore, workspaceId);
        const src = existingFiles.find((f) => f.relativePath === oldCheck.path);
        if (!src) {
          tx.abort();
          return { ok: false, error: makeError('NOT_FOUND', `File "${oldCheck.path}" not found.`) };
        }
        if (
          oldCheck.path !== newCheck.path &&
          existingFiles.some((f) => f.relativePath === newCheck.path)
        ) {
          tx.abort();
          return {
            ok: false,
            error: makeError('VALIDATION_FAILED', `File "${newCheck.path}" already exists.`),
          };
        }
        const now = new Date().toISOString();
        const moved: WorkspaceFileRecord = {
          ...src,
          fileKey: `${workspaceId}::${newCheck.path}`,
          relativePath: newCheck.path,
          revision: src.revision + 1,
          updatedAt: now,
        };
        if (oldCheck.path !== newCheck.path) {
          filesStore.delete(src.fileKey);
        }
        filesStore.put(moved);
        const nextWs: WorkspaceRecord = {
          ...ws,
          activeFile: ws.activeFile === oldCheck.path ? newCheck.path : ws.activeFile,
          entryFile: ws.entryFile === oldCheck.path ? newCheck.path : ws.entryFile,
          revision: ws.revision + 1,
          updatedAt: now,
        };
        wsStore.put(nextWs);
        await txDone(tx);
        const nextFiles = existingFiles
          .map((f) => (f.relativePath === oldCheck.path ? moved : f))
          .sort((a, b) => a.relativePath.localeCompare(b.relativePath));
        return { ok: true, data: { workspace: nextWs, files: nextFiles } };
      } catch (err) {
        return { ok: false, error: classifyIDBError(err, 'Failed to rename workspace file') };
      } finally {
        db?.close();
      }
    });

  const setWorkspaceActiveFile: WorkspaceStore['setWorkspaceActiveFile'] = (workspaceId, relativePath) =>
    enqueueKeyed(`ws:${workspaceId}`, async () => {
      if (!isAvailable()) {
        return { ok: false, error: makeError('IDB_UNAVAILABLE', 'IndexedDB is unavailable.') };
      }
      const pathCheck = validateAndNormalizeWorkspacePath(relativePath);
      if (!pathCheck.ok) {
        return { ok: false, error: makeError('VALIDATION_FAILED', pathCheck.message) };
      }
      let db: IDBDatabase | null = null;
      try {
        db = await openDb();
        const tx = db.transaction(STORE_WORKSPACES, 'readwrite');
        const wsStore = tx.objectStore(STORE_WORKSPACES);
        const ws = sanitizeWorkspace(await reqToPromise(wsStore.get(workspaceId)));
        if (!ws) {
          tx.abort();
          return { ok: false, error: makeError('NOT_FOUND', `Workspace "${workspaceId}" not found.`) };
        }
        const nextWs: WorkspaceRecord = {
          ...ws,
          activeFile: pathCheck.path,
          updatedAt: new Date().toISOString(),
        };
        wsStore.put(nextWs);
        await txDone(tx);
        return { ok: true, data: nextWs };
      } catch (err) {
        return { ok: false, error: classifyIDBError(err, 'Failed to set active workspace file') };
      } finally {
        db?.close();
      }
    });

  const syncWorkspaceRuntimeFiles: WorkspaceStore['syncWorkspaceRuntimeFiles'] = (params) =>
    enqueueKeyed(`ws:${params.workspaceId}`, async () => {
      if (!isAvailable()) {
        return { ok: false, error: makeError('IDB_UNAVAILABLE', 'IndexedDB is unavailable.') };
      }
      const protectedSet = new Set(params.protectedPaths ?? []);
      const validIncoming = new Map<string, { content: string; sizeBytes: number }>();

      for (const item of params.runtimeFiles) {
        const pathCheck = validateAndNormalizeWorkspacePath(item.relativePath);
        if (!pathCheck.ok) continue;
        if (protectedSet.has(pathCheck.path)) continue;
        const contentCheck = validateWorkspaceFileContent(item.content);
        if (!contentCheck.ok) continue;
        validIncoming.set(pathCheck.path, {
          content: item.content,
          sizeBytes: contentCheck.sizeBytes,
        });
      }

      let db: IDBDatabase | null = null;
      try {
        db = await openDb();
        const tx = db.transaction([STORE_WORKSPACES, STORE_WORKSPACE_FILES], 'readwrite');
        const wsStore = tx.objectStore(STORE_WORKSPACES);
        const filesStore = tx.objectStore(STORE_WORKSPACE_FILES);
        const ws = sanitizeWorkspace(await reqToPromise(wsStore.get(params.workspaceId)));
        if (!ws) {
          tx.abort();
          return {
            ok: false,
            error: makeError('NOT_FOUND', `Workspace "${params.workspaceId}" not found.`),
          };
        }

        const existingFiles = await readWorkspaceFilesInTx(filesStore, params.workspaceId);
        const existingMap = new Map(existingFiles.map((f) => [f.relativePath, f]));
        const now = new Date().toISOString();
        const changedPaths: string[] = [];
        const resultingFiles: WorkspaceFileRecord[] = [];

        // Keep protected files untouched
        for (const f of existingFiles) {
          if (protectedSet.has(f.relativePath)) {
            resultingFiles.push(f);
          }
        }

        // Upsert runtime-created or modified files
        for (const [relPath, incoming] of validIncoming.entries()) {
          if (resultingFiles.length >= WORKSPACE_MAX_FILES) break;
          const prev = existingMap.get(relPath);
          if (!prev || prev.content !== incoming.content) {
            const updated: WorkspaceFileRecord = {
              fileKey: `${params.workspaceId}::${relPath}`,
              workspaceId: params.workspaceId,
              relativePath: relPath,
              content: incoming.content,
              sizeBytes: incoming.sizeBytes,
              revision: (prev?.revision ?? 0) + 1,
              updatedAt: now,
            };
            filesStore.put(updated);
            resultingFiles.push(updated);
            changedPaths.push(relPath);
          } else {
            resultingFiles.push(prev);
          }
        }

        // Remove files deleted by runtime execution (excluding protected paths & entryFile if last)
        for (const prev of existingFiles) {
          if (protectedSet.has(prev.relativePath)) continue;
          if (!validIncoming.has(prev.relativePath)) {
            filesStore.delete(prev.fileKey);
            changedPaths.push(prev.relativePath);
          }
        }

        const totalBytes = resultingFiles.reduce((s, f) => s + f.sizeBytes, 0);
        if (totalBytes > WORKSPACE_MAX_TOTAL_BYTES) {
          tx.abort();
          return {
            ok: false,
            error: makeError('IDB_QUOTA', 'Synced workspace exceeds 10 MB size limit.'),
          };
        }

        const nextWs: WorkspaceRecord =
          changedPaths.length > 0
            ? {
                ...ws,
                revision: ws.revision + 1,
                updatedAt: now,
              }
            : ws;
        if (changedPaths.length > 0) {
          wsStore.put(nextWs);
        }
        await txDone(tx);
        return {
          ok: true,
          data: {
            workspace: nextWs,
            files: resultingFiles.sort((a, b) => a.relativePath.localeCompare(b.relativePath)),
            changedPaths,
          },
        };
      } catch (err) {
        return { ok: false, error: classifyIDBError(err, 'Failed to sync runtime files') };
      } finally {
        db?.close();
      }
    });

  const recordSubmission: WorkspaceStore['recordSubmission'] = (submission) =>
    enqueueKeyed(`sub:${submission.targetKey}`, async () => {
      if (!isAvailable()) {
        return { ok: false, error: makeError('IDB_UNAVAILABLE', 'IndexedDB is unavailable.') };
      }
      let db: IDBDatabase | null = null;
      try {
        db = await openDb();
        const tx = db.transaction(STORE_SUBMISSIONS, 'readwrite');
        const store = tx.objectStore(STORE_SUBMISSIONS);
        const all = (await reqToPromise(store.getAll())) as SubmissionRecord[];
        const forTarget = all.filter((s) => s.targetKey === submission.targetKey);
        const maxAttempt = forTarget.reduce((m, s) => Math.max(m, s.attemptNumber ?? 0), 0);
        const now = new Date().toISOString();
        const record: SubmissionRecord = {
          ...submission,
          submissionId: `${submission.targetKey}::${maxAttempt + 1}::${Date.now()}`,
          attemptNumber: maxAttempt + 1,
          submittedAt: now,
        };
        store.put(record);
        await txDone(tx);
        return { ok: true, data: record };
      } catch (err) {
        return { ok: false, error: classifyIDBError(err, 'Failed to record submission') };
      } finally {
        db?.close();
      }
    });

  const getSubmissionsForTarget: WorkspaceStore['getSubmissionsForTarget'] = async (targetKey) => {
    if (!isAvailable()) {
      return { ok: false, error: makeError('IDB_UNAVAILABLE', 'IndexedDB is unavailable.') };
    }
    let db: IDBDatabase | null = null;
    try {
      db = await openDb();
      const tx = db.transaction(STORE_SUBMISSIONS, 'readonly');
      const all = (await reqToPromise(tx.objectStore(STORE_SUBMISSIONS).getAll())) as SubmissionRecord[];
      await txDone(tx);
      const list = all
        .filter((s) => s.targetKey === targetKey)
        .sort((a, b) => b.attemptNumber - a.attemptNumber);
      return { ok: true, data: list };
    } catch (err) {
      return { ok: false, error: classifyIDBError(err, 'Failed to load submissions') };
    } finally {
      db?.close();
    }
  };

  const recordExecution: WorkspaceStore['recordExecution'] = (entry) =>
    enqueueKeyed(`exec:${entry.targetKey}`, async () => {
      if (!isAvailable()) {
        return { ok: false, error: makeError('IDB_UNAVAILABLE', 'IndexedDB is unavailable.') };
      }
      let db: IDBDatabase | null = null;
      try {
        db = await openDb();
        const tx = db.transaction(STORE_EXECUTION_HISTORY, 'readwrite');
        const store = tx.objectStore(STORE_EXECUTION_HISTORY);
        const all = (await reqToPromise(store.getAll())) as ExecutionHistoryRecord[];
        const forTarget = all
          .filter((e) => e.targetKey === entry.targetKey)
          .sort((a, b) => Date.parse(b.executedAt) - Date.parse(a.executedAt));

        // Prune oldest beyond MAX_EXECUTIONS_PER_TARGET - 1
        for (const stale of forTarget.slice(MAX_EXECUTIONS_PER_TARGET - 1)) {
          store.delete(stale.execId);
        }

        const now = new Date().toISOString();
        const record: ExecutionHistoryRecord = {
          ...entry,
          stdout: entry.stdout.slice(0, 64_000),
          stderr: entry.stderr.slice(0, 64_000),
          execId: `${entry.targetKey}::${Date.now()}::${Math.random().toString(36).slice(2, 7)}`,
          executedAt: now,
        };
        store.put(record);
        await txDone(tx);
        return { ok: true, data: record };
      } catch (err) {
        return { ok: false, error: classifyIDBError(err, 'Failed to record execution history') };
      } finally {
        db?.close();
      }
    });

  const getExecutionsForTarget: WorkspaceStore['getExecutionsForTarget'] = async (targetKey) => {
    if (!isAvailable()) {
      return { ok: false, error: makeError('IDB_UNAVAILABLE', 'IndexedDB is unavailable.') };
    }
    let db: IDBDatabase | null = null;
    try {
      db = await openDb();
      const tx = db.transaction(STORE_EXECUTION_HISTORY, 'readonly');
      const all = (await reqToPromise(
        tx.objectStore(STORE_EXECUTION_HISTORY).getAll()
      )) as ExecutionHistoryRecord[];
      await txDone(tx);
      const list = all
        .filter((e) => e.targetKey === targetKey)
        .sort((a, b) => Date.parse(b.executedAt) - Date.parse(a.executedAt));
      return { ok: true, data: list };
    } catch (err) {
      return { ok: false, error: classifyIDBError(err, 'Failed to load execution history') };
    } finally {
      db?.close();
    }
  };

  const migrateFromLearnerState: WorkspaceStore['migrateFromLearnerState'] = (learnerState) =>
    enqueueKeyed('migration', async () => {
      if (!isAvailable()) {
        return { ok: false, error: makeError('IDB_UNAVAILABLE', 'IndexedDB is unavailable.') };
      }
      let db: IDBDatabase | null = null;
      try {
        db = await openDb();
        const tx = db.transaction(
          [
            STORE_MIGRATION_META,
            STORE_EDITOR_DRAFTS,
            STORE_WORKSPACES,
            STORE_WORKSPACE_FILES,
            STORE_SUBMISSIONS,
          ],
          'readwrite'
        );
        const metaStore = tx.objectStore(STORE_MIGRATION_META);
        const existingCheckpoint = (await reqToPromise(
          metaStore.get(MIGRATION_CHECKPOINT_KEY)
        )) as MigrationCheckpointRecord | undefined;

        if (existingCheckpoint) {
          await txDone(tx);
          return { ok: true, data: existingCheckpoint };
        }

        const draftStore = tx.objectStore(STORE_EDITOR_DRAFTS);
        const wsStore = tx.objectStore(STORE_WORKSPACES);
        const filesStore = tx.objectStore(STORE_WORKSPACE_FILES);
        const subStore = tx.objectStore(STORE_SUBMISSIONS);

        const existingDrafts = new Set(
          ((await reqToPromise(draftStore.getAll())) as EditorDraftRecord[]).map((d) => d.draftId)
        );
        const existingWsIds = new Set(
          ((await reqToPromise(wsStore.getAll())) as WorkspaceRecord[]).map((w) => w.workspaceId)
        );
        const existingSubTargets = new Set(
          ((await reqToPromise(subStore.getAll())) as SubmissionRecord[]).map((s) => s.targetKey)
        );

        let migratedDrafts = 0;
        let migratedWorkspaces = 0;
        let migratedSubmissions = 0;
        const now = new Date().toISOString();

        for (const [lessonId, rec] of Object.entries(learnerState.lessonProgress)) {
          if (rec.experimentDraftCode !== undefined) {
            const draftId = buildExperimentDraftId(lessonId);
            if (!existingDrafts.has(draftId)) {
              draftStore.put({
                draftId,
                scope: 'experiment',
                lessonId,
                content: rec.experimentDraftCode,
                isEmptyIntentional: rec.experimentDraftCode === '',
                revision: 1,
                updatedAt: rec.lastVisitedAt || now,
              } satisfies EditorDraftRecord);
              migratedDrafts += 1;
            }
          }

          const migrateResultMap = (
            map: typeof rec.practiceResults,
            scope: 'exercise' | 'assessment'
          ) => {
            for (const [exId, attempt] of Object.entries(map)) {
              if (attempt.lastAnswer !== undefined) {
                const draftId = buildExerciseDraftId(scope, lessonId, exId);
                if (!existingDrafts.has(draftId)) {
                  draftStore.put({
                    draftId,
                    scope,
                    lessonId,
                    exerciseId: exId,
                    content: attempt.lastAnswer,
                    isEmptyIntentional: attempt.lastAnswer === '',
                    revision: 1,
                    updatedAt: attempt.lastUpdatedAt || now,
                  } satisfies EditorDraftRecord);
                  migratedDrafts += 1;
                }
                if (attempt.attempts > 0) {
                  const targetKey = buildExerciseTargetKey(lessonId, exId);
                  if (!existingSubTargets.has(targetKey)) {
                    subStore.put({
                      submissionId: `${targetKey}::1::migrated`,
                      targetKey,
                      attemptNumber: attempt.attempts,
                      answer: attempt.lastAnswer,
                      passed: attempt.solved,
                      feedback: attempt.solved
                        ? 'Migrated accepted submission from local learner state.'
                        : 'Migrated previous attempt from local learner state.',
                      hintsUsed: attempt.hintsUsed,
                      questionVersion: attempt.recordedQuestionVersion,
                      gradingMode: attempt.gradingMode,
                      pendingHumanReview: attempt.pendingHumanReview,
                      submittedAt: attempt.lastUpdatedAt || now,
                    } satisfies SubmissionRecord);
                    migratedSubmissions += 1;
                  }
                }
              }
            }
          };

          migrateResultMap(rec.practiceResults, 'exercise');
          migrateResultMap(rec.assessmentResults, 'assessment');
        }

        for (const [milestoneId, ms] of Object.entries(learnerState.capstoneMilestones)) {
          if (typeof ms.code === 'string' && ms.code.length > 0) {
            const workspaceId = buildCapstoneWorkspaceId(milestoneId);
            if (!existingWsIds.has(workspaceId)) {
              const entryFile = `${milestoneId}_main.py`;
              wsStore.put({
                workspaceId,
                kind: 'capstone-milestone',
                title: `Capstone ${milestoneId.toUpperCase()}`,
                bookId: 'python',
                milestoneId,
                entryFile,
                activeFile: entryFile,
                revision: 1,
                createdAt: ms.updatedAt || now,
                updatedAt: ms.updatedAt || now,
              } satisfies WorkspaceRecord);
              filesStore.put({
                fileKey: `${workspaceId}::${entryFile}`,
                workspaceId,
                relativePath: entryFile,
                content: ms.code,
                sizeBytes: new TextEncoder().encode(ms.code).byteLength,
                revision: 1,
                updatedAt: ms.updatedAt || now,
              } satisfies WorkspaceFileRecord);
              migratedWorkspaces += 1;
            }
          }
        }

        const checkpoint: MigrationCheckpointRecord = {
          key: MIGRATION_CHECKPOINT_KEY,
          version: 1,
          completedAt: now,
          migratedDrafts,
          migratedWorkspaces,
          migratedSubmissions,
        };
        metaStore.put(checkpoint);
        await txDone(tx);
        return { ok: true, data: checkpoint };
      } catch (err) {
        return { ok: false, error: classifyIDBError(err, 'Failed to migrate learner state') };
      } finally {
        db?.close();
      }
    });

  const clearAll: WorkspaceStore['clearAll'] = async () => {
    if (!isAvailable()) {
      return { ok: false, error: makeError('IDB_UNAVAILABLE', 'IndexedDB is unavailable.') };
    }
    let db: IDBDatabase | null = null;
    try {
      db = await openDb();
      const tx = db.transaction(
        [
          STORE_WORKSPACES,
          STORE_WORKSPACE_FILES,
          STORE_EDITOR_DRAFTS,
          STORE_SUBMISSIONS,
          STORE_EXECUTION_HISTORY,
          STORE_MIGRATION_META,
        ],
        'readwrite'
      );
      tx.objectStore(STORE_WORKSPACES).clear();
      tx.objectStore(STORE_WORKSPACE_FILES).clear();
      tx.objectStore(STORE_EDITOR_DRAFTS).clear();
      tx.objectStore(STORE_SUBMISSIONS).clear();
      tx.objectStore(STORE_EXECUTION_HISTORY).clear();
      tx.objectStore(STORE_MIGRATION_META).clear();
      await txDone(tx);
      return { ok: true, data: undefined };
    } catch (err) {
      return { ok: false, error: classifyIDBError(err, 'Failed to clear workspace store') };
    } finally {
      db?.close();
    }
  };

  return {
    isAvailable,
    getDraft,
    getAllDrafts,
    saveDraft,
    ensureWorkspace,
    getWorkspaceWithFiles,
    saveWorkspaceFile,
    deleteWorkspaceFile,
    deleteWorkspaceDirectory,
    renameWorkspaceFile,
    setWorkspaceActiveFile,
    syncWorkspaceRuntimeFiles,
    recordSubmission,
    getSubmissionsForTarget,
    recordExecution,
    getExecutionsForTarget,
    migrateFromLearnerState,
    clearAll,
  };
}
