import { PublicCatalogManifestSchema } from '@/lib/catalog/schemas';
import type {
  CatalogBookEntry,
  CatalogPackEntry,
  CatalogSubjectEntry,
  PublicCatalogManifest,
} from '@/types/catalog';

export interface CatalogValidationIssue {
  code:
    | 'SCHEMA_INVALID'
    | 'DUPLICATE_ID'
    | 'MISSING_BOOK_REF'
    | 'MISSING_PACK_REF'
    | 'MISSING_SUBJECT_REF'
    | 'INVALID_PACK_BOOK_LINK'
    | 'INVALID_PUBLICATION_LIFECYCLE';
  scope: string;
  message: string;
}

function isVerifiedPublishedEntry(entry: {
  publicationStatus: string;
  curriculumLifecycleStatus: string;
  pedagogicalVerification: string;
}): boolean {
  return (
    entry.publicationStatus === 'published' &&
    (entry.curriculumLifecycleStatus === 'verified' ||
      entry.curriculumLifecycleStatus === 'published') &&
    entry.pedagogicalVerification === 'verified'
  );
}

function isProposedUpcomingEntry(entry: CatalogBookEntry): boolean {
  return (
    entry.publicationStatus === 'proposed' &&
    entry.curriculumLifecycleStatus === 'proposed' &&
    !entry.packageArtifact.downloadAvailable &&
    entry.packageArtifact.sizeBytes === 0
  );
}

export function validateCatalogManifest(
  raw: unknown
): { ok: true; catalog: PublicCatalogManifest } | { ok: false; issues: CatalogValidationIssue[] } {
  const parsed = PublicCatalogManifestSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      ok: false,
      issues: parsed.error.issues.map((iss) => ({
        code: 'SCHEMA_INVALID',
        scope: iss.path.map(String).join('.') || 'catalog',
        message: iss.message,
      })),
    };
  }

  const catalog = parsed.data;
  const issues: CatalogValidationIssue[] = [];

  const subjectIds = new Set<string>();
  for (const s of catalog.subjects) {
    if (subjectIds.has(s.id)) {
      issues.push({
        code: 'DUPLICATE_ID',
        scope: `subject:${s.id}`,
        message: `Duplicate subject ID "${s.id}" in catalog.`,
      });
    }
    subjectIds.add(s.id);
  }

  const bookIds = new Set<string>();
  const booksById = new Map<string, CatalogBookEntry>();
  for (const b of catalog.books) {
    if (bookIds.has(b.id)) {
      issues.push({
        code: 'DUPLICATE_ID',
        scope: `book:${b.id}`,
        message: `Duplicate book ID "${b.id}" in catalog.`,
      });
    }
    bookIds.add(b.id);
    booksById.set(b.id, b);

    if (!subjectIds.has(b.subjectId)) {
      issues.push({
        code: 'MISSING_SUBJECT_REF',
        scope: `book:${b.id}`,
        message: `Book "${b.id}" references missing subject "${b.subjectId}".`,
      });
    }

    if (b.publicationStatus === 'published' && !isVerifiedPublishedEntry(b)) {
      issues.push({
        code: 'INVALID_PUBLICATION_LIFECYCLE',
        scope: `book:${b.id}`,
        message: `Book "${b.id}" cannot claim publicationStatus "published" while curriculumLifecycleStatus="${b.curriculumLifecycleStatus}" and pedagogicalVerification="${b.pedagogicalVerification}".`,
      });
    }

    if (b.publicationStatus === 'proposed' && !isProposedUpcomingEntry(b)) {
      issues.push({
        code: 'INVALID_PUBLICATION_LIFECYCLE',
        scope: `book:${b.id}`,
        message: `Proposed book "${b.id}" must have curriculumLifecycleStatus="proposed" and downloadAvailable=false.`,
      });
    }
  }

  const packIds = new Set<string>();
  const packsById = new Map<string, CatalogPackEntry>();
  for (const p of catalog.packs) {
    if (packIds.has(p.id)) {
      issues.push({
        code: 'DUPLICATE_ID',
        scope: `pack:${p.id}`,
        message: `Duplicate pack ID "${p.id}" in catalog.`,
      });
    }
    packIds.add(p.id);
    packsById.set(p.id, p);

    for (const bid of p.bookIds) {
      if (!booksById.has(bid)) {
        issues.push({
          code: 'MISSING_BOOK_REF',
          scope: `pack:${p.id}`,
          message: `Pack "${p.id}" references missing book "${bid}".`,
        });
      } else if (!booksById.get(bid)!.includedInPackIds.includes(p.id)) {
        issues.push({
          code: 'INVALID_PACK_BOOK_LINK',
          scope: `pack:${p.id}:book:${bid}`,
          message: `Book "${bid}" does not declare pack "${p.id}" in includedInPackIds.`,
        });
      }
    }

    for (const sid of p.subjectIds) {
      if (!subjectIds.has(sid)) {
        issues.push({
          code: 'MISSING_SUBJECT_REF',
          scope: `pack:${p.id}`,
          message: `Pack "${p.id}" references missing subject "${sid}".`,
        });
      }
    }

    if (p.publicationStatus === 'published' && !isVerifiedPublishedEntry(p)) {
      issues.push({
        code: 'INVALID_PUBLICATION_LIFECYCLE',
        scope: `pack:${p.id}`,
        message: `Pack "${p.id}" cannot claim publicationStatus "published" while curriculumLifecycleStatus="${p.curriculumLifecycleStatus}" and pedagogicalVerification="${p.pedagogicalVerification}".`,
      });
    }
  }

  for (const b of catalog.books) {
    for (const pid of b.includedInPackIds) {
      if (!packsById.has(pid)) {
        issues.push({
          code: 'MISSING_PACK_REF',
          scope: `book:${b.id}`,
          message: `Book "${b.id}" lists nonexistent pack "${pid}" in includedInPackIds.`,
        });
      }
    }
  }

  for (const s of catalog.subjects) {
    for (const bid of s.bookIds) {
      if (!booksById.has(bid)) {
        issues.push({
          code: 'MISSING_BOOK_REF',
          scope: `subject:${s.id}`,
          message: `Subject "${s.id}" references missing book "${bid}".`,
        });
      }
    }
    for (const pid of s.packIds) {
      if (!packsById.has(pid)) {
        issues.push({
          code: 'MISSING_PACK_REF',
          scope: `subject:${s.id}`,
          message: `Subject "${s.id}" references missing pack "${pid}".`,
        });
      }
    }
  }

  if (issues.length > 0) {
    return { ok: false, issues };
  }

  return { ok: true, catalog };
}

