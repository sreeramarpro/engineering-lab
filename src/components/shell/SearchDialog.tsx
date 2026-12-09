'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { BookOpen, Code2, Search, Terminal, X } from 'lucide-react';
import { useLibrary } from '@/context/LibraryContext';

interface SearchDialogProps {
  open: boolean;
  onClose: () => void;
}

export function SearchDialog({ open, onClose }: SearchDialogProps) {
  const { installedEngine } = useLibrary();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [query, setQuery] = useState('');
  const router = useRouter();

  const results = useMemo(() => installedEngine.searchCurriculum(query), [installedEngine, query]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
      requestAnimationFrame(() => inputRef.current?.focus());
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if ('closedBy' in HTMLDialogElement.prototype) return;

    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };
    const onDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close();
      }
    };
    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, []);

  const handleSelect = (href: string) => {
    onClose();
    setQuery('');
    router.push(href);
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="global-search-title"
      closedby="any"
      onClose={() => {
        onClose();
      }}
    >
      <div className="flex flex-col" style={{ maxHeight: '78dvh' }}>
        <div
          className="flex items-center gap-3 border-b px-4 py-3"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <Search
            className="h-4 w-4 shrink-0"
            style={{ color: 'var(--text-secondary)' }}
            aria-hidden="true"
          />
          <h1 id="global-search-title" className="visually-hidden">
            Search curriculum, commands, and glossary
          </h1>
          <label htmlFor="global-search-input" className="visually-hidden">
            Search lessons, concepts, commands, or keywords
          </label>
          <input
            ref={inputRef}
            id="global-search-input"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search concepts, commands (chmod, git rebase, curl), or keywords (hash, CIDR)..."
            className="w-full bg-transparent text-sm outline-none"
            style={{ color: 'var(--text-primary)' }}
            autoFocus
          />
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close search"
            className="inline-flex min-h-[32px] min-w-[32px] items-center justify-center rounded border text-xs"
            style={{
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-secondary)',
            }}
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="custom-scroll overflow-y-auto p-3" style={{ maxHeight: '60dvh' }}>
          {query.trim() === '' ? (
            <div className="space-y-3 p-2 text-xs" style={{ color: 'var(--text-secondary)' }}>
              <p className="font-medium" style={{ color: 'var(--text-primary)' }}>
                Quick search examples:
              </p>
              <div className="flex flex-wrap gap-2">
                {['is vs ==', 'chmod', 'git rebase', 'CIDR', 'Big-O', 'pytest', 'WSL2', 'TLS'].map(
                  (sample) => (
                    <button
                      key={sample}
                      type="button"
                      onClick={() => setQuery(sample)}
                      className="rounded border px-2.5 py-1 font-mono text-xs transition-colors hover:border-[var(--border-strong)]"
                      style={{
                        borderColor: 'var(--border-subtle)',
                        backgroundColor: 'var(--bg-elevated)',
                        color: 'var(--text-primary)',
                      }}
                    >
                      {sample}
                    </button>
                  )
                )}
              </div>
            </div>
          ) : results.length === 0 ? (
            <p className="p-4 text-center text-sm" style={{ color: 'var(--text-secondary)' }}>
              No curriculum matches found for <span className="font-mono">{query}</span>.
            </p>
          ) : (
            <ul className="space-y-1">
              {results.map((hit) => (
                <li key={`${hit.kind}-${hit.id}`}>
                  <button
                    type="button"
                    onClick={() => handleSelect(hit.href)}
                    className="flex w-full items-start justify-between gap-3 rounded-md border border-transparent px-3 py-2.5 text-left transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]"
                  >
                    <div className="flex min-w-0 items-start gap-2.5">
                      <span className="mt-0.5 shrink-0" style={{ color: 'var(--text-secondary)' }}>
                        {hit.kind === 'lesson' ? (
                          <BookOpen className="h-4 w-4" aria-hidden="true" />
                        ) : hit.kind === 'cs-problem' ? (
                          <Code2 className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Terminal className="h-4 w-4" aria-hidden="true" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <div
                          className="truncate text-sm font-medium"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {hit.title}
                        </div>
                        <div
                          className="truncate text-xs"
                          style={{ color: 'var(--text-secondary)' }}
                        >
                          {hit.subtitle}
                        </div>
                      </div>
                    </div>
                    <span
                      className="shrink-0 rounded border px-1.5 py-0.5 font-mono text-[10px] uppercase"
                      style={{
                        borderColor: 'var(--border-subtle)',
                        backgroundColor: 'var(--bg-elevated)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      {hit.matchedIn}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </dialog>
  );
}
