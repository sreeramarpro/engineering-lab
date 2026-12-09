import fs from 'node:fs';
import path from 'node:path';
import { zipSync, Zippable } from 'fflate';
import { loadBookFromDirectory, loadPackFromDirectory } from '../src/lib/packages/fsLoader';
import { extractAndValidateCurriculumZip } from '../src/lib/packages/zipPackageLoader';
import type { PackManifest } from '../src/types/package';

const ROOT = path.resolve(__dirname, '..');
const PACK_DIR = path.join(ROOT, 'content/packs/programming-foundations');
const BOOKS_DIR = path.join(ROOT, 'content/books');
const OUT_DIR = path.join(ROOT, 'dist/packages');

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

function writeAndVerifyZip(fileName: string, zipEntries: Zippable): number {
  const bytes = zipSync(zipEntries, { level: 6 });
  const dest = path.join(OUT_DIR, fileName);
  fs.writeFileSync(dest, bytes);

  // Immediately verify archive passes the exact browser security + Zod package validator
  const verifyRes = extractAndValidateCurriculumZip(fileName, bytes);
  if (!verifyRes.ok) {
    throw new Error(`Verification failed for generated archive ${fileName}: ${verifyRes.message}`);
  }
  return bytes.byteLength;
}

function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const packRes = loadPackFromDirectory(PACK_DIR);
  if (!packRes.ok) {
    console.error('Canonical pack failed validation:', packRes.issues);
    process.exit(1);
  }

  const encoder = new TextEncoder();
  const canonicalPack = packRes.bundle.pack;

  // 1. Build 5 Standalone Book ZIPs from canonical content/books/<dir>
  const standaloneFiles: { dirName: string; bookId: string; outFile: string }[] = [];
  for (const ref of canonicalPack.books) {
    const bookDirAbs = path.resolve(PACK_DIR, ref.path);
    const dirName = path.basename(bookDirAbs);
    const bookRes = loadBookFromDirectory(bookDirAbs);
    if (!bookRes.ok) {
      console.error(`Canonical book "${dirName}" failed validation:`, bookRes.issues);
      process.exit(1);
    }

    const entries: Zippable = {};
    collectDirectoryZipEntries(bookDirAbs, '', entries);
    const fileName = `${bookRes.book.manifest.slug}-${bookRes.book.manifest.contentVersion}.zip`;
    const size = writeAndVerifyZip(fileName, entries);
    standaloneFiles.push({ dirName, bookId: bookRes.book.manifest.id, outFile: fileName });
    console.log(`Built standalone book archive: dist/packages/${fileName} (${(size / 1024).toFixed(1)} KB)`);
  }

  // 2. Build Self-Contained Programming Foundations Pack ZIP (pack.json + books/<dirName>/...)
  const packEntries: Zippable = {};
  const portablePackManifest: PackManifest = {
    ...canonicalPack,
    books: canonicalPack.books.map((ref) => {
      const dirName = path.basename(path.resolve(PACK_DIR, ref.path));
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
  for (const item of standaloneFiles) {
    collectDirectoryZipEntries(path.join(BOOKS_DIR, item.dirName), `books/${item.dirName}`, packEntries);
  }

  const packFileName = `${canonicalPack.slug}-${canonicalPack.packageVersion}.zip`;
  const packSize = writeAndVerifyZip(packFileName, packEntries);
  console.log(`Built pack archive: dist/packages/${packFileName} (${(packSize / 1024).toFixed(1)} KB)`);
}

main();
