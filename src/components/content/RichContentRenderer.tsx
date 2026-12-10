'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  BookOpenCheck,
  Check,
  Copy,
  ImageOff,
  Info,
  Lightbulb,
} from 'lucide-react';
import { useLibrary } from '@/context/LibraryContext';
import { resolveSafeRenderableImageMime } from '@/lib/packages/assetSecurity';
import { renderOfflineMathText } from '@/lib/content/mathRenderer';
import { tokenizeCodeLine } from '@/lib/content/syntaxHighlight';
import { VisualizationHost } from '@/components/visualizations/VisualizationHost';
import type { ContentBlock, InlineRun } from '@/types/contentBlocks';
import type { AssetReference } from '@/types/package';

function InlineRunSpan({ run }: { run: InlineRun }) {
  switch (run.type) {
    case 'text':
      return <>{run.text}</>;
    case 'bold':
      return <strong className="font-semibold" style={{ color: 'var(--text-primary)' }}>{run.text}</strong>;
    case 'italic':
      return <em className="italic">{run.text}</em>;
    case 'code':
      return (
        <code
          className="rounded border px-1.5 py-0.5 font-mono text-[0.85em]"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--bg-elevated)',
            color: 'var(--text-primary)',
          }}
        >
          {run.text}
        </code>
      );
    case 'math':
      return (
        <span
          role="math"
          aria-label={run.tex}
          className="rounded px-1 font-mono text-[0.92em]"
          style={{
            backgroundColor: 'var(--bg-elevated)',
            color: 'var(--text-primary)',
          }}
        >
          {renderOfflineMathText(run.tex)}
        </span>
      );
    case 'link': {
      const internal = run.href.startsWith('/');
      if (internal) {
        return (
          <Link
            href={run.href}
            className="font-medium underline underline-offset-4 hover:opacity-80"
            style={{ color: 'var(--text-primary)' }}
          >
            {run.text}
          </Link>
        );
      }
      return (
        <a
          href={run.href}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium underline underline-offset-4 hover:opacity-80"
          style={{ color: 'var(--text-primary)' }}
        >
          {run.text}
        </a>
      );
    }
  }
}

function InlineRuns({ runs }: { runs: InlineRun[] }) {
  return (
    <>
      {runs.map((run, idx) => (
        <InlineRunSpan key={idx} run={run} />
      ))}
    </>
  );
}

