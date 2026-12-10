import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, BookOpen, Clock, Download, Layers, Package } from 'lucide-react';
import { PublicCatalogShell } from '@/components/catalog/PublicCatalogShell';
import { defaultPublicCatalog, formatBytes } from '@/lib/catalog';

export function generateStaticParams() {
  return defaultPublicCatalog.getPublishedSubjects().map((s) => ({ subjectId: s.id }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ subjectId: string }>;
}): Promise<Metadata> {
  const { subjectId } = await params;
  const subj = defaultPublicCatalog.getPublishedSubjectById(subjectId);
  if (!subj) {
    return { title: 'Subject Not Found — Engineering Lab' };
  }
  return {
    title: `${subj.title} Curriculum — Engineering Lab Catalog`,
    description: subj.description,
    alternates: {
      canonical: `/catalog/subjects/${subj.id}`,
    },
  };
}

export default async function SubjectDetailPage({
  params,
}: {
  params: Promise<{ subjectId: string }>;
}) {
  const { subjectId } = await params;
  const subject = defaultPublicCatalog.getPublishedSubjectById(subjectId);
  if (!subject) {
    notFound();
  }

  const books = defaultPublicCatalog.getBooksForSubject(subject.id);
  const packs = defaultPublicCatalog.getPacksForSubject(subject.id);

  return (
    <PublicCatalogShell activeNav="subjects">
      <div className="space-y-8">
        <div>
          <Link
            href="/catalog#subjects"
            className="inline-flex items-center gap-1.5 font-mono text-xs underline-offset-4 hover:underline"
            style={{ color: 'var(--text-secondary)' }}
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            All Subjects
          </Link>
        </div>

        <header className="space-y-2 border-b pb-6" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider" style={{ color: 'var(--text-secondary)' }}>
            <Layers className="h-4 w-4" aria-hidden="true" />
            <span>Subject Area · {books.length} Book(s) · ~{subject.estimatedHours}h</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{subject.title}</h1>
          <p className="max-w-3xl text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            {subject.description}
          </p>
        </header>

        {/* Books in Subject */}
        <section className="space-y-4">
          <h2 className="text-lg font-semibold">Published Books in {subject.title}</h2>
          <div className="space-y-4">
            {books.map((book) => (
              <article
                key={book.id}
                className="flex flex-col justify-between gap-4 rounded-lg border p-5 sm:flex-row sm:items-start"
                style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-surface)' }}
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-2 font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                    <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>v{book.version}</span>
                    <span>·</span>
                    <span className="capitalize">{book.difficulty}</span>
                    <span>·</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" aria-hidden="true" />
                      {book.chapterCount} chapters (~{book.estimatedHours}h)
                    </span>
                  </div>
                  <h3 className="text-lg font-semibold">
                    <Link href={`/catalog/books/${book.id}`} className="underline-offset-4 hover:underline">
                      {book.title}
                    </Link>
                  </h3>
                  <p className="max-w-2xl text-sm" style={{ color: 'var(--text-secondary)' }}>
                    {book.shortDescription}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  <Link
                    href={`/catalog/books/${book.id}`}
                    className="inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold"
                    style={{
                      backgroundColor: 'var(--btn-primary-bg)',
                      color: 'var(--btn-primary-fg)',
                    }}
                  >
                    Inspect Syllabus
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                  {book.packageArtifact.downloadAvailable && (
                    <a
                      href={book.packageArtifact.downloadPath}
                      download={book.packageArtifact.fileName}
                      className="inline-flex items-center gap-1.5 rounded-md border px-3 py-2 font-mono text-xs hover:bg-[var(--bg-elevated)]"
                      style={{ borderColor: 'var(--border-subtle)' }}
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      {formatBytes(book.packageArtifact.sizeBytes)}
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Related Packs */}
        {packs.length > 0 && (
          <section className="space-y-3 border-t pt-6" style={{ borderColor: 'var(--border-subtle)' }}>
            <h2 className="text-lg font-semibold">Packs Covering {subject.title}</h2>
            <div className="grid gap-3">
              {packs.map((pack) => (
                <Link
                  key={pack.id}
                  href={`/catalog/packs/${pack.id}`}
                  className="flex items-center justify-between gap-4 rounded-lg border p-4 transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-elevated)]"
                  style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 font-mono text-[11px]" style={{ color: 'var(--text-secondary)' }}>
                      <Package className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Pack v{pack.version} · {pack.totalBooks} books · ~{pack.estimatedTotalHours}h</span>
                    </div>
                    <div className="text-sm font-semibold">{pack.title}</div>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </PublicCatalogShell>
  );
}
