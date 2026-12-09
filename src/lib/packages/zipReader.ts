import { Inflate } from 'fflate';
import { DEFAULT_ZIP_SECURITY_LIMITS, ZipSecurityLimits } from '@/lib/packages/limits';
import { validateSafeAssetEntry, validateSafeSvgBytes } from '@/lib/packages/assetSecurity';

export { validateSafeSvgBytes };

export type ZipReadErrorCode =
  | 'ARCHIVE_EMPTY'
  | 'ARCHIVE_MALFORMED'
  | 'ARCHIVE_TOO_LARGE'
  | 'ARCHIVE_UNSAFE_PATH'
  | 'ARCHIVE_DUPLICATE_PATH'
  | 'ARCHIVE_FORBIDDEN_EXTENSION'
  | 'ARCHIVE_UNSUPPORTED_COMPRESSION'
  | 'ARCHIVE_BOMB_DETECTED'
  | 'ARCHIVE_UNSAFE_SVG'
  | 'ARCHIVE_UNSAFE_ASSET';

export interface ZipReadError {
  code: ZipReadErrorCode;
  message: string;
  entryPath?: string;
}

export interface ExtractedZipArchive {
  files: Map<string, Uint8Array>;
  compressedBytes: number;
  uncompressedBytes: number;
  entryCount: number;
  strippedRootPrefix: string | null;
}

interface CentralDirEntry {
  rawName: string;
  normalizedName: string;
  isDirectory: boolean;
  flags: number;
  compressionMethod: number;
  crc32: number;
  compressedSize: number;
  uncompressedSize: number;
  dataStart: number;
  dataEnd: number;
}

const EOCD_SIG = 0x06054b50;
const CDH_SIG = 0x02014b50;
const LFH_SIG = 0x04034b50;
const ZIP64_SENTINEL_32 = 0xffffffff;
const FLAG_ENCRYPTED = 0x0001;
const FLAG_DATA_DESCRIPTOR = 0x0008;
const CHUNK_SIZE = 16 * 1024;

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function computeCrc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.byteLength; i++) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function getExtension(posixPath: string): string {
  const base = posixPath.split('/').pop() ?? '';
  const dot = base.lastIndexOf('.');
  if (dot <= 0) return '';
  return base.slice(dot).toLowerCase();
}

export function validateAndNormalizeZipEntryPath(
  rawName: string,
  limits: ZipSecurityLimits
): { ok: true; normalized: string; isDirectory: boolean } | { ok: false; error: ZipReadError } {
  if (!rawName || rawName.includes('\0')) {
    return {
      ok: false,
      error: {
        code: 'ARCHIVE_UNSAFE_PATH',
        message: 'Archive entry contains empty path or null-byte injection.',
        entryPath: rawName,
      },
    };
  }

  if (rawName.includes('\\')) {
    return {
      ok: false,
      error: {
        code: 'ARCHIVE_UNSAFE_PATH',
        message: `Archive entry "${rawName}" uses forbidden backslash separators.`,
        entryPath: rawName,
      },
    };
  }

  if (rawName.startsWith('/') || rawName.startsWith('~') || /^[a-zA-Z]:/.test(rawName)) {
    return {
      ok: false,
      error: {
        code: 'ARCHIVE_UNSAFE_PATH',
        message: `Archive entry "${rawName}" uses an absolute or drive-letter filesystem path.`,
        entryPath: rawName,
      },
    };
  }

  const isDirectory = rawName.endsWith('/');
  const trimmed = isDirectory ? rawName.slice(0, -1) : rawName;
  if (!trimmed) {
    return {
      ok: false,
      error: {
        code: 'ARCHIVE_UNSAFE_PATH',
        message: `Archive entry "${rawName}" resolves to an empty path.`,
        entryPath: rawName,
      },
    };
  }

  const segments = trimmed.split('/');
  for (const seg of segments) {
    if (!seg || seg === '.' || seg === '..') {
      return {
        ok: false,
        error: {
          code: 'ARCHIVE_UNSAFE_PATH',
          message: `Archive entry "${rawName}" contains unsafe path traversal or empty segments.`,
          entryPath: rawName,
        },
      };
    }
  }

  if (segments.length > limits.maxPathDepth) {
    return {
      ok: false,
      error: {
        code: 'ARCHIVE_TOO_LARGE',
        message: `Archive entry "${rawName}" exceeds maximum directory nesting depth (${limits.maxPathDepth}).`,
        entryPath: rawName,
      },
    };
  }

  const normalized = segments.join('/');
  if (!isDirectory) {
    const ext = getExtension(normalized);
    if (ext && limits.forbiddenExtensions.has(ext)) {
      return {
        ok: false,
        error: {
          code: 'ARCHIVE_FORBIDDEN_EXTENSION',
          message: `Archive entry "${normalized}" has blocked extension "${ext}". Only declarative curriculum files and static assets are permitted.`,
          entryPath: normalized,
        },
      };
    }
  }

  return { ok: true, normalized, isDirectory };
}

