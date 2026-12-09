import type { LoadedBookPackage } from '@/lib/packages/validator';
import type {
  ContentLifecycleStatus,
  CurriculumMap,
  LearningObjective,
  PackManifest,
  QualityReport,
  BookManifest,
} from '@/types/package';

export const LIBRARY_DB_NAME = 'engineering-lab-library-v1' as const;
export const LIBRARY_SCHEMA_VERSION = 1 as const;

export type LibraryBookInstallStatus = 'installing' | 'installed';

export type LibrarySourceKind = 'bundled-pack' | 'bundled-book';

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
  installStatus: LibraryBookInstallStatus;
}

export interface StoredBookPackageRecord {
  bookId: string;
  contentVersion: string;
  packageSchemaVersion: string;
  packageData: LoadedBookPackage;
  storedAt: string;
}

export interface InstalledPackRecord {
  packId: string;
  title: string;
  packageVersion: string;
  packageSchemaVersion: string;
  installedAt: string;
  bookIds: string[];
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
  | 'INTERRUPTED_INSTALL';

export interface LibraryErrorInfo {
  code: LibraryErrorCode;
  message: string;
  at: string;
}

export type LibraryActionResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: LibraryErrorInfo };
