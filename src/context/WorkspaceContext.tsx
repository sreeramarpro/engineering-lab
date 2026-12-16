'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useLearner } from '@/context/LearnerContext';
import { filterSafeRuntimeFiles } from '@/lib/workspace/pyodideSync';
import {
  createIndexedDBWorkspaceStore,
  WorkspaceStore,
} from '@/lib/workspace/workspaceStore';
import type {
  DraftScope,
  EditorDraftRecord,
  ExecutionHistoryRecord,
  RuntimeFileEntry,
  SubmissionRecord,
  WorkspaceActionResult,
  WorkspaceConflictInfo,
  WorkspaceErrorInfo,
  WorkspaceFileRecord,
  WorkspaceRecord,
  WorkspaceSaveStatus,
} from '@/types/workspace';

const AUTOSAVE_DEBOUNCE_MS = 350;
const BROADCAST_CHANNEL_NAME = 'engineering-lab-workspace-sync';

type SyncMessage =
  | { kind: 'draft-updated'; senderId: string; draftId: string; revision: number }
  | { kind: 'workspace-updated'; senderId: string; workspaceId: string; revision: number };

interface PendingDraftWrite {
  draftId: string;
  scope: DraftScope;
  content: string;
  bookId?: string;
  lessonId?: string;
  exerciseId?: string;
  milestoneId?: string;
  expectedRevision?: number;
}

interface PendingFileWrite {
  workspaceId: string;
  relativePath: string;
  content: string;
  expectedWorkspaceRevision?: number;
}

export interface WorkspaceStateBundle {
  workspace: WorkspaceRecord;
  files: WorkspaceFileRecord[];
}

