import {
  BookGlossaryFileSchema,
  BookManifestSchema,
  BookProjectsFileSchema,
  BookReferencesFileSchema,
  BookWeeklyProblemsFileSchema,
  ChapterSchema,
  CurriculumMapSchema,
  PackManifestSchema,
  QualityReportSchema,
  migratePackageSchema,
} from '@/lib/packages/schemas';
import type {
  BookGlossaryFile,
  BookManifest,
  BookProjectsFile,
  BookReferencesFile,
  BookWeeklyProblemsFile,
  Chapter,
  CurriculumMap,
  PackManifest,
  QualityReport,
} from '@/types/package';

export interface LoadedBookPackage {
  manifest: BookManifest;
  curriculumMap: CurriculumMap;
  chapters: Chapter[];
  glossary: BookGlossaryFile;
  references: BookReferencesFile;
  qualityReport: QualityReport;
  projects?: BookProjectsFile;
  weeklyProblems?: BookWeeklyProblemsFile;
  /** Optional relative asset paths verified to exist on disk (`assets/...`) when loaded from FS */
  existingAssetPaths?: Set<string>;
}

export interface LoadedPackBundle {
  pack: PackManifest;
  books: LoadedBookPackage[];
}

export interface ValidationIssue {
  level: 'error' | 'warning';
  code:
    | 'SCHEMA_INVALID'
    | 'UNSUPPORTED_SCHEMA'
    | 'DUPLICATE_ID'
    | 'MISSING_BOOK'
    | 'INVALID_CHAPTER_REF'
    | 'BROKEN_PREREQUISITE'
    | 'BROKEN_OBJECTIVE_LINK'
    | 'ORDER_INVALID'
    | 'MISSING_ASSET'
    | 'PACK_BOOK_MISMATCH'
    | 'QUALITY_POLICY_WARNING'
    | 'INVALID_LIFECYCLE'
    | 'INCOMPLETE_EXERCISE'
    | 'INCOMPLETE_ASSESSMENT'
    | 'COVERAGE_MISMATCH'
    | 'MISSING_METADATA'
    | 'REPRODUCIBILITY_ERROR';
  scope: string;
  bookId?: string;
  chapterId?: string;
  field?: string;
  message: string;
}

export interface ValidationResult {
  ok: boolean;
  issues: ValidationIssue[];
}

function zodIssuesToValidation(scope: string, error: { issues: { path: PropertyKey[]; message: string }[] }): ValidationIssue[] {
  return error.issues.map((iss) => {
    const path = iss.path.map(String).join('.');
    const isUnsupported = iss.message.toLowerCase().includes('unsupported package schemaversion');
    return {
      level: 'error',
      code: isUnsupported ? 'UNSUPPORTED_SCHEMA' : 'SCHEMA_INVALID',
      scope: path ? `${scope}:${path}` : scope,
      message: iss.message,
    };
  });
}

