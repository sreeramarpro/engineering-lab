'use client';

import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileArchive,
  Loader2,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import { useLibrary } from '@/context/LibraryContext';
import { useLearner } from '@/context/LearnerContext';
import { OperationStatusPill } from '@/components/ui/LoadingFeedback';
import { StagedImportPackage } from '@/lib/packages/zipPackageLoader';
import { BookImportAction, ImportPreviewPlan, PlannedBookImport } from '@/types/library';

export type ZipImportStage = 'idle' | 'reading' | 'validating' | 'preview' | 'installing' | 'completed';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function conflictLabel(book: PlannedBookImport): string {
  switch (book.conflictType) {
    case 'fresh':
      return 'New installation';
    case 'same-version':
      return `Already installed (v${book.installedVersion})`;
    case 'shared-book':
      return `Shared across ${book.existingOwnerPackIds.length} pack(s) (v${book.installedVersion})`;
    case 'newer-version':
      return `Update available (v${book.installedVersion} → v${book.incomingVersion})`;
    case 'older-version':
      return `Downgrade warning (installed v${book.installedVersion} → incoming v${book.incomingVersion})`;
    case 'incompatible-content':
      return `Incompatible update (${book.incompatibleReason ?? 'conflict'})`;
  }
}

export function PackImportPanel() {
  const { inspectZipImport, commitZipImport } = useLibrary();
  const { state: learnerState } = useLearner();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const opTokenRef = useRef(0);
  const [dragOver, setDragOver] = useState(false);
  const [stage, setStage] = useState<ZipImportStage>('idle');
  const [activeFileName, setActiveFileName] = useState<string | null>(null);
  const [staged, setStaged] = useState<StagedImportPackage | null>(null);
  const [plan, setPlan] = useState<ImportPreviewPlan | null>(null);
  const [decisions, setDecisions] = useState<Record<string, BookImportAction>>({});
  const [overrideIncompatible, setOverrideIncompatible] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [completedSummary, setCompletedSummary] = useState<string | null>(null);

  const resetImporter = () => {
    opTokenRef.current += 1;
    setStaged(null);
    setPlan(null);
    setActiveFileName(null);
    setDecisions({});
    setOverrideIncompatible(false);
    setStage('idle');
    setImportError(null);
    setCompletedSummary(null);
  };

  const cancelOngoingImport = () => {
    opTokenRef.current += 1;
    setStaged(null);
    setPlan(null);
    setDecisions({});
    setOverrideIncompatible(false);
    setStage('idle');
    setImportError(`Cancelled import of ${activeFileName ?? 'package'}. No changes were written.`);
    setActiveFileName(null);
  };

  const handleZipFile = async (file: File) => {
    const token = ++opTokenRef.current;
    setImportError(null);
    setCompletedSummary(null);
    setOverrideIncompatible(false);
    setActiveFileName(file.name);

    if (!file.name.toLowerCase().endsWith('.zip')) {
      setStage('idle');
      setImportError('Please select a `.zip` curriculum package archive.');
      return;
    }

    try {
      setStage('reading');
      const buffer = await file.arrayBuffer();
      if (opTokenRef.current !== token) return;
      const bytes = new Uint8Array(buffer);

      setStage('validating');
      // Yield once so validating UI feedback renders smoothly before synchronous archive scan
      await new Promise<void>((r) => setTimeout(r, 0));
      if (opTokenRef.current !== token) return;

      const inspected = inspectZipImport({
        fileName: file.name,
        zipBytes: bytes,
        learnerState,
      });

      if (opTokenRef.current !== token) return;

      if (!inspected.ok) {
        setStage('idle');
        setStaged(null);
        setPlan(null);
        setImportError(inspected.error.message);
        return;
      }

      const initialDecisions: Record<string, BookImportAction> = {};
      for (const b of inspected.data.plan.books) {
        initialDecisions[b.bookId] = b.defaultAction;
      }

      setStaged(inspected.data.staged);
      setPlan(inspected.data.plan);
      setDecisions(initialDecisions);
      setStage('preview');
    } catch (err) {
      if (opTokenRef.current !== token) return;
      setStage('idle');
      setImportError(
        `Failed reading ZIP file: ${err instanceof Error ? err.message : String(err)}`
      );
    }
  };

  const onFileInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) {
      await handleZipFile(file);
    }
  };

  const onDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      await handleZipFile(file);
    }
  };

  const handleConfirmInstall = async () => {
    if (!staged || !plan) return;
    setImportError(null);
    setStage('installing');

    const res = await commitZipImport({
      staged,
      plan,
      decisions,
      allowIncompatibleOverride: overrideIncompatible,
    });

    if (!res.ok) {
      setStage('preview');
      setImportError(res.error.message);
      return;
    }

    const { installedBookIds, updatedBookIds, attachedSharedBookIds, skippedBookIds } = res.data;
    const summaryParts: string[] = [];
    if (installedBookIds.length > 0) summaryParts.push(`${installedBookIds.length} installed`);
    if (updatedBookIds.length > 0) summaryParts.push(`${updatedBookIds.length} updated`);
    if (attachedSharedBookIds.length > 0) {
      summaryParts.push(`${attachedSharedBookIds.length} shared book(s) linked`);
    }
    if (skippedBookIds.length > 0) summaryParts.push(`${skippedBookIds.length} skipped`);

    setStaged(null);
    setPlan(null);
    setDecisions({});
    setOverrideIncompatible(false);
    setStage('completed');
    setCompletedSummary(
      `Imported "${activeFileName ?? plan.fileName}": ${summaryParts.join(', ') || 'completed'}. Existing learner progress preserved.`
    );
  };

  const activeNonSkipCount = plan
    ? plan.books.filter((b) => (decisions[b.bookId] ?? b.defaultAction) !== 'skip').length
    : 0;

  return (
    <section
      aria-labelledby="import-zip-heading"
      className="flex h-full flex-col space-y-4 rounded-xl border p-5"
      style={{
        borderColor: 'var(--border-subtle)',
        backgroundColor: 'var(--bg-surface)',
      }}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
            <FileArchive className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Offline Package Import · Local Browser Extraction</span>
          </div>
          <h2 id="import-zip-heading" className="mt-1 text-lg font-semibold">
            Import Pack or Book ZIP
          </h2>
          <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Drop a downloaded curriculum `.zip` archive or select a file locally. Everything validates and installs strictly in your browser with zero uploads.
          </p>
        </div>

        <div className="shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept=".zip,application/zip"
            onChange={(e) => void onFileInputChange(e)}
            className="hidden"
            aria-label="Choose curriculum ZIP package"
          />
          <button
            type="button"
            disabled={stage === 'reading' || stage === 'validating' || stage === 'installing'}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 rounded-md border px-3.5 py-2 text-xs font-semibold transition-colors hover:bg-[var(--bg-elevated)] disabled:opacity-50"
            style={{
              borderColor: 'var(--border-strong)',
              color: 'var(--text-primary)',
            }}
          >
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            Import Pack / Book ZIP
          </button>
        </div>
      </div>

      {/* Import Stage Bar when Active */}
      {stage !== 'idle' && (
        <div
          className="flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2 text-[11px] font-mono"
          style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
        >
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'reading', label: '1. Read' },
                { id: 'validating', label: '2. Validate' },
                { id: 'preview', label: '3. Preview' },
                { id: 'installing', label: '4. Install' },
                { id: 'completed', label: '5. Done' },
              ] as const
            ).map((s) => {
              const order = ['reading', 'validating', 'preview', 'installing', 'completed'];
              const curIdx = order.indexOf(stage);
              const myIdx = order.indexOf(s.id);
              const active = stage === s.id;
              const done = myIdx < curIdx || stage === 'completed';
              return (
                <span
                  key={s.id}
                  style={{
                    color: active
                      ? 'var(--text-primary)'
                      : done
                        ? 'var(--status-success)'
                        : 'var(--text-secondary)',
                    fontWeight: active ? 700 : 500,
                  }}
                >
                  {s.label}
                </span>
              );
            })}
          </div>
          <OperationStatusPill
            status={
              stage === 'reading'
                ? 'loading'
                : stage === 'validating'
                  ? 'validating'
                  : stage === 'installing'
                    ? 'installing'
                    : stage === 'completed'
                      ? 'completed'
                      : 'idle'
            }
            label={
              stage === 'preview'
                ? 'Awaiting confirmation'
                : stage === 'completed'
                  ? 'Import Completed'
                  : undefined
            }
          />
        </div>
      )}

      {/* Drag & Drop Zone (hidden while reviewing preview) */}
      {stage !== 'preview' && (
        <div
          role="region"
          aria-label="Curriculum ZIP dropzone"
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => void onDrop(e)}
          className="flex min-h-28 flex-1 flex-col items-center justify-center gap-2 rounded-md border border-dashed px-4 py-6 text-center transition-colors"
          style={{
            borderColor: dragOver ? 'var(--text-primary)' : 'var(--border-strong)',
            backgroundColor: dragOver ? 'var(--bg-elevated)' : 'var(--bg-canvas)',
          }}
        >
          {stage === 'reading' || stage === 'validating' || stage === 'installing' ? (
            <div className="flex flex-wrap items-center justify-center gap-3 font-mono text-xs" style={{ color: 'var(--text-primary)' }}>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>
                {stage === 'reading'
                  ? `Reading ${activeFileName ?? 'ZIP archive'} bytes locally…`
                  : stage === 'validating'
                    ? `Validating archive paths, limits, and Zod manifests (${activeFileName ?? 'ZIP'})…`
                    : 'Committing package atomically to IndexedDB…'}
              </span>
              {(stage === 'reading' || stage === 'validating') && (
                <button
                  type="button"
                  onClick={cancelOngoingImport}
                  className="rounded border px-2 py-0.5 text-[11px] hover:bg-[var(--bg-elevated)]"
                  style={{ borderColor: 'var(--border-strong)', color: 'var(--text-secondary)' }}
                >
                  Cancel
                </button>
              )}
            </div>
          ) : (
            <>
              <p className="text-xs font-medium" style={{ color: 'var(--text-primary)' }}>
                Drag and drop a `.zip` pack or standalone book here, or click &ldquo;Import Pack / Book ZIP&rdquo;.
              </p>
              <p className="font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                Max 25 MB compressed · 100 MB extracted · Declarative JSON &amp; sanitized SVG/static assets only
              </p>
            </>
          )}
        </div>
      )}

      {/* Completed Confirmation Banner */}
      {completedSummary && stage === 'completed' && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-md border px-3.5 py-2.5 text-xs"
          style={{
            borderColor: 'var(--status-success)',
            backgroundColor: 'var(--status-success-bg)',
            color: 'var(--status-success)',
          }}
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{completedSummary}</span>
          </div>
          <button
            type="button"
            onClick={resetImporter}
            className="rounded border px-2.5 py-0.5 font-mono text-[11px]"
            style={{ borderColor: 'var(--status-success)' }}
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Import Validation Error Banner */}
      {importError && (
        <div
          role="alert"
          className="flex items-start justify-between gap-2 rounded-md border px-3.5 py-2.5 text-xs"
          style={{
            borderColor: 'var(--status-error)',
            backgroundColor: 'var(--status-error-bg)',
            color: 'var(--status-error)',
          }}
        >
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{importError}</span>
          </div>
          <button
            type="button"
            onClick={() => setImportError(null)}
            aria-label="Dismiss import error"
            className="shrink-0 rounded p-0.5"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Installation Preview Panel */}
      {stage === 'preview' && plan && staged && (
        <div
          className="space-y-4 rounded-md border p-4"
          style={{
            borderColor: 'var(--border-strong)',
            backgroundColor: 'var(--bg-elevated)',
          }}
        >
          <div className="flex flex-wrap items-start justify-between gap-3 border-b pb-3" style={{ borderColor: 'var(--border-subtle)' }}>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                <span
                  className="inline-flex items-center gap-1 rounded border px-1.5 py-0.5"
                  style={{
                    borderColor: 'var(--status-success)',
                    backgroundColor: 'var(--status-success-bg)',
                    color: 'var(--status-success)',
                  }}
                >
                  <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                  Validated Offline Archive
                </span>
                <span style={{ color: 'var(--text-secondary)' }}>{plan.fileName}</span>
                <span style={{ color: 'var(--text-secondary)' }}>·</span>
                <span style={{ color: 'var(--text-secondary)' }}>
                  Compressed {formatBytes(plan.compressedBytes)} → Extracted {formatBytes(plan.estimatedExtractedBytes)} ({plan.entryCount} files)
                </span>
              </div>
              <h3 className="text-base font-semibold">
                Installation Preview: {plan.packSummary ? plan.packSummary.title : plan.books[0]?.title}
              </h3>
              {plan.packSummary && (
                <p className="max-w-2xl text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {plan.packSummary.description} · Pack v{plan.packSummary.packageVersion} (schema v
                  {plan.packSummary.schemaVersion}) · {plan.books.length} book(s)
                  {plan.packSummary.alreadyInstalledVersion
                    ? ` · Installed v${plan.packSummary.alreadyInstalledVersion}`
                    : ''}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={resetImporter}
              aria-label="Cancel import preview"
              className="rounded p-1 hover:bg-[var(--bg-surface)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Per-book Plan & Conflict Controls */}
          <div className="space-y-2.5">
            {plan.books.map((book) => {
              const selectedAction = decisions[book.bookId] ?? book.defaultAction;
              const isWarn =
                book.conflictType === 'older-version' ||
                book.conflictType === 'incompatible-content';
              return (
                <div
                  key={book.bookId}
                  className="flex flex-col justify-between gap-3 rounded-md border p-3 sm:flex-row sm:items-center"
                  style={{
                    borderColor: isWarn ? 'var(--status-error)' : 'var(--border-subtle)',
                    backgroundColor: 'var(--bg-surface)',
                  }}
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 font-mono text-[10px]">
                      <span
                        className="rounded border px-1.5 py-0.5 uppercase"
                        style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
                      >
                        {book.subject}
                      </span>
                      <span style={{ color: 'var(--text-secondary)' }}>
                        v{book.incomingVersion} · {book.lifecycleStatus}
                      </span>
                      <span style={{ color: 'var(--text-secondary)' }}>
                        {book.chapterCount} ch · ~{book.estimatedHours}h
                      </span>
                    </div>
                    <div className="text-sm font-semibold">{book.title}</div>
                    <div
                      className="text-xs"
                      style={{ color: isWarn ? 'var(--status-error)' : 'var(--text-secondary)' }}
                    >
                      {conflictLabel(book)}
                    </div>
                  </div>

                  <div className="shrink-0">
                    <label className="block font-mono text-[10px] uppercase" style={{ color: 'var(--text-secondary)' }}>
                      Action
                      <select
                        value={selectedAction}
                        onChange={(e) =>
                          setDecisions((prev) => ({
                            ...prev,
                            [book.bookId]: e.target.value as BookImportAction,
                          }))
                        }
                        className="mt-1 block rounded border px-2 py-1 font-mono text-xs"
                        style={{
                          borderColor: 'var(--border-strong)',
                          backgroundColor: 'var(--bg-elevated)',
                          color: 'var(--text-primary)',
                        }}
                      >
                        {book.allowedActions.map((act) => (
                          <option key={act} value={act}>
                            {act === 'install'
                              ? 'Install New Book'
                              : act === 'update'
                                ? book.conflictType === 'same-version'
                                  ? 'Reinstall Same Version'
                                  : 'Update Book (Keep Progress)'
                                : act === 'downgrade'
                                  ? 'Downgrade Version (Keep Progress)'
                                  : act === 'attach-pack'
                                    ? 'Reuse Shared Book & Link Pack'
                                    : 'Skip This Book'}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                </div>
              );
            })}
          </div>

          {plan.hasBlockingIncompatibility &&
            plan.books.some(
              (b) =>
                b.conflictType === 'incompatible-content' &&
                (decisions[b.bookId] ?? b.defaultAction) !== 'skip'
            ) && (
              <label
                className="flex items-start gap-2 rounded border p-3 text-xs"
                style={{
                  borderColor: 'var(--status-error)',
                  backgroundColor: 'var(--status-error-bg)',
                  color: 'var(--status-error)',
                }}
              >
                <input
                  type="checkbox"
                  checked={overrideIncompatible}
                  onChange={(e) => setOverrideIncompatible(e.target.checked)}
                  className="mt-0.5"
                />
                <span>
                  I understand this update changes incompatible book metadata or removes chapter IDs referenced by existing progress. Saved progress in localStorage will still not be deleted.
                </span>
              </label>
            )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              {activeNonSkipCount > 0
                ? `${activeNonSkipCount} book(s) selected for installation/linking. Existing learner progress is always preserved.`
                : plan.kind === 'pack'
                  ? 'All books skipped — confirming will only update pack membership.'
                  : 'Book skipped — nothing will be modified.'}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={resetImporter}
                className="rounded-md border px-3.5 py-1.5 text-xs font-medium"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-primary)',
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={
                  plan.hasBlockingIncompatibility &&
                  plan.books.some(
                    (b) =>
                      b.conflictType === 'incompatible-content' &&
                      (decisions[b.bookId] ?? b.defaultAction) !== 'skip'
                  ) &&
                  !overrideIncompatible
                }
                onClick={() => void handleConfirmInstall()}
                className="inline-flex items-center gap-1.5 rounded-md px-4 py-1.5 text-xs font-semibold disabled:opacity-50"
                style={{
                  backgroundColor: 'var(--btn-primary-bg)',
                  color: 'var(--btn-primary-fg)',
                }}
              >
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Confirm &amp; Install Package
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