export interface WorkspaceContextValue {
  workspaceHydrated: boolean;
  saveStatus: WorkspaceSaveStatus;
  saveError: WorkspaceErrorInfo | null;
  lastSavedAt: string | null;
  hasPendingWrites: boolean;
  conflicts: WorkspaceConflictInfo[];
  getDraft: (draftId: string) => EditorDraftRecord | undefined;
  saveDraft: (params: {
    draftId: string;
    scope: DraftScope;
    content: string;
    bookId?: string;
    lessonId?: string;
    exerciseId?: string;
    milestoneId?: string;
  }) => void;
  ensureWorkspace: (params: {
    workspaceId: string;
    kind: WorkspaceRecord['kind'];
    title: string;
    entryFile: string;
    starterContent: string;
    bookId?: string;
    lessonId?: string;
    milestoneId?: string;
  }) => Promise<WorkspaceActionResult<WorkspaceStateBundle>>;
  getWorkspace: (workspaceId: string) => WorkspaceStateBundle | undefined;
  saveWorkspaceFile: (workspaceId: string, relativePath: string, content: string) => void;
  createWorkspaceFile: (
    workspaceId: string,
    relativePath: string,
    content?: string
  ) => Promise<WorkspaceActionResult<WorkspaceStateBundle>>;
  deleteWorkspaceFile: (
    workspaceId: string,
    relativePath: string
  ) => Promise<WorkspaceActionResult<WorkspaceStateBundle>>;
  deleteWorkspaceDirectory: (
    workspaceId: string,
    dirPath: string
  ) => Promise<WorkspaceActionResult<WorkspaceStateBundle>>;
  renameWorkspaceFile: (
    workspaceId: string,
    oldPath: string,
    newPath: string
  ) => Promise<WorkspaceActionResult<WorkspaceStateBundle>>;
  setWorkspaceActiveFile: (workspaceId: string, relativePath: string) => Promise<void>;
  syncRuntimeFiles: (
    workspaceId: string,
    runtimeFiles: RuntimeFileEntry[]
  ) => Promise<WorkspaceActionResult<{ bundle: WorkspaceStateBundle; changedPaths: string[] }>>;
  recordSubmission: (
    submission: Omit<SubmissionRecord, 'submissionId' | 'attemptNumber' | 'submittedAt'>
  ) => Promise<SubmissionRecord | null>;
  loadSubmissions: (targetKey: string) => Promise<SubmissionRecord[]>;
  getCachedSubmissions: (targetKey: string) => SubmissionRecord[];
  recordExecution: (
    entry: Omit<ExecutionHistoryRecord, 'execId' | 'executedAt'>
  ) => Promise<ExecutionHistoryRecord | null>;
  loadExecutions: (targetKey: string) => Promise<ExecutionHistoryRecord[]>;
  getCachedExecutions: (targetKey: string) => ExecutionHistoryRecord[];
  resolveConflict: (
    entityId: string,
    resolution: 'keep-local' | 'accept-remote'
  ) => Promise<void>;
  retryFailedSaves: () => Promise<void>;
  flushPendingWrites: () => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function WorkspaceProvider({
  children,
  injectedStore,
}: {
  children: React.ReactNode;
  injectedStore?: WorkspaceStore;
}) {
  const { state: learnerState, hydrated: learnerHydrated } = useLearner();
  const store = useMemo(
    () => injectedStore ?? createIndexedDBWorkspaceStore(),
    [injectedStore]
  );

  const tabIdRef = useRef<string>('');
  const channelRef = useRef<BroadcastChannel | null>(null);

  const [workspaceHydrated, setWorkspaceHydrated] = useState(false);
  const [saveStatus, setSaveStatus] = useState<WorkspaceSaveStatus>('saved');
  const [saveError, setSaveError] = useState<WorkspaceErrorInfo | null>(null);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [hasPendingWrites, setHasPendingWrites] = useState(false);
  const [conflicts, setConflicts] = useState<WorkspaceConflictInfo[]>([]);

  const [draftsById, setDraftsById] = useState<Record<string, EditorDraftRecord>>({});
  const draftsRef = useRef<Record<string, EditorDraftRecord>>({});

  const [workspacesById, setWorkspacesById] = useState<Record<string, WorkspaceStateBundle>>({});
  const workspacesRef = useRef<Record<string, WorkspaceStateBundle>>({});

  const [submissionsByTarget, setSubmissionsByTarget] = useState<
    Record<string, SubmissionRecord[]>
  >({});
  const [executionsByTarget, setExecutionsByTarget] = useState<
    Record<string, ExecutionHistoryRecord[]>
  >({});

  const pendingDraftsRef = useRef<Map<string, PendingDraftWrite>>(new Map());
  const pendingFilesRef = useRef<Map<string, PendingFileWrite>>(new Map());
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const postSyncMessage = useCallback((msg: SyncMessage) => {
    try {
      channelRef.current?.postMessage(msg);
    } catch {
      // BroadcastChannel may be closed or unavailable
    }
  }, []);

  const refreshPendingFlag = useCallback(() => {
    setHasPendingWrites(
      pendingDraftsRef.current.size > 0 || pendingFilesRef.current.size > 0
    );
  }, []);

  const flushPendingWrites = useCallback(async () => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }

    const draftEntries = Array.from(pendingDraftsRef.current.values());
    const fileEntries = Array.from(pendingFilesRef.current.values());
    if (draftEntries.length === 0 && fileEntries.length === 0) {
      refreshPendingFlag();
      return;
    }

    setSaveStatus('saving');
    let hadError: WorkspaceErrorInfo | null = null;

    for (const item of draftEntries) {
      const res = await store.saveDraft({
        draftId: item.draftId,
        scope: item.scope,
        content: item.content,
        bookId: item.bookId,
        lessonId: item.lessonId,
        exerciseId: item.exerciseId,
        milestoneId: item.milestoneId,
        expectedRevision: item.expectedRevision,
      });

      if (res.ok) {
        // Only clear pending if content hasn't changed while async IDB write was in flight
        const latestPending = pendingDraftsRef.current.get(item.draftId);
        if (latestPending && latestPending.content === item.content) {
          pendingDraftsRef.current.delete(item.draftId);
        }
        draftsRef.current = { ...draftsRef.current, [item.draftId]: res.data };
        setDraftsById((prev) => ({ ...prev, [item.draftId]: res.data }));
        setLastSavedAt(res.data.updatedAt);
        postSyncMessage({
          kind: 'draft-updated',
          senderId: tabIdRef.current,
          draftId: item.draftId,
          revision: res.data.revision,
        });
      } else if (res.error.code === 'CONFLICT') {
        pendingDraftsRef.current.delete(item.draftId);
        const remoteRes = await store.getDraft(item.draftId);
        const remote = remoteRes.ok ? remoteRes.data : null;
        setConflicts((prev) => {
          const filtered = prev.filter(
            (c) => !(c.entityKind === 'draft' && c.entityId === item.draftId)
          );
          return [
            ...filtered,
            {
              entityKind: 'draft',
              entityId: item.draftId,
              localContent: item.content,
              remoteContent: remote?.content,
              localRevision: item.expectedRevision ?? 0,
              remoteRevision: remote?.revision ?? 0,
              detectedAt: new Date().toISOString(),
            },
          ];
        });
      } else {
        hadError = res.error;
      }
    }

    for (const fileItem of fileEntries) {
      const key = `${fileItem.workspaceId}::${fileItem.relativePath}`;
      const res = await store.saveWorkspaceFile({
        workspaceId: fileItem.workspaceId,
        relativePath: fileItem.relativePath,
        content: fileItem.content,
        expectedWorkspaceRevision: fileItem.expectedWorkspaceRevision,
      });
      if (res.ok) {
        const latestPending = pendingFilesRef.current.get(key);
        if (latestPending && latestPending.content === fileItem.content) {
          pendingFilesRef.current.delete(key);
        }
        setWorkspacesById((prev) => {
          const cur = prev[fileItem.workspaceId];
          const nextFiles = cur
            ? cur.files.some((f) => f.relativePath === res.data.file.relativePath)
              ? cur.files.map((f) =>
                  f.relativePath === res.data.file.relativePath ? res.data.file : f
                )
              : [...cur.files, res.data.file].sort((a, b) =>
                  a.relativePath.localeCompare(b.relativePath)
                )
            : [res.data.file];
          const updatedBundle = { workspace: res.data.workspace, files: nextFiles };
          workspacesRef.current = {
            ...workspacesRef.current,
            [fileItem.workspaceId]: updatedBundle,
          };
          return { ...prev, [fileItem.workspaceId]: updatedBundle };
        });
        setLastSavedAt(res.data.file.updatedAt);
        postSyncMessage({
          kind: 'workspace-updated',
          senderId: tabIdRef.current,
          workspaceId: fileItem.workspaceId,
          revision: res.data.workspace.revision,
        });
      } else if (res.error.code === 'CONFLICT') {
        pendingFilesRef.current.delete(key);
        const remoteRes = await store.getWorkspaceWithFiles(fileItem.workspaceId);
        const remoteWs = remoteRes.ok ? remoteRes.data : null;
        const remoteFile = remoteWs?.files.find((f) => f.relativePath === fileItem.relativePath);
        setConflicts((prev) => {
          const filtered = prev.filter(
            (c) => !(c.entityKind === 'workspace' && c.entityId === key)
          );
          return [
            ...filtered,
            {
              entityKind: 'workspace',
              entityId: key,
              localContent: fileItem.content,
              remoteContent: remoteFile?.content,
              localRevision: fileItem.expectedWorkspaceRevision ?? 0,
              remoteRevision: remoteWs?.workspace.revision ?? 0,
              detectedAt: new Date().toISOString(),
            },
          ];
        });
      } else {
        hadError = res.error;
      }
    }

    refreshPendingFlag();
    if (hadError) {
      setSaveStatus('error');
      setSaveError(hadError);
    } else if (pendingDraftsRef.current.size === 0 && pendingFilesRef.current.size === 0) {
      setSaveStatus('saved');
      setSaveError(null);
    }
  }, [postSyncMessage, refreshPendingFlag, store]);

  const scheduleDebouncedFlush = useCallback(() => {
    refreshPendingFlag();
    setSaveStatus('saving');
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = setTimeout(() => {
      void flushPendingWrites();
    }, AUTOSAVE_DEBOUNCE_MS);
  }, [flushPendingWrites, refreshPendingFlag]);

  // Initial hydration + idempotent migration from localStorage LearnerState
  useEffect(() => {
    if (!learnerHydrated) return;
    let active = true;
    const init = async () => {
      if (store.isAvailable()) {
        await store.migrateFromLearnerState(learnerState);
        const draftsRes = await store.getAllDrafts();
        if (!active) return;
        if (draftsRes.ok) {
          const map: Record<string, EditorDraftRecord> = {};
          for (const d of draftsRes.data) {
            map[d.draftId] = d;
          }
          draftsRef.current = map;
          setDraftsById(map);
        } else {
          setSaveStatus('error');
          setSaveError(draftsRes.error);
        }
      }
      if (active) setWorkspaceHydrated(true);
    };
    void init();
    return () => {
      active = false;
    };
  }, [learnerHydrated, learnerState, store]);

  // Multi-tab BroadcastChannel listener
  useEffect(() => {
    if (!tabIdRef.current) {
      tabIdRef.current = `tab-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    }
    if (typeof BroadcastChannel === 'undefined') return;
    const ch = new BroadcastChannel(BROADCAST_CHANNEL_NAME);
    channelRef.current = ch;

    ch.onmessage = (event: MessageEvent<SyncMessage>) => {
      const msg = event.data;
      if (!msg || msg.senderId === tabIdRef.current) return;

      if (msg.kind === 'draft-updated') {
        if (pendingDraftsRef.current.has(msg.draftId)) return;
        void store.getDraft(msg.draftId).then((res) => {
          if (res.ok && res.data && !pendingDraftsRef.current.has(msg.draftId)) {
            draftsRef.current = { ...draftsRef.current, [msg.draftId]: res.data };
            setDraftsById((prev) => ({ ...prev, [msg.draftId]: res.data! }));
          }
        });
      } else if (msg.kind === 'workspace-updated') {
        const hasPendingForWs = Array.from(pendingFilesRef.current.values()).some(
          (p) => p.workspaceId === msg.workspaceId
        );
        if (hasPendingForWs) return;
        void store.getWorkspaceWithFiles(msg.workspaceId).then((res) => {
          if (res.ok && res.data) {
            workspacesRef.current = {
              ...workspacesRef.current,
              [msg.workspaceId]: res.data,
            };
            setWorkspacesById((prev) => ({ ...prev, [msg.workspaceId]: res.data! }));
          }
        });
      }
    };

    return () => {
      ch.close();
      if (channelRef.current === ch) channelRef.current = null;
    };
  }, [store]);

  // Flush pending writes on visibilitychange, pagehide, beforeunload, and unmount
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        void flushPendingWrites();
      }
    };
    const onPageHide = () => {
      void flushPendingWrites();
    };
    const onBeforeUnload = () => {
      void flushPendingWrites();
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('beforeunload', onBeforeUnload);
      void flushPendingWrites();
    };
  }, [flushPendingWrites]);

  const getDraft = useCallback(
    (draftId: string) => draftsById[draftId],
    [draftsById]
  );

  const saveDraft: WorkspaceContextValue['saveDraft'] = useCallback(
    (params) => {
      const existing = draftsRef.current[params.draftId];
      const nextDraft: EditorDraftRecord = {
        draftId: params.draftId,
        scope: params.scope,
        bookId: params.bookId,
        lessonId: params.lessonId,
        exerciseId: params.exerciseId,
        milestoneId: params.milestoneId,
        content: params.content,
        isEmptyIntentional: params.content === '',
        revision: existing?.revision ?? 0,
        updatedAt: new Date().toISOString(),
      };
      draftsRef.current = { ...draftsRef.current, [params.draftId]: nextDraft };
      setDraftsById((prev) => ({ ...prev, [params.draftId]: nextDraft }));

      pendingDraftsRef.current.set(params.draftId, {
        ...params,
        expectedRevision: existing?.revision,
      });
      scheduleDebouncedFlush();
    },
    [scheduleDebouncedFlush]
  );

  const ensureWorkspace: WorkspaceContextValue['ensureWorkspace'] = useCallback(
    async (params) => {
      const cached = workspacesRef.current[params.workspaceId];
      if (cached) {
        return { ok: true, data: cached };
      }
      const res = await store.ensureWorkspace(params);
      if (res.ok) {
        workspacesRef.current = { ...workspacesRef.current, [params.workspaceId]: res.data };
        setWorkspacesById((prev) => ({ ...prev, [params.workspaceId]: res.data }));
      } else {
        setSaveStatus('error');
        setSaveError(res.error);
      }
      return res;
    },
    [store]
  );

  const getWorkspace = useCallback(
    (workspaceId: string) => workspacesById[workspaceId],
    [workspacesById]
  );

  const saveWorkspaceFile: WorkspaceContextValue['saveWorkspaceFile'] = useCallback(
    (workspaceId, relativePath, content) => {
      const bundle = workspacesRef.current[workspaceId];
      const now = new Date().toISOString();
      if (bundle) {
        const nextFiles = bundle.files.map((f) =>
          f.relativePath === relativePath
            ? {
                ...f,
                content,
                sizeBytes: new TextEncoder().encode(content).byteLength,
                updatedAt: now,
              }
            : f
        );
        const updated = { workspace: bundle.workspace, files: nextFiles };
        workspacesRef.current = { ...workspacesRef.current, [workspaceId]: updated };
        setWorkspacesById((prev) => ({ ...prev, [workspaceId]: updated }));
      }
      pendingFilesRef.current.set(`${workspaceId}::${relativePath}`, {
        workspaceId,
        relativePath,
        content,
        expectedWorkspaceRevision: bundle?.workspace.revision,
      });
      scheduleDebouncedFlush();
    },
    [scheduleDebouncedFlush]
  );

  const createWorkspaceFile: WorkspaceContextValue['createWorkspaceFile'] = useCallback(
    async (workspaceId, relativePath, content = '') => {
      await flushPendingWrites();
      setSaveStatus('saving');
      const res = await store.saveWorkspaceFile({
        workspaceId,
        relativePath,
        content,
      });
      if (!res.ok) {
        setSaveStatus('error');
        setSaveError(res.error);
        return res;
      }
      const fullRes = await store.getWorkspaceWithFiles(workspaceId);
      if (fullRes.ok && fullRes.data) {
        workspacesRef.current = { ...workspacesRef.current, [workspaceId]: fullRes.data };
        setWorkspacesById((prev) => ({ ...prev, [workspaceId]: fullRes.data! }));
        setSaveStatus('saved');
        setSaveError(null);
        setLastSavedAt(fullRes.data.workspace.updatedAt);
        postSyncMessage({
          kind: 'workspace-updated',
          senderId: tabIdRef.current,
          workspaceId,
          revision: fullRes.data.workspace.revision,
        });
        return { ok: true, data: fullRes.data };
      }
      return {
        ok: false,
        error: fullRes.ok
          ? { code: 'NOT_FOUND', message: 'Workspace not found.', at: new Date().toISOString() }
          : fullRes.error,
      };
    },
    [flushPendingWrites, postSyncMessage, store]
  );

  const deleteWorkspaceFile: WorkspaceContextValue['deleteWorkspaceFile'] = useCallback(
    async (workspaceId, relativePath) => {
      pendingFilesRef.current.delete(`${workspaceId}::${relativePath}`);
      refreshPendingFlag();
      await flushPendingWrites();
      setSaveStatus('saving');
      const res = await store.deleteWorkspaceFile(workspaceId, relativePath);
      if (!res.ok) {
        setSaveStatus('error');
        setSaveError(res.error);
        return res;
      }
      workspacesRef.current = { ...workspacesRef.current, [workspaceId]: res.data };
      setWorkspacesById((prev) => ({ ...prev, [workspaceId]: res.data }));
      setSaveStatus('saved');
      setSaveError(null);
      setLastSavedAt(res.data.workspace.updatedAt);
      postSyncMessage({
        kind: 'workspace-updated',
        senderId: tabIdRef.current,
        workspaceId,
        revision: res.data.workspace.revision,
      });
      return res;
    },
    [flushPendingWrites, postSyncMessage, refreshPendingFlag, store]
  );

  const deleteWorkspaceDirectory: WorkspaceContextValue['deleteWorkspaceDirectory'] = useCallback(
    async (workspaceId, dirPath) => {
      const normalizedPrefix = `${dirPath.trim()}/`;
      for (const key of Array.from(pendingFilesRef.current.keys())) {
        if (key.startsWith(`${workspaceId}::${normalizedPrefix}`)) {
          pendingFilesRef.current.delete(key);
        }
      }
      refreshPendingFlag();
      await flushPendingWrites();
      setSaveStatus('saving');
      const res = await store.deleteWorkspaceDirectory(workspaceId, dirPath);
      if (!res.ok) {
        setSaveStatus('error');
        setSaveError(res.error);
        return res;
      }
      const bundle: WorkspaceStateBundle = {
        workspace: res.data.workspace,
        files: res.data.files,
      };
      workspacesRef.current = { ...workspacesRef.current, [workspaceId]: bundle };
      setWorkspacesById((prev) => ({ ...prev, [workspaceId]: bundle }));
      setSaveStatus('saved');
      setSaveError(null);
      setLastSavedAt(bundle.workspace.updatedAt);
      postSyncMessage({
        kind: 'workspace-updated',
        senderId: tabIdRef.current,
        workspaceId,
        revision: bundle.workspace.revision,
      });
      return { ok: true, data: bundle };
    },
    [flushPendingWrites, postSyncMessage, refreshPendingFlag, store]
  );

  const renameWorkspaceFile: WorkspaceContextValue['renameWorkspaceFile'] = useCallback(
    async (workspaceId, oldPath, newPath) => {
      await flushPendingWrites();
      setSaveStatus('saving');
      const res = await store.renameWorkspaceFile(workspaceId, oldPath, newPath);
      if (!res.ok) {
        setSaveStatus('error');
        setSaveError(res.error);
        return res;
      }
      workspacesRef.current = { ...workspacesRef.current, [workspaceId]: res.data };
      setWorkspacesById((prev) => ({ ...prev, [workspaceId]: res.data }));
      setSaveStatus('saved');
      setSaveError(null);
      setLastSavedAt(res.data.workspace.updatedAt);
      postSyncMessage({
        kind: 'workspace-updated',
        senderId: tabIdRef.current,
        workspaceId,
        revision: res.data.workspace.revision,
      });
      return res;
    },
    [flushPendingWrites, postSyncMessage, store]
  );

  const setWorkspaceActiveFile: WorkspaceContextValue['setWorkspaceActiveFile'] = useCallback(
    async (workspaceId, relativePath) => {
      const res = await store.setWorkspaceActiveFile(workspaceId, relativePath);
      if (res.ok) {
        setWorkspacesById((prev) => {
          const cur = prev[workspaceId];
          if (!cur) return prev;
          const next = { workspace: res.data, files: cur.files };
          workspacesRef.current = { ...workspacesRef.current, [workspaceId]: next };
          return { ...prev, [workspaceId]: next };
        });
      }
    },
    [store]
  );

  const syncRuntimeFiles: WorkspaceContextValue['syncRuntimeFiles'] = useCallback(
    async (workspaceId, runtimeFiles) => {
      const protectedPaths = Array.from(pendingFilesRef.current.values())
        .filter((p) => p.workspaceId === workspaceId)
        .map((p) => p.relativePath);
      const safeFiles = filterSafeRuntimeFiles(runtimeFiles, protectedPaths);
      const res = await store.syncWorkspaceRuntimeFiles({
        workspaceId,
        runtimeFiles: safeFiles,
        protectedPaths,
      });
      if (!res.ok) {
        setSaveStatus('error');
        setSaveError(res.error);
        return res;
      }
      const bundle: WorkspaceStateBundle = {
        workspace: res.data.workspace,
        files: res.data.files,
      };
      workspacesRef.current = { ...workspacesRef.current, [workspaceId]: bundle };
      setWorkspacesById((prev) => ({ ...prev, [workspaceId]: bundle }));
      if (res.data.changedPaths.length > 0) {
        postSyncMessage({
          kind: 'workspace-updated',
          senderId: tabIdRef.current,
          workspaceId,
          revision: res.data.workspace.revision,
        });
      }
      return { ok: true, data: { bundle, changedPaths: res.data.changedPaths } };
    },
    [postSyncMessage, store]
  );

  const recordSubmission: WorkspaceContextValue['recordSubmission'] = useCallback(
    async (submission) => {
      const res = await store.recordSubmission(submission);
      if (res.ok) {
        setSubmissionsByTarget((prev) => ({
          ...prev,
          [submission.targetKey]: [res.data, ...(prev[submission.targetKey] ?? [])],
        }));
        return res.data;
      }
      return null;
    },
    [store]
  );

  const loadSubmissions: WorkspaceContextValue['loadSubmissions'] = useCallback(
    async (targetKey) => {
      const res = await store.getSubmissionsForTarget(targetKey);
      if (res.ok) {
        setSubmissionsByTarget((prev) => ({ ...prev, [targetKey]: res.data }));
        return res.data;
      }
      return [];
    },
    [store]
  );

  const getCachedSubmissions = useCallback(
    (targetKey: string) => submissionsByTarget[targetKey] ?? [],
    [submissionsByTarget]
  );

  const recordExecution: WorkspaceContextValue['recordExecution'] = useCallback(
    async (entry) => {
      const res = await store.recordExecution(entry);
      if (res.ok) {
        setExecutionsByTarget((prev) => ({
          ...prev,
          [entry.targetKey]: [res.data, ...(prev[entry.targetKey] ?? [])].slice(0, 15),
        }));
        return res.data;
      }
      return null;
    },
    [store]
  );

  const loadExecutions: WorkspaceContextValue['loadExecutions'] = useCallback(
    async (targetKey) => {
      const res = await store.getExecutionsForTarget(targetKey);
      if (res.ok) {
        setExecutionsByTarget((prev) => ({ ...prev, [targetKey]: res.data }));
        return res.data;
      }
      return [];
    },
    [store]
  );

  const getCachedExecutions = useCallback(
    (targetKey: string) => executionsByTarget[targetKey] ?? [],
    [executionsByTarget]
  );

  const resolveConflict: WorkspaceContextValue['resolveConflict'] = useCallback(
    async (entityId, resolution) => {
      const conflict = conflicts.find((c) => c.entityId === entityId);
      if (!conflict) return;

      if (conflict.entityKind === 'draft') {
        if (resolution === 'keep-local' && conflict.localContent !== undefined) {
          const existing = draftsRef.current[conflict.entityId];
          const res = await store.saveDraft({
            draftId: conflict.entityId,
            scope: existing?.scope ?? 'exercise',
            content: conflict.localContent,
            bookId: existing?.bookId,
            lessonId: existing?.lessonId,
            exerciseId: existing?.exerciseId,
            milestoneId: existing?.milestoneId,
            forceOverwrite: true,
          });
          if (res.ok) {
            draftsRef.current = { ...draftsRef.current, [conflict.entityId]: res.data };
            setDraftsById((prev) => ({ ...prev, [conflict.entityId]: res.data }));
          }
        } else {
          const remoteRes = await store.getDraft(conflict.entityId);
          if (remoteRes.ok && remoteRes.data) {
            draftsRef.current = { ...draftsRef.current, [conflict.entityId]: remoteRes.data };
            setDraftsById((prev) => ({ ...prev, [conflict.entityId]: remoteRes.data! }));
          }
        }
      } else {
        const sepIdx = conflict.entityId.indexOf('::');
        const workspaceId = conflict.entityId.slice(0, sepIdx);
        const relativePath = conflict.entityId.slice(sepIdx + 2);
        if (resolution === 'keep-local' && conflict.localContent !== undefined) {
          await store.saveWorkspaceFile({
            workspaceId,
            relativePath,
            content: conflict.localContent,
            forceOverwrite: true,
          });
        }
        const remoteRes = await store.getWorkspaceWithFiles(workspaceId);
        if (remoteRes.ok && remoteRes.data) {
          workspacesRef.current = { ...workspacesRef.current, [workspaceId]: remoteRes.data };
          setWorkspacesById((prev) => ({ ...prev, [workspaceId]: remoteRes.data! }));
        }
      }
      setConflicts((prev) => prev.filter((c) => c.entityId !== entityId));
    },
    [conflicts, store]
  );

  const retryFailedSaves = useCallback(async () => {
    await flushPendingWrites();
  }, [flushPendingWrites]);

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      workspaceHydrated,
      saveStatus,
      saveError,
      lastSavedAt,
      hasPendingWrites,
      conflicts,
      getDraft,
      saveDraft,
      ensureWorkspace,
      getWorkspace,
      saveWorkspaceFile,
      createWorkspaceFile,
      deleteWorkspaceFile,
      deleteWorkspaceDirectory,
      renameWorkspaceFile,
      setWorkspaceActiveFile,
      syncRuntimeFiles,
      recordSubmission,
      loadSubmissions,
      getCachedSubmissions,
      recordExecution,
      loadExecutions,
      getCachedExecutions,
      resolveConflict,
      retryFailedSaves,
      flushPendingWrites,
    }),
    [
      conflicts,
      createWorkspaceFile,
      deleteWorkspaceFile,
      deleteWorkspaceDirectory,
      ensureWorkspace,
      flushPendingWrites,
      getCachedExecutions,
      getCachedSubmissions,
      getDraft,
      getWorkspace,
      hasPendingWrites,
      lastSavedAt,
      loadExecutions,
      loadSubmissions,
      recordExecution,
      recordSubmission,
      renameWorkspaceFile,
      resolveConflict,
      retryFailedSaves,
      saveDraft,
      saveError,
      saveStatus,
      saveWorkspaceFile,
      setWorkspaceActiveFile,
      syncRuntimeFiles,
      workspaceHydrated,
    ]
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace() {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error('useWorkspace must be used inside WorkspaceProvider');
  }
  return ctx;
}

export function useOptionalWorkspace() {
  return useContext(WorkspaceContext);
}