export function validateBookPackage(
  rawBook: {
    manifest: unknown;
    curriculumMap: unknown;
    chapters: unknown[];
    glossary: unknown;
    references: unknown;
    qualityReport: unknown;
    projects?: unknown;
    weeklyProblems?: unknown;
    existingAssetPaths?: Set<string>;
  },
  knownExternalChapterIds?: Set<string>,
  knownExternalBookIds?: Set<string>
): { ok: true; book: LoadedBookPackage; warnings: ValidationIssue[] } | { ok: false; issues: ValidationIssue[] } {
  const issues: ValidationIssue[] = [];

  const mMig = migratePackageSchema(rawBook.manifest).data;
  const manifestRes = BookManifestSchema.safeParse(mMig);
  if (!manifestRes.success) {
    issues.push(...zodIssuesToValidation('book.json', manifestRes.error));
  }

  const cmRes = CurriculumMapSchema.safeParse(migratePackageSchema(rawBook.curriculumMap).data);
  if (!cmRes.success) {
    issues.push(...zodIssuesToValidation('curriculum-map.json', cmRes.error));
  }

  const glRes = BookGlossaryFileSchema.safeParse(migratePackageSchema(rawBook.glossary).data);
  if (!glRes.success) {
    issues.push(...zodIssuesToValidation('glossary.json', glRes.error));
  }

  const refRes = BookReferencesFileSchema.safeParse(migratePackageSchema(rawBook.references).data);
  if (!refRes.success) {
    issues.push(...zodIssuesToValidation('references.json', refRes.error));
  }

  const qrRes = QualityReportSchema.safeParse(migratePackageSchema(rawBook.qualityReport).data);
  if (!qrRes.success) {
    issues.push(...zodIssuesToValidation('quality-report.json', qrRes.error));
  }

  let projectsData: BookProjectsFile | undefined;
  if (rawBook.projects !== undefined) {
    const pRes = BookProjectsFileSchema.safeParse(migratePackageSchema(rawBook.projects).data);
    if (!pRes.success) {
      issues.push(...zodIssuesToValidation('projects.json', pRes.error));
    } else {
      projectsData = pRes.data;
    }
  }

  let weeklyData: BookWeeklyProblemsFile | undefined;
  if (rawBook.weeklyProblems !== undefined) {
    const wRes = BookWeeklyProblemsFileSchema.safeParse(migratePackageSchema(rawBook.weeklyProblems).data);
    if (!wRes.success) {
      issues.push(...zodIssuesToValidation('weekly-problems.json', wRes.error));
    } else {
      weeklyData = wRes.data;
    }
  }

  const chapters: Chapter[] = [];
  rawBook.chapters.forEach((rawCh, idx) => {
    const cRes = ChapterSchema.safeParse(migratePackageSchema(rawCh).data);
    if (!cRes.success) {
      issues.push(...zodIssuesToValidation(`chapters[${idx}]`, cRes.error));
    } else {
      chapters.push(cRes.data);
    }
  });

  if (issues.some((i) => i.level === 'error')) {
    return { ok: false, issues };
  }

  const manifest = manifestRes.data as BookManifest;
  const curriculumMap = cmRes.data as CurriculumMap;
  const glossary = glRes.data as BookGlossaryFile;
  const references = refRes.data as BookReferencesFile;
  const qualityReport = qrRes.data as QualityReport;

  // Book ID consistency across auxiliary files
  if (curriculumMap.bookId !== manifest.id) {
    issues.push({
      level: 'error',
      code: 'PACK_BOOK_MISMATCH',
      scope: `book:${manifest.id}:curriculum-map`,
      message: `curriculum-map bookId "${curriculumMap.bookId}" does not match book.id "${manifest.id}"`,
    });
  }
  if (glossary.bookId !== manifest.id) {
    issues.push({
      level: 'error',
      code: 'PACK_BOOK_MISMATCH',
      scope: `book:${manifest.id}:glossary`,
      message: `glossary bookId "${glossary.bookId}" does not match book.id "${manifest.id}"`,
    });
  }
  if (qualityReport.bookId !== manifest.id) {
    issues.push({
      level: 'error',
      code: 'PACK_BOOK_MISMATCH',
      scope: `book:${manifest.id}:quality-report`,
      message: `quality-report bookId "${qualityReport.bookId}" does not match book.id "${manifest.id}"`,
    });
  }

  // Quality lifecycle safeguard: never allow unreviewed/auto-migrated verified or published claims without human review attribution
  if (
    (qualityReport.lifecycleStatus === 'verified' ||
      qualityReport.lifecycleStatus === 'published' ||
      manifest.lifecycleStatus === 'verified' ||
      manifest.lifecycleStatus === 'published') &&
    (qualityReport.pedagogicalVerification !== 'verified' || !qualityReport.reviewedBy?.trim())
  ) {
    issues.push({
      level: 'error',
      code: 'QUALITY_POLICY_WARNING',
      scope: `book:${manifest.id}:quality-report`,
      bookId: manifest.id,
      field: 'pedagogicalVerification',
      message:
        'Book lifecycleStatus cannot be "verified" or "published" without pedagogicalVerification === "verified" and reviewedBy attribution',
    });
  }

  // Duplicate chapter IDs & order checks
  const seenChapterIds = new Set<string>();
  const seenOrders = new Set<number>();
  const seenExerciseIds = new Set<string>();
  const seenObjectiveIds = new Set<string>();
  const chaptersById = new Map<string, Chapter>();

  for (const ch of chapters) {
    if (ch.bookId !== manifest.id) {
      issues.push({
        level: 'error',
        code: 'PACK_BOOK_MISMATCH',
        scope: `chapter:${ch.id}`,
        message: `Chapter "${ch.id}" declares bookId "${ch.bookId}", expected "${manifest.id}"`,
      });
    }
    if (seenChapterIds.has(ch.id)) {
      issues.push({
        level: 'error',
        code: 'DUPLICATE_ID',
        scope: `book:${manifest.id}`,
        message: `Duplicate chapter ID "${ch.id}" inside book "${manifest.id}"`,
      });
    }
    seenChapterIds.add(ch.id);
    chaptersById.set(ch.id, ch);

    if (seenOrders.has(ch.order)) {
      issues.push({
        level: 'error',
        code: 'ORDER_INVALID',
        scope: `chapter:${ch.id}`,
        message: `Duplicate chapter order number ${ch.order} inside book "${manifest.id}"`,
      });
    }
    seenOrders.add(ch.order);

    const chapterExerciseIds = new Set<string>();
    const allItems = [
      ...ch.practice,
      ...ch.assessment.questions,
      ch.assessment.masteryChallenge,
    ];
    for (const ex of allItems) {
      if (seenExerciseIds.has(ex.id)) {
        issues.push({
          level: 'error',
          code: 'DUPLICATE_ID',
          scope: `chapter:${ch.id}:exercise:${ex.id}`,
          message: `Duplicate exercise/assessment ID "${ex.id}"`,
        });
      }
      seenExerciseIds.add(ex.id);
      chapterExerciseIds.add(ex.id);
    }

    for (const obj of ch.learningObjectives) {
      if (seenObjectiveIds.has(obj.id)) {
        issues.push({
          level: 'error',
          code: 'DUPLICATE_ID',
          scope: `chapter:${ch.id}:objective:${obj.id}`,
          message: `Duplicate learning objective ID "${obj.id}"`,
        });
      }
      seenObjectiveIds.add(obj.id);
      for (const exId of obj.assessedBy) {
        if (!chapterExerciseIds.has(exId)) {
          issues.push({
            level: 'error',
            code: 'BROKEN_OBJECTIVE_LINK',
            scope: `chapter:${ch.id}:objective:${obj.id}`,
            message: `Learning objective "${obj.id}" references missing exercise/assessment "${exId}"`,
          });
        }
      }
    }

    // Asset existence check when disk asset inventory is provided
    if (rawBook.existingAssetPaths) {
      for (const asset of ch.assets) {
        if (!rawBook.existingAssetPaths.has(asset.relativePath)) {
          issues.push({
            level: 'error',
            code: 'MISSING_ASSET',
            scope: `chapter:${ch.id}:asset:${asset.id}`,
            message: `Missing asset file "${asset.relativePath}" referenced by chapter "${ch.id}"`,
          });
        }
      }
    }
  }

  // Contiguous chapter order check (1..N)
  const sortedOrders = Array.from(seenOrders).sort((a, b) => a - b);
  for (let idx = 0; idx < sortedOrders.length; idx++) {
    if (sortedOrders[idx] !== idx + 1) {
      issues.push({
        level: 'error',
        code: 'ORDER_INVALID',
        scope: `book:${manifest.id}`,
        message: `Chapter order sequence must be contiguous 1..${chapters.length}; found gap at index ${idx + 1} (${sortedOrders[idx]})`,
      });
      break;
    }
  }

  // Validate module chapterIds references and order alignment
  const referencedInModules = new Set<string>();
  const moduleIds = new Set<string>();
  for (const mod of manifest.modules) {
    if (moduleIds.has(mod.id)) {
      issues.push({
        level: 'error',
        code: 'DUPLICATE_ID',
        scope: `book:${manifest.id}:module:${mod.id}`,
        message: `Duplicate module ID "${mod.id}"`,
      });
    }
    moduleIds.add(mod.id);
    for (const cid of mod.chapterIds) {
      if (referencedInModules.has(cid)) {
        issues.push({
          level: 'error',
          code: 'DUPLICATE_ID',
          scope: `book:${manifest.id}:module:${mod.id}`,
          message: `Chapter "${cid}" appears in multiple modules`,
        });
      }
      referencedInModules.add(cid);
      if (!chaptersById.has(cid)) {
        issues.push({
          level: 'error',
          code: 'INVALID_CHAPTER_REF',
          scope: `book:${manifest.id}:module:${mod.id}`,
          message: `Module "${mod.id}" references missing chapter "${cid}"`,
        });
      }
    }
  }
  for (const cid of seenChapterIds) {
    if (!referencedInModules.has(cid)) {
      issues.push({
        level: 'error',
        code: 'INVALID_CHAPTER_REF',
        scope: `book:${manifest.id}`,
        message: `Chapter "${cid}" is not assigned to any module in book.json`,
      });
    }
  }

  // Validate book-level prerequisites (if external book catalog passed)
  if (knownExternalBookIds) {
    for (const preBook of [...manifest.prerequisites, ...curriculumMap.bookPrerequisites]) {
      if (!knownExternalBookIds.has(preBook)) {
        issues.push({
          level: 'error',
          code: 'BROKEN_PREREQUISITE',
          scope: `book:${manifest.id}`,
          message: `Book prerequisite "${preBook}" does not exist in pack/library`,
        });
      }
    }
  }

  // Validate chapter prerequisites and curriculum map chapterOutcomes
  for (const ch of chapters) {
    for (const pre of ch.prerequisites) {
      const inBook = chaptersById.has(pre);
      const inExt = knownExternalChapterIds ? knownExternalChapterIds.has(pre) : false;
      const declaredStandaloneExternal =
        !knownExternalChapterIds && (curriculumMap.externalPrerequisites?.includes(pre) ?? false);

      if (!inBook && !inExt && !declaredStandaloneExternal) {
        issues.push({
          level: 'error',
          code: 'BROKEN_PREREQUISITE',
          scope: `chapter:${ch.id}`,
          message: `Chapter "${ch.id}" lists nonexistent prerequisite chapter "${pre}"`,
        });
      }
      if (inBook) {
        const preCh = chaptersById.get(pre)!;
        if (preCh.id === ch.id || preCh.week > ch.week || (preCh.week === ch.week && preCh.order >= ch.order)) {
          issues.push({
            level: 'error',
            code: 'ORDER_INVALID',
            scope: `chapter:${ch.id}`,
            message: `Prerequisite chapter "${pre}" (week ${preCh.week}, order ${preCh.order}) must precede "${ch.id}" (week ${ch.week}, order ${ch.order})`,
          });
        }
      }
    }
  }

  for (const out of curriculumMap.chapterOutcomes) {
    if (!chaptersById.has(out.chapterId)) {
      issues.push({
        level: 'error',
        code: 'INVALID_CHAPTER_REF',
        scope: `book:${manifest.id}:curriculum-map`,
        message: `curriculumMap.chapterOutcomes references unknown chapter "${out.chapterId}"`,
      });
    }
  }

  const errors = issues.filter((i) => i.level === 'error');
  if (errors.length > 0) {
    return { ok: false, issues: errors };
  }

  return {
    ok: true,
    warnings: issues.filter((i) => i.level === 'warning'),
    book: {
      manifest,
      curriculumMap,
      chapters: [...chapters].sort((a, b) => a.order - b.order),
      glossary,
      references,
      qualityReport,
      projects: projectsData,
      weeklyProblems: weeklyData,
      existingAssetPaths: rawBook.existingAssetPaths,
    },
  };
}

