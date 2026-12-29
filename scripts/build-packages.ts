import fs from 'node:fs';
import path from 'node:path';
import { zipSync, Zippable } from 'fflate';
import { buildBundledAssetsFile } from './build-bundled-assets';
import { validateDependencyGraph } from '../src/lib/packages/dependencyGraph';
import {
  loadBookFromDirectory,
  loadCompetenciesFromFile,
  loadPackFromDirectory,
  loadProjectFromFile,
} from '../src/lib/packages/fsLoader';
import { extractAndValidateCurriculumZip } from '../src/lib/packages/zipPackageLoader';
import type {
  BookManifest,
  CompetencyDefinition,
  PackManifest,
  ProjectManifest,
} from '../src/types/package';

const ROOT = path.resolve(__dirname, '..');
const PACKS_DIR = path.join(ROOT, 'content/packs');
const BOOKS_DIR = path.join(ROOT, 'content/books');
const PROJECTS_DIR = path.join(ROOT, 'content/projects');
const COMPETENCIES_FILE = path.join(ROOT, 'content/competencies/competencies.json');
const OUT_DIR = path.join(ROOT, 'dist/packages');
const GENERATED_PROJECTS_FILE = path.join(ROOT, 'content/generated/projects.ts');

export interface GeneratedArchiveArtifact {
  kind: 'pack' | 'book';
  id: string;
  fileName: string;
  distPath: string;
  sizeBytes: number;
}

