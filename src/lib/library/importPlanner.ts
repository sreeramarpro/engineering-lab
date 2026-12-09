import { parseSemver } from '@/lib/packages/schemas';
import { LoadedBookPackage } from '@/lib/packages/validator';
import { StagedImportPackage } from '@/lib/packages/zipPackageLoader';
import { getBookPackIds } from '@/lib/library/idbStore';
import {
  BookConflictType,
  BookImportAction,
  ImportPreviewPlan,
  InstalledLibraryBook,
  InstalledPackRecord,
  PackConflictSummary,
  PlannedBookImport,
} from '@/types/library';
import type { LearnerState } from '@/types/curriculum';

export function compareSemver(a: string, b: string): number {
  const pa = parseSemver(a);
  const pb = parseSemver(b);
  if (!pa || !pb) return a.localeCompare(b);
  if (pa.major !== pb.major) return pa.major - pb.major;
  if (pa.minor !== pb.minor) return pa.minor - pb.minor;
  return pa.patch - pb.patch;
}

function analyzeBookImport(
  incoming: LoadedBookPackage,
  targetPackId: string | null,
  installedMap: Map<string, InstalledLibraryBook>,
  learnerState: LearnerState
): PlannedBookImport {
  const existing = installedMap.get(incoming.manifest.id);
  const incomingVer = incoming.manifest.contentVersion;
  const incomingChapters = new Set(incoming.chapters.map((c) => c.id));

  // Detect any existing learner progress referencing chapter IDs that would disappear in incoming version
  const bookProgressChapterIds = existing
    ? existing.packageData.chapters
        .map((c) => c.id)
        .filter((cid) => Boolean(learnerState.lessonProgress[cid]))
    : [];
  const missingProgressedChapterIds = bookProgressChapterIds.filter(
    (cid) => !incomingChapters.has(cid)
  );

  if (!existing) {
    return {
      bookId: incoming.manifest.id,
      slug: incoming.manifest.slug,
      title: incoming.manifest.title,
      subject: incoming.manifest.subject,
      chapterCount: incoming.chapters.length,
      estimatedHours: incoming.manifest.estimatedHours,
      lifecycleStatus: incoming.qualityReport.lifecycleStatus,
      incomingVersion: incomingVer,
      incomingSchemaVersion: incoming.manifest.schemaVersion,
      installedVersion: null,
      existingOwnerPackIds: [],
      conflictType: 'fresh',
      missingProgressedChapterIds: [],
      defaultAction: 'install',
      allowedActions: ['install', 'skip'],
      canOverwrite: false,
    };
  }

  const ownerPacks = getBookPackIds(existing.record);
  const installedVer = existing.record.contentVersion;
  const parsedIn = parseSemver(incomingVer);
  const parsedCur = parseSemver(installedVer);
  const cmp = compareSemver(incomingVer, installedVer);

  // Check incompatibility: different slug identity, major version incompatibility (>1 major jump or incompatible chapter removal)
  let incompatibleReason: string | undefined;
  if (existing.record.slug !== incoming.manifest.slug) {
    incompatibleReason = `Book ID "${incoming.manifest.id}" conflicts with existing slug "${existing.record.slug}" (incoming "${incoming.manifest.slug}").`;
  } else if (missingProgressedChapterIds.length > 0) {
    incompatibleReason = `Incoming version removes ${missingProgressedChapterIds.length} chapter(s) with saved learner progress (${missingProgressedChapterIds.join(', ')}).`;
  } else if (parsedIn && parsedCur && parsedIn.major > parsedCur.major + 1) {
    incompatibleReason = `Incompatible major content version jump (${installedVer} -> ${incomingVer}).`;
  }

  if (incompatibleReason) {
    return {
      bookId: incoming.manifest.id,
      slug: incoming.manifest.slug,
      title: incoming.manifest.title,
      subject: incoming.manifest.subject,
      chapterCount: incoming.chapters.length,
      estimatedHours: incoming.manifest.estimatedHours,
      lifecycleStatus: incoming.qualityReport.lifecycleStatus,
      incomingVersion: incomingVer,
      incomingSchemaVersion: incoming.manifest.schemaVersion,
      installedVersion: installedVer,
      existingOwnerPackIds: ownerPacks,
      conflictType: 'incompatible-content',
      incompatibleReason,
      missingProgressedChapterIds,
      defaultAction: 'skip',
      allowedActions: ['skip', 'update'],
      canOverwrite: true,
    };
  }

  let conflictType: BookConflictType;
  let defaultAction: BookImportAction;
  let allowedActions: BookImportAction[];

  if (cmp === 0) {
    const ownedByOtherPack =
      Boolean(targetPackId) && ownerPacks.length > 0 && !ownerPacks.includes(targetPackId!);
    conflictType = ownedByOtherPack ? 'shared-book' : 'same-version';
    defaultAction = targetPackId ? 'attach-pack' : 'skip';
    allowedActions = targetPackId ? ['attach-pack', 'update', 'skip'] : ['skip', 'update'];
  } else if (cmp > 0) {
    conflictType = 'newer-version';
    defaultAction = 'update';
    allowedActions = ['update', 'skip'];
  } else {
    conflictType = 'older-version';
    defaultAction = 'skip';
    allowedActions = ['skip', 'downgrade'];
  }

  return {
    bookId: incoming.manifest.id,
    slug: incoming.manifest.slug,
    title: incoming.manifest.title,
    subject: incoming.manifest.subject,
    chapterCount: incoming.chapters.length,
    estimatedHours: incoming.manifest.estimatedHours,
    lifecycleStatus: incoming.qualityReport.lifecycleStatus,
    incomingVersion: incomingVer,
    incomingSchemaVersion: incoming.manifest.schemaVersion,
    installedVersion: installedVer,
    existingOwnerPackIds: ownerPacks,
    conflictType,
    missingProgressedChapterIds,
    defaultAction,
    allowedActions,
    canOverwrite: true,
  };
}