export function validatePackBundle(
  rawPack: unknown,
  rawBooks: {
    manifest: unknown;
    curriculumMap: unknown;
    chapters: unknown[];
    glossary: unknown;
    references: unknown;
    qualityReport: unknown;
    projects?: unknown;
    weeklyProblems?: unknown;
    existingAssetPaths?: Set<string>;
  }[]
): { ok: true; bundle: LoadedPackBundle; warnings: ValidationIssue[] } | { ok: false; issues: ValidationIssue[] } {
  const issues: ValidationIssue[] = [];
  const warnings: ValidationIssue[] = [];

  const packRes = PackManifestSchema.safeParse(migratePackageSchema(rawPack).data);
  if (!packRes.success) {
    return { ok: false, issues: zodIssuesToValidation('pack.json', packRes.error) };
  }
  const pack = packRes.data as PackManifest;

  // Check duplicate bookId/slug/order inside pack.books
  const seenPackBookIds = new Set<string>();
  const seenPackOrders = new Set<number>();
  for (const ref of pack.books) {
    if (seenPackBookIds.has(ref.bookId)) {
      issues.push({
        level: 'error',
        code: 'DUPLICATE_ID',
        scope: `pack:${pack.id}`,
        message: `Duplicate bookId "${ref.bookId}" in pack.books`,
      });
    }
    seenPackBookIds.add(ref.bookId);
    if (seenPackOrders.has(ref.order)) {
      issues.push({
        level: 'error',
        code: 'ORDER_INVALID',
        scope: `pack:${pack.id}`,
        message: `Duplicate book order ${ref.order} in pack.books`,
      });
    }
    seenPackOrders.add(ref.order);
  }

  // First pass: collect known chapter IDs & book IDs across the bundle for cross-book validation
  const allKnownChapterIds = new Set<string>();
  const allKnownBookIds = new Set<string>();
  for (const rb of rawBooks) {
    const bm = (rb.manifest as { id?: string } | null)?.id;
    if (typeof bm === 'string' && bm) allKnownBookIds.add(bm);
    for (const rc of rb.chapters) {
      const cid = (rc as { id?: string } | null)?.id;
      if (typeof cid === 'string' && cid) allKnownChapterIds.add(cid);
    }
  }

  // Validate each book and enforce unique book IDs + global chapter IDs across pack
  const books: LoadedBookPackage[] = [];
  const loadedBookIds = new Set<string>();
  const globalChapterIds = new Set<string>();

  for (const rb of rawBooks) {
    const res = validateBookPackage(rb, allKnownChapterIds, allKnownBookIds);
    if (!res.ok) {
      issues.push(...res.issues);
      continue;
    }
    warnings.push(...res.warnings);

    if (loadedBookIds.has(res.book.manifest.id)) {
      issues.push({
        level: 'error',
        code: 'DUPLICATE_ID',
        scope: `pack:${pack.id}`,
        message: `Duplicate loaded book ID "${res.book.manifest.id}"`,
      });
      continue;
    }
    loadedBookIds.add(res.book.manifest.id);

    for (const ch of res.book.chapters) {
      if (globalChapterIds.has(ch.id)) {
        issues.push({
          level: 'error',
          code: 'DUPLICATE_ID',
          scope: `pack:${pack.id}:chapter:${ch.id}`,
          message: `Duplicate chapter ID "${ch.id}" across books in pack "${pack.id}"`,
        });
      }
      globalChapterIds.add(ch.id);
    }

    books.push(res.book);
  }

  // Check Pack-to-Book reference integrity
  const booksById = new Map(books.map((b) => [b.manifest.id, b]));
  for (const ref of pack.books) {
    const loaded = booksById.get(ref.bookId);
    if (!loaded) {
      if (ref.lifecycleHint === 'proposed') {
        warnings.push({
          level: 'warning',
          code: 'MISSING_BOOK',
          scope: `pack:${pack.id}:books:${ref.bookId}`,
          message: `Pack references upcoming proposed book "${ref.bookId}" (not yet materialized).`,
        });
        continue;
      }
      issues.push({
        level: 'error',
        code: 'MISSING_BOOK',
        scope: `pack:${pack.id}:books:${ref.bookId}`,
        message: `Pack references bookId "${ref.bookId}" at "${ref.path}", but no matching book package was loaded`,
      });
    } else if (loaded.manifest.slug !== ref.slug) {
      issues.push({
        level: 'error',
        code: 'PACK_BOOK_MISMATCH',
        scope: `pack:${pack.id}:books:${ref.bookId}`,
        message: `Pack book ref slug "${ref.slug}" does not match book manifest slug "${loaded.manifest.slug}"`,
      });
    }
  }

  // Check learningPath lessonIds all resolve cleanly inside the pack
  for (const wk of pack.learningPath) {
    for (const lid of wk.lessonIds) {
      if (!globalChapterIds.has(lid)) {
        issues.push({
          level: 'error',
          code: 'INVALID_CHAPTER_REF',
          scope: `pack:${pack.id}:learningPath:week-${wk.week}`,
          message: `Week ${wk.week} learningPath references missing chapter "${lid}"`,
        });
      }
    }
  }

  const errors = issues.filter((i) => i.level === 'error');
  if (errors.length > 0) {
    return { ok: false, issues: errors };
  }

  // Sort books strictly in pack.books declared order
  const orderMap = new Map(pack.books.map((r) => [r.bookId, r.order]));
  books.sort((a, b) => (orderMap.get(a.manifest.id) ?? 999) - (orderMap.get(b.manifest.id) ?? 999));

  return {
    ok: true,
    warnings,
    bundle: { pack, books },
  };
}
