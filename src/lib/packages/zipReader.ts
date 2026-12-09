import { unzipSync } from 'fflate';
import { DEFAULT_ZIP_SECURITY_LIMITS, ZipSecurityLimits } from '@/lib/packages/limits';

export type ZipReadErrorCode =
  | 'ARCHIVE_EMPTY'
  | 'ARCHIVE_MALFORMED'
  | 'ARCHIVE_TOO_LARGE'
  | 'ARCHIVE_UNSAFE_PATH'
  | 'ARCHIVE_DUPLICATE_PATH'
  | 'ARCHIVE_FORBIDDEN_EXTENSION'
  | 'ARCHIVE_UNSUPPORTED_COMPRESSION'
  | 'ARCHIVE_BOMB_DETECTED'
  | 'ARCHIVE_UNSAFE_SVG';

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
  compressionMethod: number;
  compressedSize: number;
  uncompressedSize: number;
}

const EOCD_SIG = 0x06054b50;
const CDH_SIG = 0x02014b50;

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
 * Parses the PKZIP End of Central Directory & Central Directory headers prior to inflating
 * any compressed payload so compression bombs, unsupported methods, traversal paths,
 * and duplicate entry names are rejected before inflating bytes.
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

  // Search backward for EOCD signature (0x06054b50) within last 64KB + 22 bytes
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

  const totalEntries = view.getUint16(eocdOffset + 10, true);
  const cdSize = view.getUint32(eocdOffset + 12, true);
  const cdOffset = view.getUint32(eocdOffset + 16, true);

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

  if (cdOffset + cdSize > eocdOffset) {
    return {
      ok: false,
      error: {
        code: 'ARCHIVE_MALFORMED',
        message: 'Corrupt ZIP Central Directory bounds.',
      },
    };
  }

  const entries: CentralDirEntry[] = [];
  const seenPaths = new Set<string>();
  let cursor = cdOffset;
  let declaredTotalUncompressed = 0;

  for (let idx = 0; idx < totalEntries; idx++) {
    if (cursor + 46 > bytes.byteLength || view.getUint32(cursor, true) !== CDH_SIG) {
      return {
        ok: false,
        error: {
          code: 'ARCHIVE_MALFORMED',
          message: `Malformed ZIP Central Directory header at entry #${idx + 1}.`,
        },
      };
    }

    const compressionMethod = view.getUint16(cursor + 10, true);
    const compressedSize = view.getUint32(cursor + 20, true);
    const uncompressedSize = view.getUint32(cursor + 24, true);
    const nameLen = view.getUint16(cursor + 28, true);
    const extraLen = view.getUint16(cursor + 30, true);
    const commentLen = view.getUint16(cursor + 32, true);

    if (cursor + 46 + nameLen > bytes.byteLength) {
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
        compressedSize > 0 &&
        uncompressedSize / compressedSize > limits.maxCompressionRatio
      ) {
        return {
          ok: false,
          error: {
            code: 'ARCHIVE_BOMB_DETECTED',
            message: `Potential compression bomb detected on "${pathRes.normalized}" (ratio ${Math.round(uncompressedSize / compressedSize)}:1).`,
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
      compressionMethod,
      compressedSize,
      uncompressedSize,
    });
  }

  return { ok: true, entries };
}

/**
 * Verifies an imported SVG asset contains no active scripts, event handlers,
 * foreignObject HTML embeddings, or external network references.
 */