export function buildImportPreviewPlan(params: {
  staged: StagedImportPackage;
  installedBooks: InstalledLibraryBook[];
  installedPacks: InstalledPackRecord[];
  learnerState: LearnerState;
}): ImportPreviewPlan {
  const { staged, installedBooks, installedPacks, learnerState } = params;
  const installedMap = new Map(installedBooks.map((b) => [b.record.bookId, b]));

  if (staged.kind === 'book') {
    const planned = analyzeBookImport(staged.book, null, installedMap, learnerState);
    const overallStatus: PackConflictSummary =
      planned.conflictType === 'fresh' ? 'fresh-book' : 'book-conflict';

    return {
      kind: 'book',
      fileName: staged.fileName,
      compressedBytes: staged.compressedBytes,
      estimatedExtractedBytes: staged.uncompressedBytes,
      entryCount: staged.entryCount,
      overallStatus,
      books: [planned],
      hasWarnings:
        planned.conflictType === 'older-version' ||
        planned.conflictType === 'incompatible-content',
      hasBlockingIncompatibility: planned.conflictType === 'incompatible-content',
    };
  }

  const { pack, books } = staged.bundle;
  const existingPack = installedPacks.find((p) => p.packId === pack.id);
  const plannedBooks = books.map((b) => analyzeBookImport(b, pack.id, installedMap, learnerState));

  const allFresh = plannedBooks.every((b) => b.conflictType === 'fresh');
  const allSameOrShared = plannedBooks.every(
    (b) => b.conflictType === 'same-version' || b.conflictType === 'shared-book'
  );
  const anyNewer = plannedBooks.some((b) => b.conflictType === 'newer-version');
  const anyExisting = plannedBooks.some((b) => b.conflictType !== 'fresh');

  let overallStatus: PackConflictSummary;
  if (allFresh && !existingPack) {
    overallStatus = 'fresh-pack';
  } else if (existingPack && allSameOrShared && existingPack.packageVersion === pack.packageVersion) {
    overallStatus = 'already-installed-pack';
  } else if (anyNewer || (existingPack && compareSemver(pack.packageVersion, existingPack.packageVersion) > 0)) {
    overallStatus = 'update-pack';
  } else if (anyExisting) {
    overallStatus = 'partial-overlap-pack';
  } else {
    overallStatus = 'fresh-pack';
  }

  return {
    kind: 'pack',
    fileName: staged.fileName,
    compressedBytes: staged.compressedBytes,
    estimatedExtractedBytes: staged.uncompressedBytes,
    entryCount: staged.entryCount,
    packSummary: {
      packId: pack.id,
      title: pack.title,
      description: pack.description,
      packageVersion: pack.packageVersion,
      schemaVersion: pack.schemaVersion,
      lifecycleStatus: pack.lifecycleStatus,
      alreadyInstalledVersion: existingPack?.packageVersion ?? null,
    },
    overallStatus,
    books: plannedBooks,
    hasWarnings: plannedBooks.some(
      (b) => b.conflictType === 'older-version' || b.conflictType === 'incompatible-content'
    ),
    hasBlockingIncompatibility: plannedBooks.some(
      (b) => b.conflictType === 'incompatible-content'
    ),
  };
}
