import type { LoadedBookPackage } from '@/lib/packages/validator';
import type {
  BookManifest,
  ContentLifecycleStatus,
  CurriculumMap,
  LearningObjective,
  PackManifest,
  QualityReport,
} from '@/types/package';

export const LIBRARY_DB_NAME = 'engineering-lab-library-v1' as const;
export const LIBRARY_SCHEMA_VERSION = 2 as const;

export type LibraryBookInstallStatus = 'installing' | 'installed';

export type LibrarySourceKind = 'bundled-pack' | 'bundled-book' | 'zip-import';

export interface InstalledBookRecord {
  bookId: string;
  slug: string;
  title: string;
  contentVersion: string;
  packageSchemaVersion: string;
  librarySchemaVersion: number;
  lifecycleStatus: ContentLifecycleStatus;
  installedAt: string;
  updatedAt: string;
  sourceKind: LibrarySourceKind;
  packId?: string;
  /** All installed packs referencing this book (supports shared book reuse without duplication) */
  installedFromPackIds?: string[];
  installStatus: LibraryBookInstallStatus;
}

export interface StoredBookPackageRecord {
  bookId: string;
  contentVersion: string;
  packageSchemaVersion: string;
  packageData: LoadedBookPackage;
  storedAt: string;
}

export interface StoredBookAssetRecord {
  /** Composite key `${bookId}::${relativePath}` */
  assetKey: string;
  bookId: string;
  relativePath: string;
  mimeType: string;
  data: Uint8Array;
  storedAt: string;
}

export interface InstalledPackRecord {
  packId: string;
  title: string;
  description?: string;
  packageVersion: string;
  packageSchemaVersion: string;
  installedAt: string;
  updatedAt?: string;
  sourceKind?: LibrarySourceKind;
  bookIds: string[];
  /** Full pack manifest persisted when imported from an offline ZIP so imported packs work 100% offline */
  packManifest?: PackManifest;
}

export interface InstalledLibraryBook {
  record: InstalledBookRecord;
  packageData: LoadedBookPackage;
}

export interface CatalogBookEntry {
  bookId: string;
  slug: string;
  title: string;
  shortTitle: string;
  description: string;
  accentLabel: string;
  iconKey: string;
  subject: string;
  difficulty: 'foundational' | 'intermediate' | 'advanced';
  estimatedHours: number;
  chapterCount: number;
  learningOutcomes: LearningObjective[];
  contentVersion: string;
  packageSchemaVersion: string;
  lifecycleStatus: ContentLifecycleStatus;
  prerequisites: string[];
  packIds: string[];
  manifest: BookManifest;
  curriculumMap: CurriculumMap;
  qualityReport: QualityReport;
  installed: boolean;
  installedRecord?: InstalledBookRecord;
}

export interface CatalogPackEntry {
  pack: PackManifest;
  bookIds: string[];
  installedBookIds: string[];
  allInstalled: boolean;
}

export type LibraryErrorCode =
  | 'IDB_UNAVAILABLE'
  | 'IDB_QUOTA'
  | 'IDB_ABORTED'
  | 'IDB_ERROR'
  | 'NOT_FOUND_IN_CATALOG'
  | 'ALREADY_INSTALLED'
  | 'NOT_INSTALLED'
  | 'VALIDATION_FAILED'
  | 'INTERRUPTED_INSTALL'
  | 'INCOMPATIBLE_UPDATE';

export interface LibraryErrorInfo {
  code: LibraryErrorCode;
  message: string;
  at: string;
}

export type LibraryActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: LibraryErrorInfo };

export type BookConflictType =
  | 'fresh'
  | 'same-version'
  | 'newer-version'
  | 'older-version'
  | 'incompatible-content'
  | 'shared-book';

export type BookImportAction = 'install' | 'update' | 'downgrade' | 'skip' | 'attach-pack';

export type PackConflictSummary =
  | 'fresh-pack'
  | 'fresh-book'
  | 'already-installed-pack'
  | 'partial-overlap-pack'
  | 'update-pack'
  | 'book-conflict';

export interface PlannedBookImport {
  bookId: string;
  slug: string;
  title: string;
  subject: string;
  chapterCount: number;
  estimatedHours: number;
  lifecycleStatus: ContentLifecycleStatus;
  incomingVersion: string;
  incomingSchemaVersion: string;
  installedVersion: string | null;
  existingOwnerPackIds: string[];
  conflictType: BookConflictType;
  incompatibleReason?: string;
  missingProgressedChapterIds: string[];
  defaultAction: BookImportAction;
  allowedActions: BookImportAction[];
  canOverwrite: boolean;
}

export interface ImportPreviewPlan {
  kind: 'pack' | 'book';
  fileName: string;
  compressedBytes: number;
  estimatedExtractedBytes: number;
  entryCount: number;
  packSummary?: {
    packId: string;
    title: string;
    description: string;
    packageVersion: string;
    schemaVersion: string;
    lifecycleStatus: ContentLifecycleStatus;
    alreadyInstalledVersion: string | null;
  };
  overallStatus: PackConflictSummary;
  books: PlannedBookImport[];
  hasWarnings: boolean;
  hasBlockingIncompatibility: boolean;
}