function SyntaxCodeBlock({
  title,
  language,
  code,
  caption,
  expectedOutput,
  highlightLines,
}: {
  title?: string;
  language: 'python' | 'bash' | 'json' | 'yaml' | 'text' | 'ini';
  code: string;
  caption?: string;
  expectedOutput?: string;
  highlightLines?: number[];
}) {
  const [copied, setCopied] = useState(false);
  const highlighted = new Set(highlightLines ?? []);
  const lines = code.replace(/\n$/, '').split('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = code;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      } catch {
        // ignore copy error in restricted browser mode
      }
    }
  };

  return (
    <figure
      className="overflow-hidden rounded-lg border"
      style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
    >
      <div
        className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2 font-mono text-xs"
        style={{
          borderColor: 'var(--border-subtle)',
          backgroundColor: 'var(--bg-elevated)',
          color: 'var(--text-secondary)',
        }}
      >
        <div className="flex items-center gap-2">
          {title && <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>{title}</span>}
          <span className="rounded border px-1.5 py-0.5 text-[10px] uppercase" style={{ borderColor: 'var(--border-subtle)' }}>
            {language}
          </span>
        </div>
        <button
          type="button"
          onClick={() => void handleCopy()}
          aria-label={copied ? 'Code copied' : `Copy ${title ?? language} code`}
          className="inline-flex items-center gap-1 rounded border px-2 py-0.5 text-[11px] transition-colors hover:bg-[var(--bg-surface)]"
          style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
        >
          {copied ? (
            <>
              <Check className="h-3 w-3" style={{ color: 'var(--status-success)' }} aria-hidden="true" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" aria-hidden="true" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>

      <pre
        tabIndex={0}
        aria-label={title ? `${title} (${language} code block)` : `${language} code block`}
        className="overflow-x-auto p-3.5 font-mono text-xs leading-relaxed focus:outline-none focus:ring-1"
        style={{ backgroundColor: 'var(--bg-code)', color: 'var(--code-text)' }}
      >
        <code>
          {lines.map((line, i) => {
            const lineNum = i + 1;
            const isHighlighted = highlighted.has(lineNum);
            const tokens = tokenizeCodeLine(line, language);
            return (
              <div
                key={lineNum}
                className="flex gap-3 px-1.5"
                style={{
                  backgroundColor: isHighlighted ? 'var(--code-highlight-bg)' : 'transparent',
                  borderLeft: isHighlighted ? '2px solid var(--accent)' : '2px solid transparent',
                }}
              >
                <span className="w-6 shrink-0 select-none text-right" style={{ color: 'var(--code-muted)' }}>
                  {lineNum}
                </span>
                <span className="min-w-0 flex-1 whitespace-pre">
                  {tokens.map((tok, tIdx) => {
                    const color =
                      tok.kind === 'comment'
                        ? 'var(--code-comment)'
                        : tok.kind === 'keyword'
                          ? 'var(--code-keyword)'
                          : tok.kind === 'string'
                            ? 'var(--code-string)'
                            : tok.kind === 'number'
                              ? 'var(--code-number)'
                              : tok.kind === 'builtin'
                                ? 'var(--code-builtin)'
                                : 'var(--code-text)';
                    const fontWeight = tok.kind === 'keyword' ? 600 : 400;
                    const fontStyle = tok.kind === 'comment' || tok.kind === 'string' ? 'italic' : 'normal';
                    return (
                      <span key={tIdx} style={{ color, fontWeight, fontStyle }}>
                        {tok.text}
                      </span>
                    );
                  })}
                </span>
              </div>
            );
          })}
        </code>
      </pre>

      {expectedOutput !== undefined && (
        <div
          className="border-t px-4 py-2.5 font-mono text-xs"
          style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
        >
          <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
            Expected Output
          </div>
          <pre className="overflow-x-auto whitespace-pre-wrap leading-relaxed" style={{ color: 'var(--text-primary)' }}>
            {expectedOutput}
          </pre>
        </div>
      )}

      {caption && (
        <figcaption
          className="border-t px-4 py-2 text-xs"
          style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
        >
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

function DiagramBlockView({
  bookId,
  assets,
  relativePath,
  assetId,
  title,
  altText,
  caption,
  textFallback,
}: {
  bookId: string;
  assets?: AssetReference[];
  relativePath?: string;
  assetId?: string;
  title: string;
  altText: string;
  caption?: string;
  textFallback?: string;
}) {
  const { getBookAsset } = useLibrary();
  const matchedAsset = assets?.find(
    (a) => (assetId && a.id === assetId) || (relativePath && a.relativePath === relativePath)
  );
  const resolvedPath = relativePath ?? matchedAsset?.relativePath;

  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [missingError, setMissingError] = useState(false);

  useEffect(() => {
    if (!resolvedPath) return;
    let cancelled = false;
    let created: string | null = null;

    const load = async () => {
      const res = await getBookAsset(bookId, resolvedPath);
      if (cancelled) return;
      if (res.ok && res.data) {
        const safeMime = resolveSafeRenderableImageMime(res.data.mimeType, res.data.relativePath);
        if (!safeMime) {
          setMissingError(true);
          return;
        }
        const copy = new Uint8Array(res.data.data);
        const blob = new Blob([copy], { type: safeMime });
        created = URL.createObjectURL(blob);
        setBlobUrl(created);
        setMissingError(false);
      } else {
        setMissingError(true);
      }
    };

    void load();
    return () => {
      cancelled = true;
      if (created) URL.revokeObjectURL(created);
    };
  }, [bookId, getBookAsset, resolvedPath]);

  return (
    <figure
      className="space-y-2.5 rounded-lg border p-4"
      style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold">{title}</span>
        {resolvedPath && (
          <span className="font-mono text-[10px]" style={{ color: 'var(--text-secondary)' }}>
            {resolvedPath}
          </span>
        )}
      </div>

      {blobUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={blobUrl}
          alt={altText}
          className="max-h-80 w-full rounded border object-contain p-2"
          style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-canvas)' }}
        />
      ) : textFallback ? (
        <pre
          aria-label={altText}
          className="overflow-x-auto rounded border p-3.5 font-mono text-xs leading-relaxed"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--bg-canvas)',
            color: 'var(--text-primary)',
          }}
        >
          {textFallback}
        </pre>
      ) : missingError ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded border px-3 py-2.5 text-xs"
          style={{
            borderColor: 'var(--status-error)',
            backgroundColor: 'var(--status-error-bg)',
            color: 'var(--status-error)',
          }}
        >
          <ImageOff className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Diagram asset unavailable locally ({resolvedPath ?? assetId ?? 'unspecified path'}). Ensure the full book package archive is installed.
          </span>
        </div>
      ) : (
        <div
          className="rounded border px-3 py-2 font-mono text-xs"
          style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
        >
          Loading offline diagram ({resolvedPath})…
        </div>
      )}

      {caption && (
        <figcaption className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

export function RichContentRenderer({
  blocks,
  bookId,
  assets,
  onExploreVisualization,
}: {
  blocks: ContentBlock[];
  bookId: string;
  assets?: AssetReference[];
  onExploreVisualization?: () => void;
}) {
  return (
    <div className="space-y-5">
      {blocks.map((block, index) => {
        const key = block.id ?? `blk-${block.type}-${index}`;

        switch (block.type) {
          case 'heading': {
            if (block.level === 2) {
              return (
                <h2 key={key} className="pt-2 text-lg font-semibold tracking-tight sm:text-xl">
                  {block.text}
                </h2>
              );
            }
            if (block.level === 3) {
              return (
                <h3 key={key} className="pt-1 text-base font-semibold tracking-tight">
                  {block.text}
                </h3>
              );
            }
            return (
              <h4
                key={key}
                className="font-mono text-xs font-semibold uppercase tracking-wider"
                style={{ color: 'var(--text-secondary)' }}
              >
                {block.text}
              </h4>
            );
          }

          case 'paragraph':
            return (
              <p key={key} className="max-w-[72ch] text-[15px] leading-relaxed" style={{ color: 'var(--text-primary)' }}>
                <InlineRuns runs={block.runs} />
              </p>
            );

          case 'list': {
            const ListTag = block.ordered ? 'ol' : 'ul';
            return (
              <ListTag
                key={key}
                className={`max-w-[72ch] space-y-2 pl-5 text-[15px] leading-relaxed ${
                  block.ordered ? 'list-decimal' : 'list-disc'
                }`}
                style={{ color: 'var(--text-primary)' }}
              >
                {block.items.map((itemRuns, itemIdx) => (
                  <li key={itemIdx}>
                    <InlineRuns runs={itemRuns} />
                  </li>
                ))}
              </ListTag>
            );
          }

          case 'code':
            return (
              <SyntaxCodeBlock
                key={key}
                title={block.title}
                language={block.language}
                code={block.code}
                caption={block.caption}
                expectedOutput={block.expectedOutput}
                highlightLines={block.highlightLines}
              />
            );

          case 'table':
            return (
              <figure
                key={key}
                className="overflow-hidden rounded-lg border"
                style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
              >
                <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={block.caption ?? 'Comparison table'}>
                  <table className="w-full min-w-[460px] border-collapse text-left text-xs sm:text-sm">
                    <thead>
                      <tr
                        className="border-b font-mono text-[11px] uppercase tracking-wider"
                        style={{
                          borderColor: 'var(--border-strong)',
                          backgroundColor: 'var(--bg-elevated)',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        {block.headers.map((h, hIdx) => (
                          <th key={hIdx} scope="col" className="px-4 py-2.5 font-semibold">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
                      {block.rows.map((row, rIdx) => (
                        <tr key={rIdx} className="align-top">
                          {row.map((cellRuns, cIdx) => (
                            <td
                              key={cIdx}
                              className="px-4 py-2.5 leading-relaxed"
                              style={{ color: cIdx === 0 ? 'var(--text-primary)' : 'var(--text-secondary)' }}
                            >
                              <InlineRuns runs={cellRuns} />
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {block.caption && (
                  <figcaption
                    className="border-t px-4 py-2 text-xs"
                    style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
                  >
                    {block.caption}
                  </figcaption>
                )}
              </figure>
            );

          case 'callout': {
            const Icon =
              block.variant === 'warning'
                ? AlertTriangle
                : block.variant === 'important-concept'
                  ? BookOpenCheck
                  : block.variant === 'tip'
                    ? Lightbulb
                    : Info;
            const roleAttr = block.variant === 'warning' ? 'note' : 'note';
            const borderColor =
              block.variant === 'warning' ? 'var(--status-error)' : 'var(--border-strong)';
            const labelTag =
              block.variant === 'important-concept'
                ? 'Important Concept'
                : block.variant === 'warning'
                  ? 'Warning / Misconception Trap'
                  : block.variant === 'tip'
                    ? 'Engineering Tip'
                    : 'Note';
            return (
              <aside
                key={key}
                role={roleAttr}
                aria-label={`${labelTag}: ${block.title}`}
                className="rounded-r-lg border border-l-4 p-4 text-sm"
                style={{
                  borderColor: 'var(--border-subtle)',
                  borderLeftColor: borderColor,
                  backgroundColor:
                    block.variant === 'warning' ? 'var(--bg-elevated)' : 'var(--bg-surface)',
                }}
              >
                <div className="mb-1.5 flex items-center gap-2 font-semibold">
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{block.title}</span>
                  <span
                    className="ml-auto rounded border px-1.5 py-0.5 font-mono text-[10px] uppercase"
                    style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-secondary)' }}
                  >
                    {labelTag}
                  </span>
                </div>
                <p className="max-w-[70ch] text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  <InlineRuns runs={block.runs} />
                </p>
                {block.items && block.items.length > 0 && (
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {block.items.map((it, idx) => (
                      <li key={idx}>{it}</li>
                    ))}
                  </ul>
                )}
              </aside>
            );
          }

          case 'diagram':
            return (
              <DiagramBlockView
                key={key}
                bookId={bookId}
                assets={assets}
                assetId={block.assetId}
                relativePath={block.relativePath}
                title={block.title}
                altText={block.altText}
                caption={block.caption}
                textFallback={block.textFallback}
              />
            );

          case 'visualization':
            return (
              <VisualizationHost
                key={key}
                id={block.visualizationId}
                title={block.title}
                description={block.description}
                whatYouAreSeeing={block.whatYouAreSeeing}
                onExplore={onExploreVisualization ?? (() => {})}
              />
            );

          case 'math':
            return (
              <figure
                key={key}
                className="rounded-lg border px-4 py-3 text-center"
                style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
              >
                <div
                  role="math"
                  aria-label={block.tex}
                  className={block.display !== false ? 'font-mono text-base font-medium sm:text-lg' : 'font-mono text-sm'}
                  style={{ color: 'var(--text-primary)' }}
                >
                  {renderOfflineMathText(block.tex)}
                </div>
                {block.caption && (
                  <figcaption className="mt-1.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                    {block.caption}
                  </figcaption>
                )}
              </figure>
            );
        }
      })}
    </div>
  );
}
