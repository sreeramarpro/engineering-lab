import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  FolderKanban,
  GitBranch,
  Layers,
  Lock,
} from 'lucide-react';
import { AppShell } from '@/components/shell/AppShell';
import {
  CAREER_ROLES,
  CURRICULUM_BOOKS,
  CURRICULUM_PROJECTS,
  getCurriculumBookById,
  getCurriculumPackById,
  MILESTONES,
} from '@/lib/pathways/curriculumData';
import { LIFECYCLE_STATUS_LABELS } from '@/lib/pathways/pathwayEngine';

export function generateStaticParams() {
  return CURRICULUM_BOOKS.map((b) => ({ bookId: b.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ bookId: string }>;
}): Promise<Metadata> {
  const { bookId } = await params;
  const book = getCurriculumBookById(bookId);
  if (!book) {
    return { title: 'Book Blueprint Not Found — Engineering Lab' };
  }
  return {
    title: `${book.title} — Blueprint & Roadmap | Engineering Lab`,
    description: book.description,
  };
}

export default async function CurriculumBookBlueprintPage({
  params,
}: {
  params: Promise<{ bookId: string }>;
}) {
  const { bookId } = await params;
  const book = getCurriculumBookById(bookId);
  if (!book) {
    notFound();
  }

  const pack = book.packId === 'standalone' ? undefined : getCurriculumPackById(book.packId);
  const prereqBooks = book.prerequisites
    .map((id) => getCurriculumBookById(id))
    .filter((b): b is NonNullable<typeof b> => Boolean(b));
  const recPrereqBooks = book.recommendedPrerequisites
    .map((id) => getCurriculumBookById(id))
    .filter((b): b is NonNullable<typeof b> => Boolean(b));
  const unlocksBooks = CURRICULUM_BOOKS.filter((b) => b.prerequisites.includes(book.id));
  const unlocksProjects = CURRICULUM_PROJECTS.filter((p) => p.prerequisites.includes(book.id));

  const isPublished = book.defaultStatus === 'published';

  return (
    <AppShell currentCourseLabel="BOOK BLUEPRINT">
      <div className="mx-auto min-w-0 max-w-5xl space-y-8 overflow-x-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/curriculum"
            className="inline-flex items-center gap-1.5 font-mono text-xs underline"
            style={{ color: 'var(--text-secondary)' }}
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Curriculum Explorer</span>
          </Link>
          <Link
            href="/learning-paths"
            className="inline-flex items-center gap-1.5 font-mono text-xs underline"
            style={{ color: 'var(--text-secondary)' }}
          >
            <span>Open Role Pathways</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {/* Header */}
        <header
          className="space-y-4 rounded-xl border p-5 sm:p-6"
          style={{
            borderColor: 'var(--border-subtle)',
            backgroundColor: 'var(--bg-surface)',
          }}
        >
          <div className="flex flex-wrap items-center gap-2">
            <span
              className="rounded border px-2 py-0.5 font-mono text-[11px] font-semibold"
              style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-elevated)' }}
            >
              {book.shortCode} · {book.id}
            </span>
            <span
              className="inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[10px] font-semibold uppercase"
              style={{
                borderColor: isPublished ? 'var(--status-success)' : 'var(--border-subtle)',
                backgroundColor: isPublished ? 'var(--status-success-bg)' : 'var(--bg-elevated)',
                color: isPublished ? 'var(--status-success)' : 'var(--text-secondary)',
              }}
            >
              {isPublished ? (
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
              ) : (
                <Lock className="h-3 w-3" aria-hidden="true" />
              )}
              {LIFECYCLE_STATUS_LABELS[book.defaultStatus]}
            </span>
            <span
              className="inline-flex items-center gap-1 font-mono text-xs"
              style={{ color: 'var(--text-secondary)' }}
            >
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {book.estimatedHours}h
              {book.optionalExtensionHours ? ` (+${book.optionalExtensionHours}h opt)` : ''}
            </span>
          </div>

          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{book.title}</h1>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            {book.description}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            {pack ? (
              <span
                className="inline-flex items-center gap-1.5 rounded border px-2.5 py-1 font-mono text-xs"
                style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
              >
                <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                Pack {String(pack.number).padStart(2, '0')}: {pack.title}
              </span>
            ) : (
              <span
                className="inline-flex items-center gap-1.5 rounded border px-2.5 py-1 font-mono text-xs"
                style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}
              >
                Standalone Book (Independent of Packs 1–10)
              </span>
            )}

            {book.hasCatalogPage ? (
              <Link
                href={`/catalog/books/${book.id}`}
                className="inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--btn-primary-bg)',
                  color: 'var(--btn-primary-fg)',
                }}
              >
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isPublished ? 'Open in Catalog (Installable)' : 'Open Catalog Roadmap'}</span>
              </Link>
            ) : (
              <span
                className="rounded border px-3 py-1.5 font-mono text-xs"
                style={{
                  borderColor: 'var(--status-warning)',
                  backgroundColor: 'var(--status-warning-bg)',
                  color: 'var(--status-warning)',
                }}
              >
                Approved Academic Blueprint — Chapters not yet authored (Not installable)
              </span>
            )}
          </div>

          {book.notes && (
            <div
              className="rounded border px-3 py-2 font-mono text-xs"
              style={{
                borderColor: 'var(--border-subtle)',
                backgroundColor: 'var(--bg-elevated)',
                color: 'var(--text-secondary)',
              }}
            >
              Note: {book.notes}
            </div>
          )}

          {book.id === 'nosql-document-cache-search' && (
            <div
              className="rounded border px-3 py-2 text-xs"
              style={{
                borderColor: 'var(--border-strong)',
                backgroundColor: 'var(--bg-elevated)',
              }}
            >
              <strong>Included Milestone — {MILESTONES['n1-rag-milestone'].title} (9.0h):</strong>{' '}
              {MILESTONES['n1-rag-milestone'].description}
            </div>
          )}
        </header>

        {/* Learning Outcomes & Competencies */}
        <section className="grid gap-6 md:grid-cols-2">
          <div
            className="space-y-3 rounded-xl border p-5"
            style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
          >
            <h2 className="text-base font-semibold">Planned Learning Outcomes</h2>
            <ul className="list-disc space-y-2 pl-4 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {book.learningOutcomes.map((lo) => (
                <li key={lo}>{lo}</li>
              ))}
            </ul>
          </div>

          <div
            className="space-y-3 rounded-xl border p-5"
            style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
          >
            <h2 className="text-base font-semibold">Target Competencies</h2>
            <div className="flex flex-wrap gap-2">
              {book.competencies.map((c) => (
                <span
                  key={c}
                  className="rounded border px-2.5 py-1 font-mono text-xs"
                  style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-elevated)' }}
                >
                  {c}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Prerequisite & Unlock Graph */}
        <section
          className="space-y-4 rounded-xl border p-5"
          style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
        >
          <div className="flex items-center gap-2">
            <GitBranch className="h-4 w-4" aria-hidden="true" />
            <h2 className="text-base font-semibold">Prerequisite &amp; Dependency Graph</h2>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div className="space-y-2 rounded-lg border p-3.5" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}>
              <div className="font-mono text-[11px] font-semibold uppercase" style={{ color: 'var(--text-secondary)' }}>
                Hard Prerequisites ({prereqBooks.length})
              </div>
              {prereqBooks.length === 0 ? (
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>None (entry-level).</p>
              ) : (
                <ul className="space-y-1.5 text-xs">
                  {prereqBooks.map((pb) => (
                    <li key={pb.id}>
                      <Link href={`/curriculum/books/${pb.id}`} className="underline">
                        {pb.shortCode} · {pb.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
              {recPrereqBooks.length > 0 && (
                <div className="pt-2 text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                  Recommended: {recPrereqBooks.map((r) => r.shortCode).join(', ')}
                </div>
              )}
            </div>

            <div className="space-y-2 rounded-lg border p-3.5" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}>
              <div className="font-mono text-[11px] font-semibold uppercase" style={{ color: 'var(--text-secondary)' }}>
                Unlocks Downstream Books ({unlocksBooks.length})
              </div>
              {unlocksBooks.length === 0 ? (
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>Terminal specialization Book.</p>
              ) : (
                <ul className="space-y-1.5 text-xs">
                  {unlocksBooks.map((ub) => (
                    <li key={ub.id}>
                      <Link href={`/curriculum/books/${ub.id}`} className="underline">
                        {ub.shortCode} · {ub.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="space-y-2 rounded-lg border p-3.5" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}>
              <div className="font-mono text-[11px] font-semibold uppercase" style={{ color: 'var(--text-secondary)' }}>
                Unlocks Projects ({unlocksProjects.length})
              </div>
              {unlocksProjects.length === 0 ? (
                <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>No direct project gate.</p>
              ) : (
                <ul className="space-y-1.5 text-xs">
                  {unlocksProjects.map((up) => (
                    <li key={up.id} className="flex items-start gap-1.5">
                      <FolderKanban className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        <strong>{up.id}</strong>: {up.title} ({up.estimatedHours}h)
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>

        {/* Relevance Across All 6 Roles */}
        <section
          className="space-y-4 rounded-xl border p-5"
          style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
        >
          <h2 className="text-base font-semibold">Career Relevance Across All Six Roles</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {CAREER_ROLES.map((role) => {
              const entry = role.relevanceEntries.find((e) => e.unitId === book.id);
              const rel = entry?.relevance ?? 'optional';
              const label =
                rel === 'essential'
                  ? 'Essential'
                  : rel === 'essential-prereq'
                    ? 'Essential (Prereq)'
                    : rel === 'recommended'
                      ? 'Recommended'
                      : 'Optional';
              return (
                <div
                  key={role.id}
                  className="space-y-1.5 rounded-lg border p-3 text-xs"
                  style={{
                    borderColor:
                      rel === 'essential' || rel === 'essential-prereq'
                        ? 'var(--border-strong)'
                        : 'var(--border-subtle)',
                    backgroundColor: 'var(--bg-elevated)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">{role.title}</span>
                    <span className="rounded border px-1.5 py-0.5 font-mono text-[10px] uppercase">
                      {label}
                    </span>
                  </div>
                  <p className="text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                    {entry?.rationale ?? 'Not required for this role.'}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
