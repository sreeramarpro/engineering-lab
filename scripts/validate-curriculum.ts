import fs from 'node:fs';
import path from 'node:path';
import type { Zippable } from 'fflate';
import {
  auditBookAuthoringQuality,
  BookAuditResult,
  buildWorkspaceAuditReport,
  formatAuditReportMarkdown,
  verifyBookDirectoryReproducibility,
} from '../src/lib/packages/authoringAudit';
import { loadBookFromDirectory, loadPackFromDirectory } from '../src/lib/packages/fsLoader';
import type { LoadedBookPackage, LoadedPackBundle } from '../src/lib/packages/validator';

const ROOT = path.resolve(__dirname, '..');
const BOOKS_DIR = path.join(ROOT, 'content/books');
const PACKS_DIR = path.join(ROOT, 'content/packs');
const SAMPLES_DIR = path.join(ROOT, 'content/samples');
const DEFAULT_REPORT_DIR = path.join(ROOT, 'dist/reports');

function collectZipMap(dir: string, prefix = '', out: Zippable = {}): Zippable {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name);
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      collectZipMap(abs, rel, out);
    } else if (entry.isFile()) {
      out[rel] = new Uint8Array(fs.readFileSync(abs));
    }
  }
  return out;
}

function listImmediateDirs(parent: string): string[] {
  if (!fs.existsSync(parent)) return [];
  return fs
    .readdirSync(parent, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => path.join(parent, d.name));
}

function main() {
  const args = new Set(process.argv.slice(2));
  const jsonOutput = args.has('--json');
  const strictPublish = args.has('--strict-publish');
  const includeSamples = !args.has('--no-samples');

  const bookDirs = listImmediateDirs(BOOKS_DIR);
  const packDirs = listImmediateDirs(PACKS_DIR);
  const sampleDirs = includeSamples ? listImmediateDirs(SAMPLES_DIR) : [];

  const loadedBooks: { dir: string; pkg: LoadedBookPackage; isSample: boolean }[] = [];
  const failedLoads: { dir: string; issues: { scope: string; code: string; message: string }[] }[] = [];

  for (const dir of [...bookDirs, ...sampleDirs]) {
    const res = loadBookFromDirectory(dir);
    if (!res.ok) {
      failedLoads.push({ dir, issues: res.issues });
      continue;
    }
    loadedBooks.push({
      dir,
      pkg: res.book,
      isSample: dir.startsWith(SAMPLES_DIR),
    });
  }

  const bundles: LoadedPackBundle[] = [];
  for (const dir of packDirs) {
    const res = loadPackFromDirectory(dir);
    if (!res.ok) {
      failedLoads.push({ dir, issues: res.issues });
      continue;
    }
    bundles.push(res.bundle);
  }

  if (failedLoads.length > 0) {
    console.error('Curriculum structural load failed:');
    for (const f of failedLoads) {
      for (const iss of f.issues) {
        console.error(`  [${iss.code}] (${path.relative(ROOT, f.dir)} :: ${iss.scope}): ${iss.message}`);
      }
    }
    process.exit(1);
  }

  const knownBookIds = new Set(loadedBooks.map((b) => b.pkg.manifest.id));
  const knownChapterIds = new Set(loadedBooks.flatMap((b) => b.pkg.chapters.map((c) => c.id)));

  const bookAudits: BookAuditResult[] = loadedBooks.map(({ dir, pkg }) => {
    const zipMap = collectZipMap(dir);
    const repro = verifyBookDirectoryReproducibility(
      pkg.manifest.slug,
      pkg.manifest.contentVersion,
      zipMap
    );

    return auditBookAuthoringQuality(pkg, {
      knownBookIds,
      knownChapterIds,
      reproducibleZipPassed: repro.ok,
      reproducibilityError: repro.ok ? undefined : repro.message,
    });
  });

  const report = buildWorkspaceAuditReport({
    books: bookAudits,
    bundles,
    catalogPublicationNote:
      'Existing Phase 1 packages (python, linux, git, networking, cs, programming-foundations) and illustrative samples remain in "draft" with pedagogicalVerification="pending_human_review" until signed off by a human reviewer. Strict publishing blocks unverified/draft books from automatic promotion.',
  });

  fs.mkdirSync(DEFAULT_REPORT_DIR, { recursive: true });
  const jsonPath = path.join(DEFAULT_REPORT_DIR, 'curriculum-quality-report.json');
  const mdPath = path.join(DEFAULT_REPORT_DIR, 'curriculum-quality-audit.md');
  fs.writeFileSync(jsonPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  fs.writeFileSync(mdPath, formatAuditReportMarkdown(report), 'utf8');

  if (jsonOutput) {
    console.log(JSON.stringify(report, null, 2));
  } else {
    console.log(formatAuditReportMarkdown(report));
    console.log(`Machine-readable report: ${path.relative(ROOT, jsonPath)}`);
    console.log(`Human-readable audit:    ${path.relative(ROOT, mdPath)}`);
  }

  if (report.summary.totalErrors > 0) {
    console.error(`\nCurriculum validation failed with ${report.summary.totalErrors} error(s).`);
    process.exit(1);
  }

  if (strictPublish && report.summary.publishEligibleBooks < report.summary.booksAudited) {
    console.error(
      `\nStrict publishing gate blocked: ${report.summary.booksAudited - report.summary.publishEligibleBooks} book(s) have not passed human pedagogical verification.`
    );
    process.exit(1);
  }
}

main();
