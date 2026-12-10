'use client';

import React, { useRef, useState } from 'react';
import { Package, Trash2, X } from 'lucide-react';
import { useLibrary } from '@/context/LibraryContext';
import { getBookPackIds } from '@/lib/library/idbStore';
import { InstalledPackRecord } from '@/types/library';

export function InstalledPacksSection() {
  const { installedPacks, installedBooks, busyPackIds, removePack } = useLibrary();
  const [pendingPack, setPendingPack] = useState<InstalledPackRecord | null>(null);
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  if (installedPacks.length === 0) {
    return null;
  }

  const openRemoveDialog = (pack: InstalledPackRecord) => {
    setPendingPack(pack);
    dialogRef.current?.showModal();
  };

  const closeDialog = () => {
    dialogRef.current?.close();
    setPendingPack(null);
  };

  const confirmRemove = async (removeUnsharedBooks: boolean) => {
    if (!pendingPack) return;
    const pid = pendingPack.packId;
    closeDialog();
    await removePack(pid, removeUnsharedBooks);
  };

  // Compute shared books across currently installed packs
  const packOwnersByBook = new Map<string, string[]>();
  for (const b of installedBooks) {
    packOwnersByBook.set(b.record.bookId, getBookPackIds(b.record));
  }

  return (
    <section aria-labelledby="installed-packs-heading" className="space-y-3">
      <div className="flex items-baseline justify-between border-b pb-2" style={{ borderColor: 'var(--border-subtle)' }}>
        <h2 id="installed-packs-heading" className="text-lg font-semibold">
          Installed Packs
        </h2>
        <span className="font-mono text-xs" style={{ color: 'var(--text-secondary)' }}>
          {installedPacks.length} pack(s) tracked locally
        </span>
      </div>

      <div className="space-y-3">
        {installedPacks.map((pack) => {
          const busy = busyPackIds.includes(pack.packId);
          return (
            <div
              key={pack.packId}
              className="flex flex-col justify-between gap-4 rounded-lg border p-4 sm:flex-row sm:items-start"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--bg-surface)',
              }}
            >
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                  <Package className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>v{pack.packageVersion}</span>
                  <span>·</span>
                  <span>schema v{pack.packageSchemaVersion}</span>
                  <span>·</span>
                  <span>{pack.sourceKind ?? 'installed'}</span>
                  <span>·</span>
                  <span>Installed {new Date(pack.installedAt).toLocaleDateString()}</span>
                </div>
                <h3 className="text-sm font-semibold">{pack.title}</h3>
                {pack.description && (
                  <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {pack.description}
                  </p>
                )}
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {pack.bookIds.map((bid) => {
                    const owners = packOwnersByBook.get(bid) ?? [pack.packId];
                    const isShared = owners.length > 1;
                    const bookObj = installedBooks.find((b) => b.record.bookId === bid);
                    return (
                      <span
                        key={bid}
                        className="rounded border px-2 py-0.5 font-mono text-[10px]"
                        style={{
                          borderColor: 'var(--border-subtle)',
                          backgroundColor: 'var(--bg-elevated)',
                          color: 'var(--text-primary)',
                        }}
                      >
                        {bookObj?.packageData.manifest.shortTitle ?? bid}
                        {isShared ? ` (shared across ${owners.length} packs)` : ''}
                      </span>
                    );
                  })}
                </div>
              </div>

              <div className="shrink-0">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => openRemoveDialog(pack)}
                  className="inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs transition-colors hover:bg-[var(--bg-elevated)] disabled:opacity-50"
                  style={{
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Remove Pack…
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Native Accessible Dialog for Pack Removal */}
      <dialog
        ref={dialogRef}
        aria-labelledby="remove-pack-dialog-title"
        closedby="any"
        onClose={() => setPendingPack(null)}
      >
        <div className="space-y-4 p-6">
          <div className="flex items-start justify-between gap-3">
            <h2 id="remove-pack-dialog-title" className="text-base font-semibold">
              Remove Installed Pack?
            </h2>
            <button
              type="button"
              onClick={closeDialog}
              aria-label="Cancel pack removal"
              className="rounded p-1 hover:bg-[var(--bg-elevated)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {pendingPack && (
            <div className="space-y-2 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              <p>
                Choose how to remove <strong style={{ color: 'var(--text-primary)' }}>{pendingPack.title}</strong> (v
                {pendingPack.packageVersion}):
              </p>
              <ul className="list-disc space-y-1 pl-4">
                <li>
                  <strong style={{ color: 'var(--text-primary)' }}>Remove Pack Only</strong> unlinks the pack record while keeping all installed books in My Bookshelf.
                </li>
                <li>
                  <strong style={{ color: 'var(--text-primary)' }}>Remove Pack &amp; Unshared Books</strong> removes books used only by this pack; any book still referenced by another installed pack remains preserved.
                </li>
                <li>
                  Your learner progress, notes, bookmarks, and assessments in localStorage are <strong>never deleted</strong>.
                </li>
              </ul>
            </div>
          )}

          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={closeDialog}
              className="rounded-md border px-3 py-1.5 text-xs font-medium"
              style={{
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => void confirmRemove(false)}
              className="rounded-md border px-3 py-1.5 text-xs font-medium"
              style={{
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              Remove Pack Only (Keep Books)
            </button>
            <button
              type="button"
              onClick={() => void confirmRemove(true)}
              className="rounded-md border px-3 py-1.5 text-xs font-semibold"
              style={{
                borderColor: 'var(--status-error)',
                backgroundColor: 'var(--status-error-bg)',
                color: 'var(--status-error)',
              }}
            >
              Remove Pack &amp; Unshared Books
            </button>
          </div>
        </div>
      </dialog>
    </section>
  );
}
