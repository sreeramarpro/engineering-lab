'use client';

import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  BookOpen,
  Bug,
  CheckCircle2,
  Compass,
  Download,
  ExternalLink,
  HardDrive,
  RotateCcw,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import { AppShell } from '@/components/shell/AppShell';
import { ThemeToggle } from '@/components/shell/ThemeToggle';
import { ThemeSelector } from '@/components/settings/ThemeSelector';
import { DeveloperCorner } from '@/components/settings/DeveloperCorner';
import { startQuickTour } from '@/lib/onboarding/tutorialStore';
import { FaqAccordion } from '@/components/landing/LandingInteractive';
import { LANDING_FAQ } from '@/components/landing/LandingData';
import { useLearner } from '@/context/LearnerContext';
import {
  BackupImportValidation,
  CURRENT_SCHEMA_VERSION,
  exportLearnerBackup,
  getStorageDiagnostics,
  STORAGE_KEY,
  validateAndParseBackup,
} from '@/lib/storage/learnerStore';

export default function SettingsPage() {
  const {
    state,
    hydrated,
    saveStatus,
    lastSavedAt,
    saveError,
    retrySave,
    importLearnerState,
    resetAllProgress,
  } = useLearner();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const importDialogRef = useRef<HTMLDialogElement | null>(null);
  const resetDialogRef = useRef<HTMLDialogElement | null>(null);

  const [pendingImport, setPendingImport] = useState<
    Extract<BackupImportValidation, { ok: true }> | null
  >(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const diagnostics = useMemo(() => {
    if (!hydrated) {
      return { primaryBytes: 0, mirrorBytes: 0, hasCorruptedArchive: false };
    }
    void state;
    void lastSavedAt;
    return getStorageDiagnostics();
  }, [hydrated, state, lastSavedAt]);

  const handleExport = () => {
    const payload = exportLearnerBackup(state);
    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `engineering-lab-backup-${dateStamp}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setFeedback({
      ok: true,
      text: `Exported backup (schema v${CURRENT_SCHEMA_VERSION}) as JSON.`,
    });
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const validation = validateAndParseBackup(text);
      if (!validation.ok) {
        setFeedback({
          ok: false,
          text: `Import rejected: ${validation.error} Existing learner progress was not modified.`,
        });
        return;
      }
      setPendingImport(validation);
      importDialogRef.current?.showModal();
    } catch {
      setFeedback({
        ok: false,
        text: 'Unable to read the selected file. Existing learner progress was not modified.',
      });
    }
  };

  const confirmImport = () => {
    if (!pendingImport) return;
    const ok = importLearnerState(pendingImport.state);
    importDialogRef.current?.close();
    setPendingImport(null);
    setFeedback(
      ok
        ? {
            ok: true,
            text: `Restored backup (${pendingImport.summary.lessonsTouched} lessons, ${pendingImport.summary.notesCount} notes, ${pendingImport.summary.capstoneCompleted} capstone milestones).`,
          }
        : {
            ok: false,
            text: 'Backup passed validation, but localStorage write failed.',
          }
    );
  };

  const confirmReset = () => {
    const ok = resetAllProgress();
    resetDialogRef.current?.close();
    setFeedback(
      ok
        ? { ok: true, text: 'All saved local learner progress has been cleared.' }
        : { ok: false, text: 'Failed to clear localStorage.' }
    );
  };

  return (
    <AppShell currentCourseLabel="SETTINGS & DATA">
      <div className="mx-auto max-w-4xl space-y-10">
        <header
          className="flex flex-wrap items-end justify-between gap-4 border-b pb-6"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="space-y-2">
            <div
              className="font-mono text-xs uppercase tracking-wider"
              style={{ color: 'var(--text-secondary)' }}
            >
              Workspace Configuration
            </div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Settings &amp; Data Management
            </h1>
            <p className="max-w-2xl text-sm" style={{ color: 'var(--text-secondary)' }}>
              Engineering Lab saves your progress automatically in this browser&apos;s local storage.
              There is no cloud synchronization—use JSON backups below when switching devices or
              clearing browser profiles.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => startQuickTour()}
              className="inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors hover:bg-[var(--bg-elevated)]"
              style={{ borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
            >
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Start Quick Tour</span>
            </button>
            <Link
              href="/guide"
              className="inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors hover:bg-[var(--bg-elevated)]"
              style={{ borderColor: 'var(--border-strong)', color: 'var(--text-primary)' }}
            >
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Getting Started Guide</span>
            </Link>
          </div>
        </header>

        {feedback && (
          <div
            role="status"
            aria-live="polite"
            className="flex items-start gap-2.5 rounded-lg border px-4 py-3 text-sm"
            style={{
              borderColor: feedback.ok ? 'var(--status-success)' : 'var(--status-error)',
              backgroundColor: feedback.ok ? 'var(--status-success-bg)' : 'var(--status-error-bg)',
              color: feedback.ok ? 'var(--status-success)' : 'var(--status-error)',
            }}
          >
            {feedback.ok ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {/* 1. Data Management & Local Autosave Status */}
        <section
          data-tour-id="settings-data-management"
          className="space-y-4 border-b pb-8"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold">Data Management</h2>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                Export your complete Phase 1 progress as a portable JSON file, restore a verified
                backup, and inspect local autosave status.
              </p>
            </div>
            {saveStatus === 'error' && (
              <button
                type="button"
                onClick={() => retrySave()}
                className="rounded-md border px-3 py-1.5 text-xs font-medium"
                style={{
                  borderColor: 'var(--status-error)',
                  color: 'var(--status-error)',
                }}
              >
                Retry Save Now
              </button>
            )}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {/* Export */}
            <div
              className="flex flex-col justify-between gap-4 rounded-lg border p-5"
              style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
            >
              <div className="space-y-1.5">
                <h3 className="text-base font-semibold">Export Learner Data</h3>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  Downloads a versioned JSON archive containing course and lesson progress,
                  completed sections, exercise attempts, assessments, notes, bookmarks, difficult
                  topics, and capstone milestones.
                </p>
              </div>
              <button
                type="button"
                onClick={handleExport}
                className="inline-flex w-fit items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold transition-opacity hover:opacity-90"
                style={{
                  backgroundColor: 'var(--btn-primary-bg)',
                  color: 'var(--btn-primary-fg)',
                }}
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Export JSON Backup
              </button>
            </div>

            {/* Import */}
            <div
              className="flex flex-col justify-between gap-4 rounded-lg border p-5"
              style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
            >
              <div className="space-y-1.5">
                <h3 className="text-base font-semibold">Import Learner Backup</h3>
                <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  Select a previously exported `.json` backup. The schema is strictly validated
                  before asking for confirmation—invalid files never alter your existing data.
                </p>
              </div>
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleFileSelected}
                  className="visually-hidden"
                  id="backup-file-input"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-2 rounded-md border px-4 py-2 text-xs font-semibold transition-colors hover:bg-[var(--bg-elevated)]"
                  style={{
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  Select JSON Backup…
                </button>
              </div>
            </div>
          </div>

          {/* Integrated Local Autosave Diagnostics */}
          <div
            className="grid gap-4 rounded-lg border p-4 sm:grid-cols-3"
            style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
          >
            <div>
              <div className="font-mono text-[11px] uppercase" style={{ color: 'var(--text-secondary)' }}>
                Local Autosave Status
              </div>
              <div className="mt-1 flex items-center gap-1.5 font-mono text-sm font-semibold">
                <HardDrive className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {saveStatus === 'saved'
                    ? 'Saved locally'
                    : saveStatus === 'saving'
                      ? 'Saving…'
                      : 'Save failed'}
                </span>
              </div>
              {saveError && (
                <p className="mt-1 text-xs" style={{ color: 'var(--status-error)' }}>
                  {saveError.message}
                </p>
              )}
            </div>

            <div>
              <div className="font-mono text-[11px] uppercase" style={{ color: 'var(--text-secondary)' }}>
                Schema &amp; Key
              </div>
              <div className="mt-1 font-mono text-sm font-semibold">
                v{CURRENT_SCHEMA_VERSION}
              </div>
              <div className="mt-0.5 truncate font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                {STORAGE_KEY}
              </div>
            </div>

            <div>
              <div className="font-mono text-[11px] uppercase" style={{ color: 'var(--text-secondary)' }}>
                Local Footprint
              </div>
              <div className="mt-1 font-mono text-sm font-semibold">
                {(diagnostics.primaryBytes / 1024).toFixed(1)} KB
              </div>
              <div className="mt-0.5 font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                {lastSavedAt
                  ? `Updated ${new Date(lastSavedAt).toLocaleString()}`
                  : 'No local writes yet'}
              </div>
            </div>
          </div>
        </section>

        {/* 2. Themes (with integrated Light/Dark toggle in header) */}
        <section
          className="space-y-4 border-b pb-8"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold">Themes</h2>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                Choose a color palette and switch between Dark, Light, or System appearance.
              </p>
            </div>
            <ThemeToggle />
          </div>
          <ThemeSelector />
        </section>

        {/* 3. FAQs */}
        <section
          aria-labelledby="settings-faq-heading"
          className="space-y-4 border-b pb-8"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div>
            <h2 id="settings-faq-heading" className="text-lg font-semibold">
              Frequently Asked Questions
            </h2>
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
              Quick answers on local browser storage, backups, and offline study.
            </p>
          </div>
          <FaqAccordion items={LANDING_FAQ} />
        </section>

        {/* 4. Report a Bug (just above Developer Corner) */}
        <section
          className="border-b pb-8"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <a
            id="report-issue"
            href="https://github.com/sreeramarpro/engineering-lab/issues"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Report a bug on GitHub Issues (opens in new tab)"
            className="flex w-full scroll-mt-24 items-center justify-between gap-4 rounded-lg border p-4 transition-opacity hover:opacity-90"
            style={{
              borderColor: 'var(--status-error)',
              backgroundColor: 'var(--status-error-bg)',
              color: 'var(--status-error)',
            }}
          >
            <div className="flex items-center gap-3">
              <Bug className="h-5 w-5 shrink-0" aria-hidden="true" />
              <div>
                <div className="text-sm font-semibold">Report a Bug</div>
                <div className="text-xs opacity-90">
                  Something broken or behaving weirdly? Open an issue directly on GitHub.
                </div>
              </div>
            </div>
            <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
          </a>
        </section>

        {/* 5. Developer Corner */}
        <DeveloperCorner />

        {/* 5. Reset Progress */}
        <section className="space-y-4">
          <div
            className="flex flex-wrap items-center justify-between gap-4 rounded-lg border p-5"
            style={{
              borderColor: 'var(--border-strong)',
              backgroundColor: 'var(--bg-surface)',
            }}
          >
            <div className="max-w-xl space-y-1">
              <h2 className="text-base font-semibold">Reset Learner Progress</h2>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                Permanently deletes all locally saved lesson progress, exercise attempts, mastery
                challenges, notes, bookmarks, and capstone milestones in this browser. Export a
                backup first if you may want to restore later.
              </p>
            </div>
            <button
              type="button"
              onClick={() => resetDialogRef.current?.showModal()}
              className="inline-flex items-center gap-1.5 rounded-md border px-4 py-2 text-xs font-semibold transition-colors"
              style={{
                borderColor: 'var(--status-error)',
                color: 'var(--status-error)',
                backgroundColor: 'var(--status-error-bg)',
              }}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset All Progress…
            </button>
          </div>
        </section>
      </div>

      {/* Native Confirm Import Dialog */}
      <dialog ref={importDialogRef} aria-labelledby="confirm-import-title">
        <div className="space-y-4 p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              <h1 id="confirm-import-title" className="text-lg font-semibold">
                Replace Current Learner Data?
              </h1>
            </div>
            <button
              type="button"
              onClick={() => {
                importDialogRef.current?.close();
                setPendingImport(null);
              }}
              aria-label="Cancel import"
              className="rounded border p-1"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {pendingImport && (
            <div className="space-y-3 text-sm" style={{ color: 'var(--text-secondary)' }}>
              <p>
                Backup validated cleanly. Importing will replace your current browser progress with:
              </p>
              <ul
                className="space-y-1 rounded-lg border p-3 font-mono text-xs"
                style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
              >
                <li>Lessons with activity: {pendingImport.summary.lessonsTouched}</li>
                <li>Saved notes: {pendingImport.summary.notesCount}</li>
                <li>Bookmarks: {pendingImport.summary.bookmarksCount}</li>
                <li>Capstone milestones completed: {pendingImport.summary.capstoneCompleted}/8</li>
                {pendingImport.exportedAt && (
                  <li>Exported at: {new Date(pendingImport.exportedAt).toLocaleString()}</li>
                )}
              </ul>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              autoFocus
              onClick={() => {
                importDialogRef.current?.close();
                setPendingImport(null);
              }}
              className="rounded-md border px-4 py-2 text-xs font-medium"
              style={{ borderColor: 'var(--border-strong)' }}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirmImport}
              className="rounded-md px-4 py-2 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--btn-primary-bg)',
                color: 'var(--btn-primary-fg)',
              }}
            >
              Confirm &amp; Restore
            </button>
          </div>
        </div>
      </dialog>

      {/* Native Confirm Reset Dialog */}
      <dialog ref={resetDialogRef} aria-labelledby="confirm-reset-title">
        <div className="space-y-4 p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertTriangle
                className="h-5 w-5"
                style={{ color: 'var(--status-error)' }}
                aria-hidden="true"
              />
              <h1 id="confirm-reset-title" className="text-lg font-semibold">
                Reset All Saved Learner Progress?
              </h1>
            </div>
            <button
              type="button"
              onClick={() => resetDialogRef.current?.close()}
              aria-label="Cancel reset"
              className="rounded border p-1"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            This permanently deletes all saved course progress, assessment history, mastery status,
            notes, bookmarks, and capstone milestones stored in this browser. This cannot be undone
            unless you exported a JSON backup.
          </p>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              autoFocus
              onClick={() => resetDialogRef.current?.close()}
              className="rounded-md border px-4 py-2 text-xs font-medium"
              style={{ borderColor: 'var(--border-strong)' }}
            >
              Keep My Data
            </button>
            <button
              type="button"
              onClick={confirmReset}
              className="rounded-md border px-4 py-2 text-xs font-semibold"
              style={{
                borderColor: 'var(--status-error)',
                backgroundColor: 'var(--status-error)',
                color: 'var(--bg-canvas)',
              }}
            >
              Yes, Reset Saved Data
            </button>
          </div>
        </div>
      </dialog>
    </AppShell>
  );
}
