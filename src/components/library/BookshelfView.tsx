'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Download,
  Layers,
  Library,
  Loader2,
  Package,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { AppShell } from '@/components/shell/AppShell';
import { useLibrary } from '@/context/LibraryContext';
import { useLearner } from '@/context/LearnerContext';
import { PackImportPanel } from '@/components/library/PackImportPanel';
import { InstalledPacksSection } from '@/components/library/InstalledPacksSection';
import { BookshelfSkeleton, OperationStatusPill } from '@/components/ui/LoadingFeedback';
import type { BookOperationKind } from '@/context/LibraryContext';
import { CatalogBookEntry } from '@/types/library';

export function BookshelfView() {
  const {
    libraryHydrated,
    storageAvailable,
    installedBooks,
    catalogBooks,
    catalogPacks,
    busyBookIds,
    bookOpStatus,
    busyPackIds,
    packInstallProgress,
    libraryError,
    interruptedNotice,
    actionNotice,
    clearLibraryError,
    dismissInterruptedNotice,
    clearActionNotice,
    installBook,
    installPack,
    uninstallBook,
    refreshLibrary,
  } = useLibrary();

  const { state } = useLearner();

  const [query, setQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'installed' | 'available'>('all');
  const [pendingUninstall, setPendingUninstall] = useState<CatalogBookEntry | null>(null);
  const uninstallDialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    if (!libraryHydrated) return;
    const targetId = window.location.hash.slice(1);
    if (targetId.startsWith('book-')) {
      document.getElementById(targetId)?.scrollIntoView({ block: 'start' });
    }
  }, [libraryHydrated]);

  const openUninstallDialog = (book: CatalogBookEntry) => {
    setPendingUninstall(book);
    uninstallDialogRef.current?.showModal();
  };

  const closeUninstallDialog = () => {
    uninstallDialogRef.current?.close();
    setPendingUninstall(null);
  };

  const confirmUninstall = async () => {
    if (!pendingUninstall) return;
    const id = pendingUninstall.bookId;
    closeUninstallDialog();
    await uninstallBook(id);
  };

  const matchesQuery = (book: CatalogBookEntry) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      book.title.toLowerCase().includes(q) ||
      book.shortTitle.toLowerCase().includes(q) ||
      book.subject.toLowerCase().includes(q) ||
      book.description.toLowerCase().includes(q) ||
      book.learningOutcomes.some((o) => o.statement.toLowerCase().includes(q))
    );
  };

  const myBookshelfEntries = useMemo(
    () => catalogBooks.filter((b) => b.installed && matchesQuery(b)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [catalogBooks, query]
  );

  const publishedCatalogBooks = useMemo(
    () => catalogBooks.filter((b) => b.lifecycleStatus === 'published'),
    [catalogBooks]
  );

  const availableCatalogEntries = useMemo(
    () => publishedCatalogBooks.filter((b) => matchesQuery(b)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [publishedCatalogBooks, query]
  );

  const bookshelfPackGroups = useMemo(
    () =>
      catalogPacks
        .map((entry) => ({
          entry,
          books: myBookshelfEntries.filter((book) =>
            entry.installedBookIds.includes(book.bookId)
          ),
        }))
        .filter((group) => group.books.length > 0),
    [catalogPacks, myBookshelfEntries]
  );
  const groupedBookIds = new Set(bookshelfPackGroups.flatMap((group) => group.books.map((book) => book.bookId)));
  const standaloneBooks = myBookshelfEntries.filter((book) => !groupedBookIds.has(book.bookId));
  const availablePackEntries = catalogPacks.filter(
    (entry) => entry.installedBookIds.length === 0 && entry.pack.lifecycleStatus === 'published'
  );

  const getSavedChaptersForBook = (book: CatalogBookEntry) => {
    const allBookChapterIds = new Set(
      book.manifest.modules.flatMap((m) => m.chapterIds)
    );
    return Object.keys(state.lessonProgress).filter((lid) => allBookChapterIds.has(lid));
  };

  const activeCatalogBookIds = useMemo(
    () =>
      new Set([
        ...catalogPacks.flatMap((entry) => entry.pack.books.map((b) => b.bookId)),
        ...catalogBooks.filter((b) => b.lifecycleStatus === 'published').map((b) => b.bookId),
      ]),
    [catalogPacks, catalogBooks]
  );

  const ARCHIVED_OFFLINE_BOOK_IDS = useMemo(
    () => new Set(['cs', 'git', 'networking']),
    []
  );

  const renderBookCard = (book: CatalogBookEntry) => {
    const busy = busyBookIds.includes(book.bookId);
    const savedChapters = getSavedChaptersForBook(book);
    const masteredCount = savedChapters.filter(
      (lid) => state.lessonProgress[lid]?.status === 'mastered'
    ).length;
    const isArchivedBundled =
      book.installed &&
      !activeCatalogBookIds.has(book.bookId) &&
      (ARCHIVED_OFFLINE_BOOK_IDS.has(book.bookId) ||
        book.installedRecord?.sourceKind === 'bundled-book' ||
        book.installedRecord?.sourceKind === 'bundled-pack');

    return (
      <BookCatalogCard
        key={book.bookId}
        book={book}
        busy={busy}
        opKind={bookOpStatus[book.bookId]}
        savedChapterCount={savedChapters.length}
        masteredCount={masteredCount}
        isArchivedBundled={isArchivedBundled}
        onInstall={() => void installBook(book.bookId)}
        onReinstall={() => void installBook(book.bookId, { allowReinstall: true })}
        onRequestUninstall={() => openUninstallDialog(book)}
      />
    );
  };

  const bookFilters = (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div
        className="flex min-w-[240px] flex-1 items-center gap-2 rounded-md border px-3 py-2"
        style={{
          borderColor: 'var(--border-subtle)',
          backgroundColor: 'var(--bg-surface)',
        }}
      >
        <Search className="h-4 w-4 shrink-0" style={{ color: 'var(--text-secondary)' }} aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter books by title, subject, or learning outcome…"
          aria-label="Filter library books"
          className="w-full bg-transparent text-sm outline-none"
        />
      </div>

      <div
        className="inline-flex rounded-md border p-0.5 text-xs"
        style={{
          borderColor: 'var(--border-subtle)',
          backgroundColor: 'var(--bg-elevated)',
        }}
        role="group"
        aria-label="Filter bookshelf visibility"
      >
        {(
          [
            { id: 'all', label: `All (${publishedCatalogBooks.length})` },
            { id: 'installed', label: `My Bookshelf (${installedBooks.length})` },
            {
              id: 'available',
              label: `Available (${publishedCatalogBooks.length})`,
            },
          ] as const
        ).map((tab) => {
          const active = filterMode === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterMode(tab.id)}
              aria-pressed={active}
              className="min-h-[34px] rounded px-2.5 py-1 font-medium transition-colors"
              style={{
                backgroundColor: active ? 'var(--bg-surface)' : 'transparent',
                color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                border: active ? '1px solid var(--border-subtle)' : '1px solid transparent',
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <AppShell currentCourseLabel="BOOKSHELF & LIBRARY">
      <div className="mx-auto max-w-5xl space-y-8">
        {/* Storage Availability Warning / Library Error Banner */}
        {libraryHydrated && !storageAvailable && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-2.5 rounded-lg border px-4 py-3 text-sm"
            style={{
              borderColor: 'var(--status-error)',
              backgroundColor: 'var(--status-error-bg)',
              color: 'var(--status-error)',
            }}
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                IndexedDB storage is unavailable in this browser session. Books cannot be persisted until IndexedDB access is permitted.
              </span>
            </div>
            <button
              type="button"
              onClick={() => void refreshLibrary()}
              className="rounded border px-2.5 py-1 font-mono text-xs font-medium"
              style={{ borderColor: 'var(--status-error)' }}
            >
              Retry IndexedDB
            </button>
          </div>
        )}

        {/* Interrupted Install Recovery Banner */}
        {interruptedNotice && (
          <div
            role="status"
            className="flex items-start justify-between gap-3 rounded-lg border px-4 py-3 text-xs"
            style={{
              borderColor: 'var(--border-strong)',
              backgroundColor: 'var(--bg-elevated)',
              color: 'var(--text-primary)',
            }}
          >
            <span>{interruptedNotice}</span>
            <button
              type="button"
              onClick={dismissInterruptedNotice}
              className="rounded border px-2 py-0.5 font-mono text-[11px]"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Action / Error Feedback Banner */}
        {(libraryError || actionNotice) && (
          <div
            role={libraryError || (actionNotice && !actionNotice.ok) ? 'alert' : 'status'}
            aria-live="polite"
            className="flex items-start justify-between gap-3 rounded-lg border px-4 py-3 text-sm"
            style={{
              borderColor:
                libraryError || (actionNotice && !actionNotice.ok)
                  ? 'var(--status-error)'
                  : 'var(--status-success)',
              backgroundColor:
                libraryError || (actionNotice && !actionNotice.ok)
                  ? 'var(--status-error-bg)'
                  : 'var(--status-success-bg)',
              color:
                libraryError || (actionNotice && !actionNotice.ok)
                  ? 'var(--status-error)'
                  : 'var(--status-success)',
            }}
          >
            <div className="flex items-start gap-2.5">
              {libraryError || (actionNotice && !actionNotice.ok) ? (
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span>{libraryError?.message ?? actionNotice?.message}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                clearLibraryError();
                clearActionNotice();
              }}
              aria-label="Dismiss status message"
              className="shrink-0 rounded p-0.5 opacity-80 hover:opacity-100"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        <div className="grid items-stretch gap-4 lg:grid-cols-2">
          <section
            className="flex h-full flex-col justify-between gap-5 rounded-xl border p-5"
            style={{
              borderColor: 'var(--border-subtle)',
              backgroundColor: 'var(--bg-surface)',
            }}
          >
            <div className="space-y-3">
              <div
                className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider"
                style={{ color: 'var(--text-secondary)' }}
              >
                <Library className="h-4 w-4" aria-hidden="true" />
                <span>Personal Technical Library · IndexedDB Local Storage</span>
              </div>
              <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                Bookshelf &amp; Local Library
              </h1>
              <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                Installed books stay in your browser&apos;s IndexedDB, separate from learner
                progress, notes, and bookmarks.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="font-mono text-xs" style={{ color: 'var(--text-secondary)' }}>
                {libraryHydrated
                  ? `${installedBooks.length} installed · ${publishedCatalogBooks.length} available in catalog`
                  : 'Reading IndexedDB…'}
              </span>
              <Link
                href="/catalog"
                className="inline-flex items-center gap-1 rounded border px-2 py-1 text-[11px] hover:bg-[var(--bg-elevated)]"
                style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
              >
                Public Catalog
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            </div>
          </section>
          <PackImportPanel />
        </div>

        {/* SECTION 1: MY BOOKSHELF (Installed Books) */}
        {filterMode !== 'available' ? (
          <section
            data-tour-id="library-bookshelf-section"
            aria-labelledby="my-bookshelf-heading"
            className="space-y-4"
          >
            <div className="flex items-baseline justify-between border-b pb-2" style={{ borderColor: 'var(--border-subtle)' }}>
              <h2 id="my-bookshelf-heading" className="text-lg font-semibold">
                My Bookshelf
              </h2>
              <span className="font-mono text-xs" style={{ color: 'var(--text-secondary)' }}>
                {myBookshelfEntries.length} book(s) ready to read
              </span>
            </div>

            {bookFilters}

            {!libraryHydrated ? (
              <BookshelfSkeleton />
            ) : myBookshelfEntries.length === 0 ? (
              <div
                className="space-y-2 rounded-lg border border-dashed p-6"
                style={{
                  borderColor: 'var(--border-strong)',
                  backgroundColor: 'var(--bg-surface)',
                }}
              >
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {installedBooks.length === 0
                      ? 'Your bookshelf is currently empty'
                      : 'No installed books match your filter'}
                  </span>
                </div>
                <p className="max-w-2xl text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {installedBooks.length === 0
                    ? 'Install books individually from Available Books below or add a complete pack from Available Packs.'
                    : 'Clear or adjust the search query to view your installed books.'}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {bookshelfPackGroups.map(({ entry, books }) => {
                  const packBusy = busyPackIds.includes(entry.pack.id);
                  return (
                    <section
                      key={entry.pack.id}
                      aria-label={`${entry.pack.title} books`}
                      className="space-y-3 rounded-xl border p-4 sm:p-5"
                      style={{
                        borderColor: 'var(--border-strong)',
                        backgroundColor: 'var(--bg-elevated)',
                      }}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 space-y-1">
                          <div
                            className="flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-wider"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            <Package className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Pack · {entry.installedBookIds.length}/{entry.bookIds.length} installed</span>
                          </div>
                          <h3 className="text-base font-semibold">{entry.pack.title}</h3>
                          <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                            {entry.pack.description}
                          </p>
                        </div>
                        {entry.allInstalled ? (
                          <span
                            className="inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1.5 font-mono text-[10px]"
                            style={{
                              borderColor: 'var(--status-success)',
                              backgroundColor: 'var(--status-success-bg)',
                              color: 'var(--status-success)',
                            }}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            All books installed
                          </span>
                        ) : (
                          <div className="space-y-1.5 text-right">
                            <button
                              type="button"
                              disabled={packBusy || !libraryHydrated}
                              onClick={() => void installPack(entry.pack.id)}
                              className="inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-xs font-semibold transition-opacity disabled:opacity-60"
                              style={{
                                backgroundColor: 'var(--btn-primary-bg)',
                                color: 'var(--btn-primary-fg)',
                              }}
                            >
                              {packBusy ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                              ) : (
                                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                              {packBusy && packInstallProgress?.packId === entry.pack.id
                                ? `Installing ${packInstallProgress.currentIndex}/${packInstallProgress.total}…`
                                : `Install remaining (${entry.bookIds.length - entry.installedBookIds.length})`}
                            </button>
                            {packBusy && packInstallProgress?.packId === entry.pack.id && (
                              <div
                                role="progressbar"
                                aria-label={`${entry.pack.title} installation progress`}
                                aria-valuemin={0}
                                aria-valuemax={packInstallProgress.total}
                                aria-valuenow={packInstallProgress.currentIndex}
                                className="h-1.5 w-full overflow-hidden rounded-full"
                                style={{ backgroundColor: 'var(--bg-canvas)' }}
                              >
                                <div
                                  className="h-full rounded-full transition-all"
                                  style={{
                                    width: `${Math.round((packInstallProgress.currentIndex / packInstallProgress.total) * 100)}%`,
                                    backgroundColor: 'var(--text-primary)',
                                  }}
                                />
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                      <div className="space-y-3">
                        {books.map(renderBookCard)}
                      </div>
                    </section>
                  );
                })}

                {standaloneBooks.length > 0 && (
                  <section aria-label="Standalone installed books" className="space-y-3">
                    <h3 className="font-mono text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                      Standalone Books
                    </h3>
                    <div className="space-y-3">{standaloneBooks.map(renderBookCard)}</div>
                  </section>
                )}
              </div>
            )}
          </section>
        ) : (
          bookFilters
        )}

        {filterMode !== 'installed' && availablePackEntries.length > 0 && (
          <section aria-labelledby="available-packs-heading" className="space-y-3">
            <div className="flex items-baseline justify-between border-b pb-2" style={{ borderColor: 'var(--border-subtle)' }}>
              <h2 id="available-packs-heading" className="text-lg font-semibold">Available Packs</h2>
              <span className="font-mono text-xs" style={{ color: 'var(--text-secondary)' }}>
                {availablePackEntries.length} pack(s) ready to install
              </span>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {availablePackEntries.map((entry) => {
                const packBusy = busyPackIds.includes(entry.pack.id);
                return (
                  <article
                    key={entry.pack.id}
                    className="flex flex-col justify-between gap-4 rounded-xl border p-4"
                    style={{
                      borderColor: 'var(--border-subtle)',
                      backgroundColor: 'var(--bg-surface)',
                    }}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                        <Package className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{entry.bookIds.length} books · v{entry.pack.packageVersion}</span>
                      </div>
                      <h3 className="text-sm font-semibold">{entry.pack.title}</h3>
                      <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                        {entry.pack.description}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={packBusy || !libraryHydrated}
                      onClick={() => void installPack(entry.pack.id)}
                      className="inline-flex w-fit items-center gap-2 rounded-md px-3 py-1.5 text-xs font-semibold disabled:opacity-60"
                      style={{
                        backgroundColor: 'var(--btn-primary-bg)',
                        color: 'var(--btn-primary-fg)',
                      }}
                    >
                      {packBusy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {packBusy && packInstallProgress?.packId === entry.pack.id
                        ? `Installing ${packInstallProgress.currentIndex}/${packInstallProgress.total}…`
                        : 'Install all pack books'}
                    </button>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* SECTION 2: AVAILABLE BOOKS (Catalog) */}
        {(filterMode === 'all' || filterMode === 'available') && (
          <section id="available-books" aria-labelledby="available-books-heading" className="scroll-mt-24 space-y-4">
            <div className="flex items-baseline justify-between border-b pb-2" style={{ borderColor: 'var(--border-subtle)' }}>
              <h2 id="available-books-heading" className="text-lg font-semibold">
                Available Books
              </h2>
              <span className="font-mono text-xs" style={{ color: 'var(--text-secondary)' }}>
                {libraryHydrated ? `${availableCatalogEntries.length} available book(s)` : 'Loading catalog…'}
              </span>
            </div>

            {!libraryHydrated ? (
              <BookshelfSkeleton />
            ) : availableCatalogEntries.length === 0 ? (
              <div
                className="rounded-lg border p-5 text-sm"
                style={{
                  borderColor: 'var(--border-subtle)',
                  backgroundColor: 'var(--bg-surface)',
                  color: 'var(--text-secondary)',
                }}
              >
                {catalogBooks.every((b) => b.installed)
                  ? 'All available catalog books are already installed in My Bookshelf.'
                  : 'No uninstalled catalog books match your search query.'}
              </div>
            ) : (
              <div className="space-y-3">{availableCatalogEntries.map(renderBookCard)}</div>
            )}
          </section>
        )}

        {/* Installed Pack Management */}
        <InstalledPacksSection />
      </div>

      {/* Native Accessible Confirmation Dialog for Uninstall */}
      <dialog
        ref={uninstallDialogRef}
        aria-labelledby="uninstall-dialog-title"
        closedby="any"
        onClose={() => setPendingUninstall(null)}
      >
        <div className="space-y-4 p-6">
          <div className="flex items-start justify-between gap-3">
            <h2 id="uninstall-dialog-title" className="text-base font-semibold">
              Uninstall Book from My Bookshelf?
            </h2>
            <button
              type="button"
              onClick={closeUninstallDialog}
              aria-label="Cancel uninstall"
              className="rounded p-1 hover:bg-[var(--bg-elevated)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {pendingUninstall && (
            <div className="space-y-2 text-sm" style={{ color: 'var(--text-secondary)' }}>
              <p>
                Remove <strong style={{ color: 'var(--text-primary)' }}>{pendingUninstall.title}</strong> (v
                {pendingUninstall.contentVersion}) from your local IndexedDB library?
              </p>
              <p className="text-xs leading-relaxed">
                Your saved learner progress, completed assessments, notes, bookmarks, and capstone milestones stored in localStorage will <strong>not</strong> be deleted. Reinstalling this book later restores access to all existing progress.
              </p>
            </div>
          )}

          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={closeUninstallDialog}
              className="rounded-md border px-3.5 py-1.5 text-xs font-medium"
              style={{
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              Keep Book Installed
            </button>
            <button
              type="button"
              onClick={() => void confirmUninstall()}
              className="rounded-md border px-3.5 py-1.5 text-xs font-semibold"
              style={{
                borderColor: 'var(--status-error)',
                backgroundColor: 'var(--status-error-bg)',
                color: 'var(--status-error)',
              }}
            >
              Uninstall Book Only
            </button>
          </div>
        </div>
      </dialog>
    </AppShell>
  );
}

function BookCatalogCard({
  book,
  busy,
  opKind,
  savedChapterCount,
  masteredCount,
  isArchivedBundled = false,
  onInstall,
  onReinstall,
  onRequestUninstall,
}: {
  book: CatalogBookEntry;
  busy: boolean;
  opKind?: BookOperationKind;
  savedChapterCount: number;
  masteredCount: number;
  isArchivedBundled?: boolean;
  onInstall: () => void;
  onReinstall: () => void;
  onRequestUninstall: () => void;
}) {
  return (
    <article
      id={`book-${book.bookId}`}
      className="scroll-mt-24 rounded-lg border p-5 transition-colors"
      style={{
        borderColor: book.installed ? 'var(--border-strong)' : 'var(--border-subtle)',
        backgroundColor: 'var(--bg-surface)',
      }}
    >
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
        <div className="min-w-0 flex-1 space-y-2.5">
          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
            <span
              className="rounded border px-1.5 py-0.5 uppercase"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--bg-elevated)',
                color: 'var(--text-secondary)',
              }}
            >
              {book.subject}
            </span>
            <span
              className="rounded border px-1.5 py-0.5"
              style={{
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              v{book.contentVersion} · {book.lifecycleStatus}
            </span>
            {book.installed ? (
              <span
                className="inline-flex items-center gap-1 rounded border px-1.5 py-0.5"
                style={{
                  borderColor: 'var(--status-success)',
                  backgroundColor: 'var(--status-success-bg)',
                  color: 'var(--status-success)',
                }}
              >
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                Installed
              </span>
            ) : (
              <span
                className="rounded border px-1.5 py-0.5"
                style={{
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-secondary)',
                }}
              >
                Not installed
              </span>
            )}
            {isArchivedBundled && (
              <span
                className="rounded border px-1.5 py-0.5 uppercase"
                style={{
                  borderColor: 'var(--border-strong)',
                  backgroundColor: 'var(--bg-elevated)',
                  color: 'var(--text-secondary)',
                }}
              >
                Archived · Offline for redesign
              </span>
            )}
          </div>

          <h3 className="text-base font-semibold tracking-tight">{book.title}</h3>
          <p className="max-w-3xl text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            {book.description}
          </p>
          {isArchivedBundled && (
            <p className="max-w-3xl text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              This book has been taken offline for future redesign and is no longer in the active catalog. Your saved progress is preserved; you may uninstall it safely anytime.
            </p>
          )}

          <div
            className="flex flex-wrap items-center gap-4 font-mono text-xs"
            style={{ color: 'var(--text-secondary)' }}
          >
            <span className="inline-flex items-center gap-1">
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              {book.chapterCount} chapters
            </span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              ~{book.estimatedHours}h
            </span>
            {book.installed && book.installedRecord && (
              <span>
                Installed {new Date(book.installedRecord.installedAt).toLocaleDateString()}
              </span>
            )}
            {savedChapterCount > 0 && (
              <span style={{ color: 'var(--text-primary)' }}>
                {masteredCount}/{book.chapterCount} mastered · {savedChapterCount} visited
              </span>
            )}
          </div>

          {(book.installed || savedChapterCount > 0) && book.chapterCount > 0 && (
            <div className="max-w-sm space-y-1 pt-0.5">
              <div
                className="h-1.5 w-full overflow-hidden rounded-full"
                style={{ backgroundColor: 'var(--bg-elevated)' }}
              >
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${Math.round((masteredCount / book.chapterCount) * 100)}%`,
                    backgroundColor: 'var(--text-primary)',
                  }}
                />
              </div>
            </div>
          )}

          {book.learningOutcomes.length > 0 && (
            <div className="pt-1">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
                Key Learning Outcomes
              </div>
              <ul className="mt-1 space-y-0.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                {book.learningOutcomes.slice(0, 3).map((outcome) => (
                  <li key={outcome.id}>• {outcome.statement}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2 lg:flex-col lg:items-end">
          {book.installed ? (
            <>
              <Link
                href={`/courses/${book.bookId}`}
                className="inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--btn-primary-bg)',
                  color: 'var(--btn-primary-fg)',
                }}
              >
                Open Book
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <div className="flex items-center gap-2">
                {!isArchivedBundled && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={onReinstall}
                    title="Verify and refresh installed book copy from bundle"
                    className="inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs transition-colors hover:bg-[var(--bg-elevated)] disabled:opacity-50"
                    style={{
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <RefreshCw className={`h-3 w-3 ${opKind === 'reinstalling' ? 'animate-spin' : ''}`} aria-hidden="true" />
                    {opKind === 'reinstalling' ? 'Reinstalling…' : 'Reinstall'}
                  </button>
                )}
                <button
                  type="button"
                  disabled={busy}
                  onClick={onRequestUninstall}
                  className="inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs transition-colors hover:bg-[var(--bg-elevated)] disabled:opacity-50"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  {opKind === 'uninstalling' ? (
                    <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                  ) : (
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                  )}
                  {opKind === 'uninstalling' ? 'Removing…' : 'Uninstall'}
                </button>
              </div>
            </>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={onInstall}
              className="inline-flex items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold transition-opacity disabled:opacity-60"
              style={{
                backgroundColor: 'var(--btn-primary-bg)',
                color: 'var(--btn-primary-fg)',
              }}
            >
              {busy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {opKind === 'installing' ? 'Installing…' : 'Install to Bookshelf'}
            </button>
          )}
          {opKind && (
            <OperationStatusPill
              status={opKind === 'uninstalling' ? 'loading' : 'installing'}
              label={
                opKind === 'reinstalling'
                  ? 'Reinstalling…'
                  : opKind === 'uninstalling'
                    ? 'Removing…'
                    : 'Installing…'
              }
            />
          )}
        </div>
      </div>
    </article>
  );
}