function collectDirectoryZipEntries(dir: string, prefixInZip: string, out: Zippable) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name);
    const rel = prefixInZip ? `${prefixInZip}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      collectDirectoryZipEntries(abs, rel, out);
    } else if (entry.isFile()) {
      out[rel] = new Uint8Array(fs.readFileSync(abs));
    }
  }
}

function writeAndVerifyZip(fileName: string, zipEntries: Zippable): { dest: string; sizeBytes: number } {
  const bytes = zipSync(zipEntries, { level: 6 });
  const dest = path.join(OUT_DIR, fileName);
  fs.writeFileSync(dest, bytes);

  const verifyRes = extractAndValidateCurriculumZip(fileName, bytes);
  if (!verifyRes.ok) {
    throw new Error(`Verification failed for generated archive ${fileName}: ${verifyRes.message}`);
  }
  return { dest, sizeBytes: bytes.byteLength };
}

export function loadCanonicalProjectsAndCompetencies(): {
  projects: ProjectManifest[];
  competencies: CompetencyDefinition[];
} {
  let competencies: CompetencyDefinition[] = [];
  if (fs.existsSync(COMPETENCIES_FILE)) {
    const compRes = loadCompetenciesFromFile(COMPETENCIES_FILE);
    if (!compRes.ok) {
      throw new Error(`Competencies registry failed validation: ${JSON.stringify(compRes.issues)}`);
    }
    competencies = compRes.registry.competencies;
  }

  const projects: ProjectManifest[] = [];
  if (fs.existsSync(PROJECTS_DIR)) {
    for (const file of fs.readdirSync(PROJECTS_DIR).sort()) {
      if (!file.endsWith('.json')) continue;
      const projRes = loadProjectFromFile(path.join(PROJECTS_DIR, file));
      if (!projRes.ok) {
        throw new Error(`Project "${file}" failed validation: ${JSON.stringify(projRes.issues)}`);
      }
      projects.push(projRes.project);
    }
  }

  return { projects, competencies };
}

export function buildAllDistributionPackages(verbose = true): GeneratedArchiveArtifact[] {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const encoder = new TextEncoder();
  const artifacts: GeneratedArchiveArtifact[] = [];

  // 1. Discover and validate all canonical materialized books under content/books/
  const loadedBooksById = new Map<
    string,
    { dirAbs: string; dirName: string; manifest: BookManifest }
  >();
  if (fs.existsSync(BOOKS_DIR)) {
    for (const entry of fs.readdirSync(BOOKS_DIR, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const bookDirAbs = path.join(BOOKS_DIR, entry.name);
      if (!fs.existsSync(path.join(bookDirAbs, 'book.json'))) continue;
      const bookRes = loadBookFromDirectory(bookDirAbs);
      if (!bookRes.ok) {
        throw new Error(`Canonical book "${entry.name}" failed validation: ${JSON.stringify(bookRes.issues)}`);
      }
      const bm = bookRes.book.manifest;
      loadedBooksById.set(bm.id, { dirAbs: bookDirAbs, dirName: entry.name, manifest: bm });

      const entries: Zippable = {};
      collectDirectoryZipEntries(bookDirAbs, '', entries);
      const fileName = `${bm.slug}-${bm.contentVersion}.zip`;
      const { dest, sizeBytes } = writeAndVerifyZip(fileName, entries);
      artifacts.push({
        kind: 'book',
        id: bm.id,
        fileName,
        distPath: dest,
        sizeBytes,
      });
      if (verbose) {
        console.log(`Built standalone book archive: dist/packages/${fileName} (${(sizeBytes / 1024).toFixed(1)} KB)`);
      }
    }
  }

  // 2. Discover and validate all canonical packs under content/packs/
  const loadedPacks: PackManifest[] = [];
  if (fs.existsSync(PACKS_DIR)) {
    for (const entry of fs.readdirSync(PACKS_DIR, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const packDirAbs = path.join(PACKS_DIR, entry.name);
      if (!fs.existsSync(path.join(packDirAbs, 'pack.json'))) continue;

      const packRes = loadPackFromDirectory(packDirAbs);
      if (!packRes.ok) {
        throw new Error(`Canonical pack "${entry.name}" failed validation: ${JSON.stringify(packRes.issues)}`);
      }

      const canonicalPack = packRes.bundle.pack;
      loadedPacks.push(canonicalPack);

      const packEntries: Zippable = {};
      const materializedRefs = canonicalPack.books.filter(
        (ref) => ref.lifecycleHint !== 'proposed' && loadedBooksById.has(ref.bookId)
      );

      const portablePackManifest: PackManifest = {
        ...canonicalPack,
        books: canonicalPack.books.map((ref) => {
          const bookInfo = loadedBooksById.get(ref.bookId);
          const dirName = bookInfo
            ? bookInfo.dirName
            : path.basename(path.resolve(packDirAbs, ref.path));
          return {
            ...ref,
            path: `books/${dirName}`,
          };
        }),
        ...(canonicalPack.capstoneProjectPath
          ? {
              capstoneProjectPath:
                'books/python-fundamentals/projects/capstone-personal-data-collector.json',
            }
          : {}),
      };

      packEntries['pack.json'] = encoder.encode(`${JSON.stringify(portablePackManifest, null, 2)}\n`);
      for (const ref of materializedRefs) {
        const bookInfo = loadedBooksById.get(ref.bookId)!;
        collectDirectoryZipEntries(bookInfo.dirAbs, `books/${bookInfo.dirName}`, packEntries);
      }

      const packFileName = `${canonicalPack.slug}-${canonicalPack.packageVersion}.zip`;
      const { dest: packDest, sizeBytes: packSize } = writeAndVerifyZip(packFileName, packEntries);
      artifacts.push({
        kind: 'pack',
        id: canonicalPack.id,
        fileName: packFileName,
        distPath: packDest,
        sizeBytes: packSize,
      });
      if (verbose) {
        console.log(`Built pack archive: dist/packages/${packFileName} (${(packSize / 1024).toFixed(1)} KB)`);
      }
    }
  }

  // 3. Validate competencies, independent projects, and full dependency graph
  const { projects, competencies } = loadCanonicalProjectsAndCompetencies();
  const depRes = validateDependencyGraph({
    packs: loadedPacks,
    books: Array.from(loadedBooksById.values()).map((b) => b.manifest),
    competencies,
    projects,
  });
  if (!depRes.ok) {
    throw new Error(`Dependency graph validation failed: ${JSON.stringify(depRes.issues)}`);
  }

  // 4. Emit generated projects & competencies module for client components
  fs.mkdirSync(path.dirname(GENERATED_PROJECTS_FILE), { recursive: true });
  const projectsTs = `// Auto-generated by scripts/build-packages.ts — do not hand-edit.
import type { CompetencyDefinition, ProjectManifest } from '../../src/types/package';

export const BUILTIN_PROJECTS_RAW: ProjectManifest[] = ${JSON.stringify(projects, null, 2)};

export const BUILTIN_COMPETENCIES_RAW: CompetencyDefinition[] = ${JSON.stringify(competencies, null, 2)};
`;
  fs.writeFileSync(GENERATED_PROJECTS_FILE, projectsTs, 'utf8');

  buildBundledAssetsFile();
  return artifacts;
}

if (require.main === module) {
  buildAllDistributionPackages(true);
}
