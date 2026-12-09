/**
 * Centralized security and resource limits for browser-local untrusted ZIP curriculum packages.
 * All bounds are enforced before and during decompression to prevent compression bombs,
 * memory exhaustion, path traversal, and dangerous active payloads.
 */
export interface ZipSecurityLimits {
  /** Maximum compressed `.zip` file size accepted by browser reader (bytes). */
  maxCompressedBytes: number;
  /** Maximum total uncompressed payload size across all archive entries (bytes). */
  maxUncompressedBytes: number;
  /** Maximum individual uncompressed entry size (bytes). */
  maxSingleFileBytes: number;
  /** Maximum JSON manifest/chapter file size (bytes). */
  maxManifestBytes: number;
  /** Maximum number of files/entries inside a single ZIP archive. */
  maxEntryCount: number;
  /** Maximum relative path directory nesting depth. */
  maxPathDepth: number;
  /** Maximum decompressed/compressed ratio above ratioCheckMinBytes to block zip bombs. */
  maxCompressionRatio: number;
  /** Minimum uncompressed size before compression-ratio bomb heuristic triggers (bytes). */
  ratioCheckMinBytes: number;
  /** Allowed ZIP compression methods (0 = STORED, 8 = DEFLATE). */
  allowedCompressionMethods: ReadonlySet<number>;
  /** Blocked executable/script/nested-archive extensions inside imported packages. */
  forbiddenExtensions: ReadonlySet<string>;
  /** Safe declarative extensions permitted under book `assets/` directories. */
  allowedAssetExtensions: ReadonlySet<string>;
}

export const DEFAULT_ZIP_SECURITY_LIMITS: ZipSecurityLimits = {
  maxCompressedBytes: 25 * 1024 * 1024, // 25 MB
  maxUncompressedBytes: 100 * 1024 * 1024, // 100 MB
  maxSingleFileBytes: 10 * 1024 * 1024, // 10 MB
  maxManifestBytes: 2 * 1024 * 1024, // 2 MB
  maxEntryCount: 2000,
  maxPathDepth: 10,
  maxCompressionRatio: 100,
  ratioCheckMinBytes: 128 * 1024, // 128 KB
  allowedCompressionMethods: new Set([0, 8]),
  forbiddenExtensions: new Set([
    '.exe',
    '.dll',
    '.so',
    '.dylib',
    '.bat',
    '.cmd',
    '.ps1',
    '.sh',
    '.vbs',
    '.js',
    '.mjs',
    '.cjs',
    '.ts',
    '.tsx',
    '.jsx',
    '.html',
    '.htm',
    '.xhtml',
    '.wasm',
    '.msi',
    '.app',
    '.apk',
    '.scr',
    '.pif',
    '.jar',
    '.com',
    '.zip',
    '.tar',
    '.gz',
    '.tgz',
    '.7z',
    '.rar',
  ]),
  allowedAssetExtensions: new Set([
    '.svg',
    '.png',
    '.jpg',
    '.jpeg',
    '.webp',
    '.gif',
    '.json',
    '.csv',
    '.txt',
    '.md',
    '.yaml',
    '.yml',
  ]),
};
