'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen, Download, Library, Loader2 } from 'lucide-react';
import { useLibrary } from '@/context/LibraryContext';
import { useLearner } from '@/context/LearnerContext';
import { AppShell } from '@/components/shell/AppShell';

interface BookGateProps {
  bookId?: string;
  chapterId?: string;
  requestedTitle?: string;
  children: React.ReactNode;
}

export function BookNotInstalledGate({
  bookId,
  chapterId,
  requestedTitle,
  children,
}: BookGateProps) {
  const {
    libraryHydrated,
    isBookInstalled,
    catalogBooks,
    installBook,
    busyBookIds,
    libraryError,
    actionNotice,
  } = useLibrary();
  const { state } = useLearner();

  if (!libraryHydrated) {
    return (
      <AppShell currentCourseLabel="LIBRARY">
        <div className="mx-auto flex max-w-2xl items-center gap-3 py-16 text-sm" style={{ color: 'var(--text-secondary)' }}>
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          <span>Loading your local bookshelf from browser storage…</span>
        </div>
      </AppShell>
    );
  }

  if (bookId && isBookInstalled(bookId)) {
    return <>{children}</>;
  }

  const catalogBook = bookId ? catalogBooks.find((b) => b.bookId === bookId) : undefined;
  const isBusy = bookId ? busyBookIds.includes(bookId) : false;
  const savedChapterCount = catalogBook
    ? Object.keys(state.lessonProgress).filter((lid) =>
        catalogBook.manifest.modules.some((m) => m.chapterIds.includes(lid))
      ).length
    : chapterId && state.lessonProgress[chapterId]
      ? 1
      : 0;

  return (
    <AppShell currentCourseLabel="BOOK NOT INSTALLED">
      <div className="mx-auto max-w-2xl py-8">
        <div
          className="space-y-5 rounded-lg border p-6"
          style={{
            borderColor: 'var(--border-strong)',
            backgroundColor: 'var(--bg-surface)',
          }}
        >
          <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
            <BookOpen className="h-4 w-4" aria-hidden="true" />
            <span>Book Not Installed In My Bookshelf</span>
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl font-semibold tracking-tight">
              {catalogBook?.title ??
                requestedTitle ??
                (bookId ? `Book: ${bookId}` : `Chapter: ${chapterId ?? 'Unknown'}`)}
            </h1>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {catalogBook
                ? catalogBook.description
                : 'This book or chapter is not currently installed in your personal IndexedDB library. Install it from the local catalog or import its `.zip` package on the Bookshelf page.'}
            </p>
          </div>

          {catalogBook && (
            <div
              className="flex flex-wrap gap-3 rounded-md border px-3.5 py-2.5 font-mono text-xs"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--bg-elevated)',
                color: 'var(--text-secondary)',
              }}
            >
              <span>{catalogBook.subject}</span>
              <span>·</span>
              <span>{catalogBook.chapterCount} chapters</span>
              <span>·</span>
              <span>~{catalogBook.estimatedHours}h</span>
              <span>·</span>
              <span>v{catalogBook.contentVersion} ({catalogBook.lifecycleStatus})</span>
            </div>
          )}

          {savedChapterCount > 0 && (
            <div
              className="rounded-md border px-3.5 py-2.5 text-xs"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--bg-elevated)',
                color: 'var(--text-primary)',
              }}
            >
              Preserved learner progress detected for {savedChapterCount} chapter(s) of this book. Installing it back into your bookshelf will restore your study view immediately.
            </div>
          )}

          {(libraryError || (actionNotice && !actionNotice.ok)) && (
            <div
              role="alert"
              className="rounded-md border px-3.5 py-2.5 text-xs"
              style={{
                borderColor: 'var(--status-error)',
                backgroundColor: 'var(--status-error-bg)',
                color: 'var(--status-error)',
              }}
            >
              {libraryError?.message ?? actionNotice?.message}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {catalogBook && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => void installBook(catalogBook.bookId)}
                className="inline-flex items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold transition-opacity disabled:opacity-60"
                style={{
                  backgroundColor: 'var(--btn-primary-bg)',
                  color: 'var(--btn-primary-fg)',
                }}
              >
                {isBusy ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                Install Book to My Bookshelf
              </button>
            )}

            <Link
              href="/library"
              className="inline-flex items-center gap-1.5 rounded-md border px-3.5 py-2 text-xs font-medium transition-colors hover:bg-[var(--bg-elevated)]"
              style={{
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              <Library className="h-3.5 w-3.5" aria-hidden="true" />
              Open Bookshelf
              <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