export type CatalogSortOption = 'featured' | 'title' | 'duration-asc' | 'duration-desc' | 'updated';
export type DurationBucket = 'all' | 'short' | 'medium' | 'long';

export interface CatalogFilterQuery {
  search?: string;
  subjectId?: string;
  difficulty?: string;
  duration?: DurationBucket;
  sort?: CatalogSortOption;
}

export interface CatalogSearchResultHit {
  kind: 'pack' | 'book' | 'subject';
  id: string;
  title: string;
  subtitle: string;
  href: string;
  matchedIn: string;
}

export interface PublicCatalogService {
  getManifestMetadata: () => {
    schemaVersion: string;
    catalogVersion: string;
    generatedAt: string;
    downloadBaseUrl: string;
  };
  getPublishedPacks: (filter?: CatalogFilterQuery) => CatalogPackEntry[];
  getPublishedPackById: (packId: string) => CatalogPackEntry | undefined;
  getDiscoverablePacks: (filter?: CatalogFilterQuery) => CatalogPackEntry[];
  getDiscoverablePackById: (packId: string) => CatalogPackEntry | undefined;
  getPackMembershipByLifecycle: (packId: string) => {
    available: CatalogBookEntry[];
    inDevelopment: CatalogBookEntry[];
    upcoming: CatalogBookEntry[];
  };
  getPublishedBooks: (filter?: CatalogFilterQuery) => CatalogBookEntry[];
  getPublishedBookById: (bookId: string) => CatalogBookEntry | undefined;
  getUpcomingBooks: () => CatalogBookEntry[];
  getInDevelopmentBooks: () => CatalogBookEntry[];
  getCatalogBookById: (bookId: string) => CatalogBookEntry | undefined;
  getPublishedSubjects: () => CatalogSubjectEntry[];
  getPublishedSubjectById: (subjectId: string) => CatalogSubjectEntry | undefined;
  getBooksForPack: (packId: string) => CatalogBookEntry[];
  getPacksForBook: (bookId: string) => CatalogPackEntry[];
  getBooksForSubject: (subjectId: string) => CatalogBookEntry[];
  getPacksForSubject: (subjectId: string) => CatalogPackEntry[];
  searchCatalog: (query: string) => CatalogSearchResultHit[];
}