export function validateSafeSvgBytes(
  entryPath: string,
  bytes: Uint8Array
): ZipReadError | null {
  const text = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
  const lower = text.toLowerCase();

  if (lower.includes('<script') || lower.includes('<foreignobject') || lower.includes('<iframe') || lower.includes('<object')) {
    return {
      code: 'ARCHIVE_UNSAFE_SVG',
      message: `SVG asset "${entryPath}" contains forbidden active elements (<script>, <foreignObject>, etc.).`,
      entryPath,
    };
  }
  if (/\son[a-z]+\s*=/i.test(text) || /javascript:/i.test(text)) {
    return {
      code: 'ARCHIVE_UNSAFE_SVG',
      message: `SVG asset "${entryPath}" contains inline event handlers or javascript: URIs.`,
      entryPath,
    };
  }
  // Block external URL references (http:// or https://) in href/xlink:href/url() attributes inside SVGs
  if (/(?:href|src|url)\s*(?:=|\()\s*["']?\s*https?:\/\//i.test(text)) {
    return {
      code: 'ARCHIVE_UNSAFE_SVG',
      message: `SVG asset "${entryPath}" references external HTTP(S) resources, which are blocked for offline security.`,
      entryPath,
    };
  }

  return null;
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

  const cdMap = new Map(
    cdCheck.entries.filter((e) => !e.isDirectory).map((e) => [e.rawName, e])
  );
  if (cdMap.size === 0) {
    return {
      ok: false,
      error: {
        code: 'ARCHIVE_EMPTY',
        message: 'Archive contains only directories and no readable files.',
      },
    };
  }

  let runningUncompressed = 0;
  let filterViolation: ZipReadError | null = null;
  let inflatedMap: Record<string, Uint8Array>;

  try {
    inflatedMap = unzipSync(zipBytes, {
      filter: (file) => {
        if (filterViolation) return false;
        if (file.name.endsWith('/')) return false;

        // Ignore macOS metadata artifacts cleanly if present? Better: reject unsafe paths; normal __MACOSX without unsafe paths still must respect caps
        const cdEntry = cdMap.get(file.name);
        if (!cdEntry) {
          // Local header filename disagreed with Central Directory -> suspicious mismatch
          const pCheck = validateAndNormalizeZipEntryPath(file.name, limits);
          if (!pCheck.ok) {
            filterViolation = pCheck.error;
            return false;
          }
          if (!limits.allowedCompressionMethods.has(file.compression)) {
            filterViolation = {
              code: 'ARCHIVE_UNSUPPORTED_COMPRESSION',
              message: `Unsupported compression method (${file.compression}) in "${file.name}".`,
              entryPath: file.name,
            };
            return false;
          }
        }

        const estSize = Math.max(file.originalSize, cdEntry?.uncompressedSize ?? 0);
        if (estSize > limits.maxSingleFileBytes) {
          filterViolation = {
            code: 'ARCHIVE_TOO_LARGE',
            message: `File "${file.name}" exceeds max single file size limit.`,
            entryPath: file.name,
          };
          return false;
        }
        runningUncompressed += estSize;
        if (runningUncompressed > limits.maxUncompressedBytes) {
          filterViolation = {
            code: 'ARCHIVE_TOO_LARGE',
            message: 'Total uncompressed archive size exceeds safety limit.',
          };
          return false;
        }
        return true;
      },
    });
  } catch (err) {
    if (filterViolation) {
      return { ok: false, error: filterViolation };
    }
    return {
      ok: false,
      error: {
        code: 'ARCHIVE_MALFORMED',
        message: `Failed to read ZIP archive: ${err instanceof Error ? err.message : String(err)}`,
      },
    };
  }

  if (filterViolation) {
    return { ok: false, error: filterViolation };
  }

  // Post-inflation exact byte verification against spoofed local headers / zip bombs
  let actualTotalBytes = 0;
  const rawNormalizedFiles = new Map<string, Uint8Array>();

  for (const [rawName, data] of Object.entries(inflatedMap)) {
    const normCheck = validateAndNormalizeZipEntryPath(rawName, limits);
    if (!normCheck.ok) {
      return normCheck;
    }
    if (normCheck.isDirectory) continue;

    if (rawNormalizedFiles.has(normCheck.normalized)) {
      return {
        ok: false,
        error: {
          code: 'ARCHIVE_DUPLICATE_PATH',
          message: `Duplicate normalized path "${normCheck.normalized}" in archive.`,
          entryPath: normCheck.normalized,
        },
      };
    }

    if (data.byteLength > limits.maxSingleFileBytes) {
      return {
        ok: false,
        error: {
          code: 'ARCHIVE_TOO_LARGE',
          message: `Inflated file "${normCheck.normalized}" (${data.byteLength} bytes) exceeds limit (${limits.maxSingleFileBytes} bytes).`,
          entryPath: normCheck.normalized,
        },
      };
    }

    const cdEntry = cdMap.get(rawName);
    if (
      data.byteLength > limits.ratioCheckMinBytes &&
      cdEntry &&
      cdEntry.compressedSize > 0 &&
      data.byteLength / cdEntry.compressedSize > limits.maxCompressionRatio
    ) {
      return {
        ok: false,
        error: {
          code: 'ARCHIVE_BOMB_DETECTED',
          message: `Decompression bomb detected on "${normCheck.normalized}" (actual ratio ${Math.round(data.byteLength / cdEntry.compressedSize)}:1).`,
          entryPath: normCheck.normalized,
        },
      };
    }

    actualTotalBytes += data.byteLength;
    if (actualTotalBytes > limits.maxUncompressedBytes) {
      return {
        ok: false,
        error: {
          code: 'ARCHIVE_TOO_LARGE',
          message: 'Actual decompressed payload exceeds maximum archive limit.',
        },
      };
    }

    if (getExtension(normCheck.normalized) === '.svg') {
      const svgErr = validateSafeSvgBytes(normCheck.normalized, data);
      if (svgErr) {
        return { ok: false, error: svgErr };
      }
    }

    rawNormalizedFiles.set(normCheck.normalized, data);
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