/**
 * Parses EOCD, Central Directory, AND each referenced Local File Header prior to inflating any
 * bytes so encryption, ZIP64 overflows, Local/CD filename or metadata mismatches, invalid
 * bit-3 data descriptors, missing compressed sizes, and compression bombs fail pre-allocation.
 */
function inspectZipCentralDirectory(
  bytes: Uint8Array,
  limits: ZipSecurityLimits
): { ok: true; entries: CentralDirEntry[] } | { ok: false; error: ZipReadError } {
  if (bytes.byteLength < 22) {
    return {
      ok: false,
      error: {
        code: 'ARCHIVE_MALFORMED',
        message: 'File is too small to be a valid ZIP archive.',
      },
    };
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const decoder = new TextDecoder('utf-8', { fatal: false });

  const minOffset = Math.max(0, bytes.byteLength - 65557);
  let eocdOffset = -1;
  for (let i = bytes.byteLength - 22; i >= minOffset; i--) {
    if (view.getUint32(i, true) === EOCD_SIG) {
      eocdOffset = i;
      break;
    }
  }

  if (eocdOffset < 0) {
    return {
      ok: false,
      error: {
        code: 'ARCHIVE_MALFORMED',
        message: 'Invalid ZIP archive: End of Central Directory record not found.',
      },
    };
  }

  const diskNum = view.getUint16(eocdOffset + 4, true);
  const cdDiskNum = view.getUint16(eocdOffset + 6, true);
  const diskEntries = view.getUint16(eocdOffset + 8, true);
  const totalEntries = view.getUint16(eocdOffset + 10, true);
  const cdSize = view.getUint32(eocdOffset + 12, true);
  const cdOffset = view.getUint32(eocdOffset + 16, true);

  if (diskNum !== 0 || cdDiskNum !== 0 || diskEntries !== totalEntries) {
    return {
      ok: false,
      error: {
        code: 'ARCHIVE_MALFORMED',
        message: 'Multi-disk or split ZIP archives are not supported.',
      },
    };
  }

  if (totalEntries === 0) {
    return {
      ok: false,
      error: {
        code: 'ARCHIVE_EMPTY',
        message: 'The ZIP archive contains no files.',
      },
    };
  }

  if (totalEntries > limits.maxEntryCount) {
    return {
      ok: false,
      error: {
        code: 'ARCHIVE_TOO_LARGE',
        message: `Archive contains ${totalEntries} entries, exceeding the safety limit of ${limits.maxEntryCount}.`,
      },
    };
  }

  if (
    cdSize === ZIP64_SENTINEL_32 ||
    cdOffset === ZIP64_SENTINEL_32 ||
    cdOffset + cdSize > eocdOffset
  ) {
    return {
      ok: false,
      error: {
        code: 'ARCHIVE_MALFORMED',
        message: 'Corrupt or unsupported ZIP Central Directory bounds.',
      },
    };
  }

  const entries: CentralDirEntry[] = [];
  const seenPaths = new Set<string>();
  let cursor = cdOffset;
  let declaredTotalUncompressed = 0;

  for (let idx = 0; idx < totalEntries; idx++) {
    if (cursor + 46 > cdOffset + cdSize || view.getUint32(cursor, true) !== CDH_SIG) {
      return {
        ok: false,
        error: {
          code: 'ARCHIVE_MALFORMED',
          message: `Malformed ZIP Central Directory header at entry #${idx + 1}.`,
        },
      };
    }

    const flags = view.getUint16(cursor + 8, true);
    const compressionMethod = view.getUint16(cursor + 10, true);
    const crc32 = view.getUint32(cursor + 16, true);
    const compressedSize = view.getUint32(cursor + 20, true);
    const uncompressedSize = view.getUint32(cursor + 24, true);
    const nameLen = view.getUint16(cursor + 28, true);
    const extraLen = view.getUint16(cursor + 30, true);
    const commentLen = view.getUint16(cursor + 32, true);
    const localHeaderOffset = view.getUint32(cursor + 42, true);

    if (cursor + 46 + nameLen > cdOffset + cdSize) {
      return {
        ok: false,
        error: {
          code: 'ARCHIVE_MALFORMED',
          message: 'Truncated ZIP filename record in Central Directory.',
        },
      };
    }

    const rawName = decoder.decode(bytes.subarray(cursor + 46, cursor + 46 + nameLen));
    cursor += 46 + nameLen + extraLen + commentLen;

    const pathRes = validateAndNormalizeZipEntryPath(rawName, limits);
    if (!pathRes.ok) {
      return pathRes;
    }

    // Verify paired Local File Header exists inside archive before Central Directory
    if (
      localHeaderOffset === ZIP64_SENTINEL_32 ||
      localHeaderOffset + 30 > cdOffset ||
      view.getUint32(localHeaderOffset, true) !== LFH_SIG
    ) {
      return {
        ok: false,
        error: {
          code: 'ARCHIVE_MALFORMED',
          message: `Malformed Local File Header for "${pathRes.normalized}".`,
          entryPath: pathRes.normalized,
        },
      };
    }

    const lfFlags = view.getUint16(localHeaderOffset + 6, true);
    const lfMethod = view.getUint16(localHeaderOffset + 8, true);
    const lfCrc32 = view.getUint32(localHeaderOffset + 14, true);
    const lfCompressedSize = view.getUint32(localHeaderOffset + 18, true);
    const lfUncompressedSize = view.getUint32(localHeaderOffset + 22, true);
    const lfNameLen = view.getUint16(localHeaderOffset + 26, true);
    const lfExtraLen = view.getUint16(localHeaderOffset + 28, true);

    if (localHeaderOffset + 30 + lfNameLen + lfExtraLen > cdOffset) {
      return {
        ok: false,
        error: {
          code: 'ARCHIVE_MALFORMED',
          message: `Truncated Local File Header for "${pathRes.normalized}".`,
          entryPath: pathRes.normalized,
        },
      };
    }

    const lfRawName = decoder.decode(
      bytes.subarray(localHeaderOffset + 30, localHeaderOffset + 30 + lfNameLen)
    );
    if (lfRawName !== rawName) {
      return {
        ok: false,
        error: {
          code: 'ARCHIVE_MALFORMED',
          message: `Local File Header filename ("${lfRawName}") disagrees with Central Directory entry ("${rawName}").`,
          entryPath: pathRes.normalized,
        },
      };
    }

    if ((flags & FLAG_ENCRYPTED) !== 0 || (lfFlags & FLAG_ENCRYPTED) !== 0) {
      return {
        ok: false,
        error: {
          code: 'ARCHIVE_UNSUPPORTED_COMPRESSION',
          message: `Encrypted ZIP entry "${pathRes.normalized}" is not supported.`,
          entryPath: pathRes.normalized,
        },
      };
    }

    if (
      !limits.allowedCompressionMethods.has(compressionMethod) ||
      !limits.allowedCompressionMethods.has(lfMethod)
    ) {
      return {
        ok: false,
        error: {
          code: 'ARCHIVE_UNSUPPORTED_COMPRESSION',
          message: `Unsupported ZIP compression method (${!limits.allowedCompressionMethods.has(compressionMethod) ? compressionMethod : lfMethod}) on "${pathRes.normalized}". Only Store (0) and Deflate (8) are supported.`,
          entryPath: pathRes.normalized,
        },
      };
    }

    if (lfMethod !== compressionMethod) {
      return {
        ok: false,
        error: {
          code: 'ARCHIVE_MALFORMED',
          message: `Compression method mismatch between Local Header and Central Directory on "${pathRes.normalized}".`,
          entryPath: pathRes.normalized,
        },
      };
    }

    if (
      compressedSize === ZIP64_SENTINEL_32 ||
      uncompressedSize === ZIP64_SENTINEL_32 ||
      lfCompressedSize === ZIP64_SENTINEL_32 ||
      lfUncompressedSize === ZIP64_SENTINEL_32
    ) {
      return {
        ok: false,
        error: {
          code: 'ARCHIVE_TOO_LARGE',
          message: `ZIP64 entry sizes on "${pathRes.normalized}" exceed supported archive limits.`,
          entryPath: pathRes.normalized,
        },
      };
    }

    const dataStart = localHeaderOffset + 30 + lfNameLen + lfExtraLen;
    const dataEnd = dataStart + compressedSize;
    if (dataEnd > cdOffset) {
      return {
        ok: false,
        error: {
          code: 'ARCHIVE_MALFORMED',
          message: `Compressed byte span for "${pathRes.normalized}" exceeds archive bounds.`,
          entryPath: pathRes.normalized,
        },
      };
    }

    if (!pathRes.isDirectory) {
      if (seenPaths.has(pathRes.normalized)) {
        return {
          ok: false,
          error: {
            code: 'ARCHIVE_DUPLICATE_PATH',
            message: `Duplicate archive entry path "${pathRes.normalized}" detected.`,
            entryPath: pathRes.normalized,
          },
        };
      }
      seenPaths.add(pathRes.normalized);

      if (!limits.allowedCompressionMethods.has(compressionMethod)) {
        return {
          ok: false,
          error: {
            code: 'ARCHIVE_UNSUPPORTED_COMPRESSION',
            message: `Unsupported ZIP compression method (${compressionMethod}) on "${pathRes.normalized}". Only Store (0) and Deflate (8) are supported.`,
            entryPath: pathRes.normalized,
          },
        };
      }

      const cdHasBit3 = (flags & FLAG_DATA_DESCRIPTOR) !== 0;
      const lfHasBit3 = (lfFlags & FLAG_DATA_DESCRIPTOR) !== 0;
      if (cdHasBit3 !== lfHasBit3) {
        return {
          ok: false,
          error: {
            code: 'ARCHIVE_MALFORMED',
            message: `Inconsistent bit-3 data descriptor flags on "${pathRes.normalized}".`,
            entryPath: pathRes.normalized,
          },
        };
      }

      if (!cdHasBit3) {
        if (
          lfCompressedSize !== compressedSize ||
          lfUncompressedSize !== uncompressedSize ||
          lfCrc32 !== crc32
        ) {
          return {
            ok: false,
            error: {
              code: 'ARCHIVE_MALFORMED',
              message: `Header size or CRC mismatch between Local Header and Central Directory on "${pathRes.normalized}".`,
              entryPath: pathRes.normalized,
            },
          };
        }
      } else {
        // Streaming bit-3 ZIPs carry 0 in Local Header but must provide valid Central Directory sizes
        const validBit3Local =
          (lfCompressedSize === 0 && lfUncompressedSize === 0) ||
          (lfCompressedSize === compressedSize && lfUncompressedSize === uncompressedSize);
        if (!validBit3Local || (compressedSize === 0 && uncompressedSize > 0)) {
          return {
            ok: false,
            error: {
              code: 'ARCHIVE_MALFORMED',
              message: `Malformed bit-3 data descriptor metadata on "${pathRes.normalized}".`,
              entryPath: pathRes.normalized,
            },
          };
        }
      }

      if (compressionMethod === 8 && compressedSize === 0) {
        return {
          ok: false,
          error: {
            code: 'ARCHIVE_MALFORMED',
            message: `Deflate entry "${pathRes.normalized}" declares zero compressed bytes.`,
            entryPath: pathRes.normalized,
          },
        };
      }

      if (compressionMethod === 0 && compressedSize !== uncompressedSize) {
        return {
          ok: false,
          error: {
            code: 'ARCHIVE_MALFORMED',
            message: `Stored entry "${pathRes.normalized}" has mismatched compressed and uncompressed sizes.`,
            entryPath: pathRes.normalized,
          },
        };
      }

      if (uncompressedSize > limits.maxSingleFileBytes) {
        return {
          ok: false,
          error: {
            code: 'ARCHIVE_TOO_LARGE',
            message: `Entry "${pathRes.normalized}" uncompressed size (${uncompressedSize} bytes) exceeds max file limit (${limits.maxSingleFileBytes} bytes).`,
            entryPath: pathRes.normalized,
          },
        };
      }

      if (
        uncompressedSize > limits.ratioCheckMinBytes &&
        (compressedSize === 0 || uncompressedSize / compressedSize > limits.maxCompressionRatio)
      ) {
        return {
          ok: false,
          error: {
            code: 'ARCHIVE_BOMB_DETECTED',
            message: `Potential compression bomb detected on "${pathRes.normalized}" (ratio ${compressedSize === 0 ? '∞' : Math.round(uncompressedSize / compressedSize)}:1).`,
            entryPath: pathRes.normalized,
          },
        };
      }

      declaredTotalUncompressed += uncompressedSize;
      if (declaredTotalUncompressed > limits.maxUncompressedBytes) {
        return {
          ok: false,
          error: {
            code: 'ARCHIVE_TOO_LARGE',
            message: `Archive total uncompressed size exceeds maximum safe limit of ${Math.round(limits.maxUncompressedBytes / (1024 * 1024))} MB.`,
          },
        };
      }
    }

    entries.push({
      rawName,
      normalizedName: pathRes.normalized,
      isDirectory: pathRes.isDirectory,
      flags,
      compressionMethod,
      crc32,
      compressedSize,
      uncompressedSize,
      dataStart,
      dataEnd,
    });
  }

  return { ok: true, entries };
}

/**
 * Inflates a single DEFLATE entry in bounded chunks so decompression bombs with spoofed headers
 * abort immediately mid-stream before exhausting browser memory.
 */
function inflateEntryBounded(
  compressedSlice: Uint8Array,
  entry: CentralDirEntry,
  remainingArchiveBudget: number,
  limits: ZipSecurityLimits
): { ok: true; data: Uint8Array } | { ok: false; error: ZipReadError } {
  if (entry.compressionMethod === 0) {
    if (compressedSlice.byteLength > limits.maxSingleFileBytes) {
      return {
        ok: false,
        error: {
          code: 'ARCHIVE_TOO_LARGE',
          message: `Entry "${entry.normalizedName}" exceeds single-file byte limit.`,
          entryPath: entry.normalizedName,
        },
      };
    }
    if (compressedSlice.byteLength > remainingArchiveBudget) {
      return {
        ok: false,
        error: {
          code: 'ARCHIVE_TOO_LARGE',
          message: 'Actual decompressed payload exceeds maximum archive limit.',
        },
      };
    }
    return { ok: true, data: new Uint8Array(compressedSlice) };
  }

  const chunks: Uint8Array[] = [];
  let entryTotal = 0;
  let sawFinal = false;
  let abortError: ZipReadError | null = null;

  const inflater = new Inflate((chunk, final) => {
    if (abortError) return;
    entryTotal += chunk.byteLength;

    if (entryTotal > limits.maxSingleFileBytes) {
      abortError = {
        code: 'ARCHIVE_TOO_LARGE',
        message: `Inflated file "${entry.normalizedName}" exceeds limit (${limits.maxSingleFileBytes} bytes).`,
        entryPath: entry.normalizedName,
      };
      return;
    }

    if (entryTotal > remainingArchiveBudget) {
      abortError = {
        code: 'ARCHIVE_TOO_LARGE',
        message: 'Actual decompressed payload exceeds maximum archive limit.',
      };
      return;
    }

    if (
      entryTotal > limits.ratioCheckMinBytes &&
      (entry.compressedSize === 0 || entryTotal / entry.compressedSize > limits.maxCompressionRatio)
    ) {
      abortError = {
        code: 'ARCHIVE_BOMB_DETECTED',
        message: `Decompression bomb detected on "${entry.normalizedName}" (actual ratio ${entry.compressedSize === 0 ? '∞' : Math.round(entryTotal / entry.compressedSize)}:1).`,
        entryPath: entry.normalizedName,
      };
      return;
    }

    if (chunk.byteLength > 0) {
      chunks.push(chunk);
    }
    if (final) {
      sawFinal = true;
    }
  });

  try {
    for (let offset = 0; offset < compressedSlice.byteLength; offset += CHUNK_SIZE) {
      const end = Math.min(compressedSlice.byteLength, offset + CHUNK_SIZE);
      const isLast = end === compressedSlice.byteLength;
      inflater.push(compressedSlice.subarray(offset, end), isLast);
      if (abortError) {
        return { ok: false, error: abortError };
      }
    }
  } catch (err) {
    if (abortError) return { ok: false, error: abortError };
    return {
      ok: false,
      error: {
        code: 'ARCHIVE_MALFORMED',
        message: `Failed to decompress "${entry.normalizedName}": ${err instanceof Error ? err.message : String(err)}`,
        entryPath: entry.normalizedName,
      },
    };
  }

  if (abortError) {
    return { ok: false, error: abortError };
  }

  if (!sawFinal) {
    return {
      ok: false,
      error: {
        code: 'ARCHIVE_MALFORMED',
        message: `Truncated or malformed deflate stream for "${entry.normalizedName}".`,
        entryPath: entry.normalizedName,
      },
    };
  }

  const out = new Uint8Array(entryTotal);
  let pos = 0;
  for (const c of chunks) {
    out.set(c, pos);
    pos += c.byteLength;
  }

  return { ok: true, data: out };
}

export function readAndValidateZipArchive(
  zipBytes: Uint8Array,
  limits: ZipSecurityLimits = DEFAULT_ZIP_SECURITY_LIMITS
): { ok: true; archive: ExtractedZipArchive } | { ok: false; error: ZipReadError } {
  if (zipBytes.byteLength === 0) {
    return {
      ok: false,
      error: {
        code: 'ARCHIVE_EMPTY',
        message: 'Uploaded ZIP file is empty (0 bytes).',
      },
    };
  }

  if (zipBytes.byteLength > limits.maxCompressedBytes) {
    return {
      ok: false,
      error: {
        code: 'ARCHIVE_TOO_LARGE',
        message: `Compressed ZIP size (${(zipBytes.byteLength / (1024 * 1024)).toFixed(1)} MB) exceeds maximum limit of ${(limits.maxCompressedBytes / (1024 * 1024)).toFixed(0)} MB.`,
      },
    };
  }

  const cdCheck = inspectZipCentralDirectory(zipBytes, limits);
  if (!cdCheck.ok) {
    return cdCheck;
  }

  const fileEntries = cdCheck.entries.filter((e) => !e.isDirectory);
  if (fileEntries.length === 0) {
    return {
      ok: false,
      error: {
        code: 'ARCHIVE_EMPTY',
        message: 'Archive contains only directories and no readable files.',
      },
    };
  }

  let actualTotalBytes = 0;
  const rawNormalizedFiles = new Map<string, Uint8Array>();

  for (const entry of fileEntries) {
    const slice = zipBytes.subarray(entry.dataStart, entry.dataEnd);
    const inflated = inflateEntryBounded(
      slice,
      entry,
      limits.maxUncompressedBytes - actualTotalBytes,
      limits
    );
    if (!inflated.ok) {
      return inflated;
    }

    const data = inflated.data;
    if (data.byteLength !== entry.uncompressedSize) {
      return {
        ok: false,
        error: {
          code: 'ARCHIVE_MALFORMED',
          message: `Inflated byte count (${data.byteLength}) does not match declared size (${entry.uncompressedSize}) for "${entry.normalizedName}".`,
          entryPath: entry.normalizedName,
        },
      };
    }

    if (computeCrc32(data) !== entry.crc32) {
      return {
        ok: false,
        error: {
          code: 'ARCHIVE_MALFORMED',
          message: `CRC-32 checksum mismatch on "${entry.normalizedName}".`,
          entryPath: entry.normalizedName,
        },
      };
    }

    // Validate actual file content regardless of misleading filename extensions
    const contentErr = validateSafeAssetEntry(entry.normalizedName, data);
    if (contentErr) {
      return {
        ok: false,
        error: {
          code: contentErr.code,
          message: contentErr.message,
          entryPath: contentErr.entryPath,
        },
      };
    }

    actualTotalBytes += data.byteLength;
    rawNormalizedFiles.set(entry.normalizedName, data);
  }

  if (rawNormalizedFiles.size === 0) {
    return {
      ok: false,
      error: {
        code: 'ARCHIVE_EMPTY',
        message: 'Archive contains no files after extraction.',
      },
    };
  }

  // Strip a single common wrapper folder if archive doesn't already have root pack.json / book.json
  let strippedRootPrefix: string | null = null;
  const finalFiles = new Map<string, Uint8Array>();
  const hasRootManifest = rawNormalizedFiles.has('pack.json') || rawNormalizedFiles.has('book.json');

  if (!hasRootManifest) {
    const firstSegments = new Set<string>();
    let allMultiSegment = true;
    for (const key of rawNormalizedFiles.keys()) {
      const parts = key.split('/');
      if (parts.length < 2) {
        allMultiSegment = false;
        break;
      }
      firstSegments.add(parts[0]);
    }
    if (allMultiSegment && firstSegments.size === 1) {
      const onlyPrefix = Array.from(firstSegments)[0];
      const hasNestedManifest =
        rawNormalizedFiles.has(`${onlyPrefix}/pack.json`) ||
        rawNormalizedFiles.has(`${onlyPrefix}/book.json`);
      if (hasNestedManifest) {
        strippedRootPrefix = onlyPrefix;
        for (const [key, data] of rawNormalizedFiles.entries()) {
          finalFiles.set(key.slice(onlyPrefix.length + 1), data);
        }
      }
    }
  }

  if (finalFiles.size === 0) {
    for (const [k, v] of rawNormalizedFiles.entries()) {
      finalFiles.set(k, v);
    }
  }

  return {
    ok: true,
    archive: {
      files: finalFiles,
      compressedBytes: zipBytes.byteLength,
      uncompressedBytes: actualTotalBytes,
      entryCount: finalFiles.size,
      strippedRootPrefix,
    },
  };
}