function matchesDurationBucket(hours: number, bucket?: DurationBucket): boolean {
  if (!bucket || bucket === 'all') return true;
  if (bucket === 'short') return hours <= 5;
  if (bucket === 'medium') return hours > 5 && hours <= 12;
  return hours > 12;
}

export function createPublicCatalogService(rawCatalog: unknown): PublicCatalogService {
  const validation = validateCatalogManifest(rawCatalog);
  if (!validation.ok) {
    throw new Error(
      `Public catalog validation failed: ${validation.issues
        .map((i) => `[${i.code}] ${i.scope}: ${i.message}`)
        .join('; ')}`
    );
  }
  const manifest = validation.catalog;

  // Strictly expose ONLY verified, human-reviewed, and explicitly published packs and books
  const publishedBooks = manifest.books.filter(isVerifiedPublishedEntry);
  const publishedBookIds = new Set(publishedBooks.map((b) => b.id));
  const publishedBooksById = new Map(publishedBooks.map((b) => [b.id, b]));

  // Roadmap-only upcoming books (never installable or downloadable)
  const upcomingBooks = manifest.books.filter(isProposedUpcomingEntry);
  const upcomingBooksById = new Map(upcomingBooks.map((b) => [b.id, b]));
  // In-development / re-releasing books (previewable, never installable or downloadable)
  const inDevelopmentBooks = manifest.books.filter(
    (b) => b.publicationStatus === 'draft' || b.publicationStatus === 'reviewed'
  );
  const inDevelopmentBooksById = new Map(inDevelopmentBooks.map((b) => [b.id, b]));
  const allBooksById = new Map(manifest.books.map((b) => [b.id, b]));

  // Discoverable packs: either fully published OR expanding paths containing >= 1 published/proposed book
  const discoverablePacks = manifest.packs.filter(
    (p) =>
      isVerifiedPublishedEntry(p) ||
      p.bookIds.some((bid) => publishedBookIds.has(bid) || upcomingBooksById.has(bid))
  );
  const discoverablePacksById = new Map(discoverablePacks.map((p) => [p.id, p]));

  const publishedPacks = manifest.packs
    .filter(isVerifiedPublishedEntry)
    .map((p) => {
      const visibleBookIds = p.bookIds.filter((bid) => publishedBookIds.has(bid));
      return {
        ...p,
        bookIds: visibleBookIds,
        totalBooks: visibleBookIds.length,
      };
    })
    .filter((p) => p.bookIds.length > 0);
  const publishedPackIds = new Set(publishedPacks.map((p) => p.id));
  const publishedPacksById = new Map(publishedPacks.map((p) => [p.id, p]));

  // Only show subjects with >= 1 published book (never show empty categories)
  const publishedSubjects = manifest.subjects
    .map((s) => {
      const visibleBooks = publishedBooks.filter((b) => b.subjectId === s.id);
      const visibleBookSet = new Set(visibleBooks.map((b) => b.id));
      const visiblePacks = publishedPacks.filter(
        (p) => p.subjectIds.includes(s.id) || p.bookIds.some((bid) => visibleBookSet.has(bid))
      );
      return {
        ...s,
        bookIds: visibleBooks.map((b) => b.id),
        packIds: visiblePacks.map((p) => p.id),
        estimatedHours:
          Math.round(visibleBooks.reduce((sum, b) => sum + b.estimatedHours, 0) * 10) / 10,
      };
    })
    .filter((s) => s.bookIds.length > 0)
    .sort((a, b) => a.order - b.order);

  const publishedSubjectsById = new Map(publishedSubjects.map((s) => [s.id, s]));

  const filterPackList = (
    source: CatalogPackEntry[],
    filter?: CatalogFilterQuery
  ): CatalogPackEntry[] => {
    const q = filter?.search?.trim().toLowerCase() ?? '';
    const list = source.filter((p) => {
      if (filter?.subjectId && filter.subjectId !== 'all' && !p.subjectIds.includes(filter.subjectId)) {
        return false;
      }
      if (filter?.difficulty && filter.difficulty !== 'all' && p.difficulty !== filter.difficulty) {
        return false;
      }
      if (!matchesDurationBucket(p.estimatedTotalHours, filter?.duration)) {
        return false;
      }
      if (!q) return true;
      const inBooks = p.bookIds.some((bid) => {
        const b = allBooksById.get(bid);
        return b
          ? b.title.toLowerCase().includes(q) ||
              b.chapters.some((c) => c.title.toLowerCase().includes(q))
          : false;
      });
      return (
        p.title.toLowerCase().includes(q) ||
        p.shortDescription.toLowerCase().includes(q) ||
        p.detailedDescription.toLowerCase().includes(q) ||
        p.subjectTitles.some((st) => st.toLowerCase().includes(q)) ||
        p.learningOutcomes.some((lo) => lo.toLowerCase().includes(q)) ||
        p.keywords.some((kw) => kw.toLowerCase().includes(q)) ||
        inBooks
      );
    });

    const sort = filter?.sort ?? 'featured';
    return [...list].sort((a, b) => {
      if (sort === 'title') return a.title.localeCompare(b.title);
      if (sort === 'duration-asc') return a.estimatedTotalHours - b.estimatedTotalHours;
      if (sort === 'duration-desc') return b.estimatedTotalHours - a.estimatedTotalHours;
      if (sort === 'updated') return b.lastUpdated.localeCompare(a.lastUpdated);
      return 0;
    });
  };

  const getPublishedPacks = (filter?: CatalogFilterQuery): CatalogPackEntry[] =>
    filterPackList(publishedPacks, filter);

  const getDiscoverablePacks = (filter?: CatalogFilterQuery): CatalogPackEntry[] =>
    filterPackList(discoverablePacks, filter);

  const getPublishedBooks = (filter?: CatalogFilterQuery): CatalogBookEntry[] => {
    const q = filter?.search?.trim().toLowerCase() ?? '';
    const list = publishedBooks.filter((b) => {
      if (filter?.subjectId && filter.subjectId !== 'all' && b.subjectId !== filter.subjectId) {
        return false;
      }
      if (filter?.difficulty && filter.difficulty !== 'all' && b.difficulty !== filter.difficulty) {
        return false;
      }
      if (!matchesDurationBucket(b.estimatedHours, filter?.duration)) {
        return false;
      }
      if (!q) return true;
      return (
        b.title.toLowerCase().includes(q) ||
        b.shortTitle.toLowerCase().includes(q) ||
        b.shortDescription.toLowerCase().includes(q) ||
        b.detailedDescription.toLowerCase().includes(q) ||
        b.subjectTitle.toLowerCase().includes(q) ||
        b.learningOutcomes.some((o) => o.statement.toLowerCase().includes(q)) ||
        b.keywords.some((kw) => kw.toLowerCase().includes(q)) ||
        b.chapters.some(
          (ch) =>
            ch.title.toLowerCase().includes(q) ||
            ch.keywords.some((kw) => kw.toLowerCase().includes(q))
        )
      );
    });

    const sort = filter?.sort ?? 'featured';
    return [...list].sort((a, b) => {
      if (sort === 'title') return a.title.localeCompare(b.title);
      if (sort === 'duration-asc') return a.estimatedHours - b.estimatedHours;
      if (sort === 'duration-desc') return b.estimatedHours - a.estimatedHours;
      if (sort === 'updated') return b.lastUpdated.localeCompare(a.lastUpdated);
      return 0;
    });
  };

  const searchCatalog = (query: string): CatalogSearchResultHit[] => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const hits: CatalogSearchResultHit[] = [];

    for (const p of discoverablePacks) {
      if (
        p.title.toLowerCase().includes(q) ||
        p.shortDescription.toLowerCase().includes(q) ||
        p.keywords.some((k) => k.toLowerCase().includes(q)) ||
        p.learningOutcomes.some((o) => o.toLowerCase().includes(q))
      ) {
        hits.push({
          kind: 'pack',
          id: p.id,
          title: p.title,
          subtitle: isVerifiedPublishedEntry(p)
            ? `Pack · ${p.totalBooks} books · v${p.version}`
            : `Expanding Learning Path · ${p.bookIds.length} subjects`,
          href: `/catalog/packs/${p.id}`,
          matchedIn: p.title.toLowerCase().includes(q) ? 'pack title' : 'pack curriculum',
        });
      }
    }

    for (const b of publishedBooks) {
      const matchedChapter = b.chapters.find((c) => c.title.toLowerCase().includes(q));
      const matchedOutcome = b.learningOutcomes.find((o) =>
        o.statement.toLowerCase().includes(q)
      );
      const matchedKeyword = b.keywords.find((k) => k.toLowerCase().includes(q));
      const inBase =
        b.title.toLowerCase().includes(q) ||
        b.shortDescription.toLowerCase().includes(q) ||
        b.subjectTitle.toLowerCase().includes(q);

      if (inBase || matchedChapter || matchedOutcome || matchedKeyword) {
        hits.push({
          kind: 'book',
          id: b.id,
          title: b.title,
          subtitle: `${b.subjectTitle} · ${b.chapterCount} chapters · ~${b.estimatedHours}h`,
          href: `/catalog/books/${b.id}`,
          matchedIn: matchedChapter
            ? `chapter: ${matchedChapter.title}`
            : matchedKeyword
              ? `keyword: ${matchedKeyword}`
              : matchedOutcome
                ? 'learning outcome'
                : 'book overview',
        });
      }
    }

    for (const b of upcomingBooks) {
      const matchedKeyword = b.keywords.find((k) => k.toLowerCase().includes(q));
      const inBase =
        b.title.toLowerCase().includes(q) ||
        b.shortDescription.toLowerCase().includes(q) ||
        b.subjectTitle.toLowerCase().includes(q);
      if (inBase || matchedKeyword) {
        hits.push({
          kind: 'book',
          id: b.id,
          title: b.title,
          subtitle: `Upcoming · ${b.subjectTitle}`,
          href: `/catalog/books/${b.id}`,
          matchedIn: matchedKeyword ? `keyword: ${matchedKeyword}` : 'upcoming roadmap',
        });
      }
    }

    for (const s of publishedSubjects) {
      if (
        s.title.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q)
      ) {
        hits.push({
          kind: 'subject',
          id: s.id,
          title: s.title,
          subtitle: `Subject · ${s.bookIds.length} book(s) · ~${s.estimatedHours}h`,
          href: `/catalog/subjects/${s.id}`,
          matchedIn: 'subject',
        });
      }
    }

    return hits.slice(0, 20);
  };

  return {
    getManifestMetadata: () => ({
      schemaVersion: manifest.schemaVersion,
      catalogVersion: manifest.catalogVersion,
      generatedAt: manifest.generatedAt,
      downloadBaseUrl: manifest.downloadBaseUrl,
    }),
    getPublishedPacks,
    getPublishedPackById: (packId) => publishedPacksById.get(packId),
    getDiscoverablePacks,
    getDiscoverablePackById: (packId) => discoverablePacksById.get(packId),
    getPackMembershipByLifecycle: (packId) => {
      const pack = discoverablePacksById.get(packId) ?? publishedPacksById.get(packId);
      if (!pack) {
        return { available: [], inDevelopment: [], upcoming: [] };
      }
      const members = pack.bookIds
        .map((bid) => allBooksById.get(bid))
        .filter((b): b is CatalogBookEntry => Boolean(b));
      return {
        available: members.filter((b) => isVerifiedPublishedEntry(b)),
        inDevelopment: members.filter(
          (b) => b.publicationStatus === 'draft' || b.publicationStatus === 'reviewed'
        ),
        upcoming: members.filter((b) => isProposedUpcomingEntry(b)),
      };
    },
    getPublishedBooks,
    getPublishedBookById: (bookId) => publishedBooksById.get(bookId),
    getUpcomingBooks: () => upcomingBooks,
    getInDevelopmentBooks: () => inDevelopmentBooks,
    getCatalogBookById: (bookId) =>
      publishedBooksById.get(bookId) ??
      upcomingBooksById.get(bookId) ??
      inDevelopmentBooksById.get(bookId),
    getPublishedSubjects: () => publishedSubjects,
    getPublishedSubjectById: (subjectId) => publishedSubjectsById.get(subjectId),
    getBooksForPack: (packId) => {
      const pack = publishedPacksById.get(packId);
      if (!pack) return [];
      return pack.bookIds
        .map((bid) => publishedBooksById.get(bid))
        .filter((b): b is CatalogBookEntry => Boolean(b));
    },
    getPacksForBook: (bookId) => {
      const book = publishedBooksById.get(bookId);
      if (!book) return [];
      return book.includedInPackIds
        .filter((pid) => publishedPackIds.has(pid))
        .map((pid) => publishedPacksById.get(pid))
        .filter((p): p is CatalogPackEntry => Boolean(p));
    },
    getBooksForSubject: (subjectId) =>
      publishedBooks.filter((b) => b.subjectId === subjectId),
    getPacksForSubject: (subjectId) => {
      const subj = publishedSubjectsById.get(subjectId);
      if (!subj) return [];
      return subj.packIds
        .map((pid) => publishedPacksById.get(pid))
        .filter((p): p is CatalogPackEntry => Boolean(p));
    },
    searchCatalog,
  };
}
