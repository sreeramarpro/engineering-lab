export type AssetSecurityErrorCode =
  | 'ARCHIVE_UNSAFE_SVG'
  | 'ARCHIVE_UNSAFE_ASSET';

export interface AssetSecurityError {
  code: AssetSecurityErrorCode;
  message: string;
  entryPath: string;
}

const RENDERABLE_IMAGE_MIMES = new Set([
  'image/svg+xml',
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
]);

const EXPECTED_MIME_BY_EXTENSION: Record<string, readonly string[]> = {
  '.svg': ['image/svg+xml'],
  '.png': ['image/png'],
  '.jpg': ['image/jpeg'],
  '.jpeg': ['image/jpeg'],
  '.webp': ['image/webp'],
  '.gif': ['image/gif'],
  '.json': ['application/json'],
  '.csv': ['text/csv', 'application/csv', 'text/plain'],
  '.txt': ['text/plain'],
  '.md': ['text/markdown', 'text/plain'],
  '.yaml': ['application/yaml', 'text/yaml', 'text/plain'],
  '.yml': ['application/yaml', 'text/yaml', 'text/plain'],
};

const CANONICAL_IMAGE_MIME_BY_EXTENSION: Record<string, string> = {
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
};

export function getAssetExtension(posixPath: string): string {
  const base = posixPath.split('/').pop() ?? '';
  const dot = base.lastIndexOf('.');
  if (dot <= 0) return '';
  return base.slice(dot).toLowerCase();
}

export function normalizeMimeType(mime: string | undefined): string {
  return (mime ?? '').split(';')[0].trim().toLowerCase();
}

export function isRenderableImageMime(mime: string): boolean {
  return RENDERABLE_IMAGE_MIMES.has(normalizeMimeType(mime));
}

export function resolveSafeRenderableImageMime(
  mimeType: string | undefined,
  relativePath?: string
): string | null {
  const normalized = normalizeMimeType(mimeType);
  if (!RENDERABLE_IMAGE_MIMES.has(normalized)) {
    return null;
  }
  if (relativePath) {
    const ext = getAssetExtension(relativePath);
    const canonical = CANONICAL_IMAGE_MIME_BY_EXTENSION[ext];
    if (!canonical || canonical !== normalized) {
      return null;
    }
  }
  return normalized;
}

function decodeXmlEntities(input: string): string {
  return input
    .replace(/&#x([0-9a-f]+);?/gi, (_, hex: string) => {
      const cp = Number.parseInt(hex, 16);
      return Number.isFinite(cp) && cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : '';
    })
    .replace(/&#(\d+);?/g, (_, dec: string) => {
      const cp = Number.parseInt(dec, 10);
      return Number.isFinite(cp) && cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : '';
    })
    .replace(/&colon;/gi, ':')
    .replace(/&tab;/gi, '\t')
    .replace(/&newline;/gi, '\n')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&apos;/gi, "'")
    .replace(/&amp;/gi, '&');
}

function stripControlChars(input: string): string {
  return input.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
}

function sniffCandidateTexts(bytes: Uint8Array): string[] {
  const results: string[] = [];
  try {
    results.push(new TextDecoder('utf-8', { fatal: false }).decode(bytes));
  } catch {
    // ignore
  }
  // Detect UTF-16LE / UTF-16BE encodings used to bypass naive UTF-8 regex checks
  if (bytes.byteLength >= 2) {
    const b0 = bytes[0];
    const b1 = bytes[1];
    const looksUtf16Le = (b0 === 0xff && b1 === 0xfe) || (bytes.byteLength >= 4 && bytes[1] === 0x00 && bytes[3] === 0x00);
    const looksUtf16Be = (b0 === 0xfe && b1 === 0xff) || (bytes.byteLength >= 4 && bytes[0] === 0x00 && bytes[2] === 0x00);
    if (looksUtf16Le) {
      try {
        results.push(new TextDecoder('utf-16le', { fatal: false }).decode(bytes));
      } catch {
        // ignore
      }
    }
    if (looksUtf16Be) {
      try {
        results.push(new TextDecoder('utf-16be', { fatal: false }).decode(bytes));
      } catch {
        // ignore
      }
    }
  }
  return results;
}

function hasMagicMismatch(ext: string, bytes: Uint8Array): string | null {
  if (ext === '.png') {
    const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    if (bytes.byteLength < sig.length || sig.some((v, idx) => bytes[idx] !== v)) {
      return 'File bytes do not match the PNG signature.';
    }
    return null;
  }
  if (ext === '.jpg' || ext === '.jpeg') {
    if (bytes.byteLength < 3 || bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes[2] !== 0xff) {
      return 'File bytes do not match the JPEG signature.';
    }
    return null;
  }
  if (ext === '.gif') {
    const header = new TextDecoder('ascii', { fatal: false }).decode(bytes.subarray(0, 6));
    if (header !== 'GIF87a' && header !== 'GIF89a') {
      return 'File bytes do not match the GIF signature.';
    }
    return null;
  }
  if (ext === '.webp') {
    const riff = new TextDecoder('ascii', { fatal: false }).decode(bytes.subarray(0, 4));
    const webp = new TextDecoder('ascii', { fatal: false }).decode(bytes.subarray(8, 12));
    if (bytes.byteLength < 12 || riff !== 'RIFF' || webp !== 'WEBP') {
      return 'File bytes do not match the WEBP signature.';
    }
    return null;
  }
  return null;
}

function looksLikeSvgOrHtmlMarkup(bytes: Uint8Array): boolean {
  const candidates = sniffCandidateTexts(bytes);
  for (const raw of candidates) {
    const cleaned = decodeXmlEntities(raw.replace(/<!--[\s\S]*?-->/g, '')).trimStart().toLowerCase();
    if (
      cleaned.includes('<svg') ||
      cleaned.includes('http://www.w3.org/2000/svg') ||
      cleaned.includes('<!doctype html') ||
      cleaned.includes('<html') ||
      cleaned.includes('<script') ||
      cleaned.includes('<foreignobject')
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Verifies an imported SVG asset is strict UTF-8 SVG markup and contains no active scripts,
 * SMIL animation vectors, inline event handlers (with or without whitespace), foreignObject/HTML
 * embeddings, entity expansions, dangerous URIs, or external network references.
 */
export function validateSafeSvgBytes(
  entryPath: string,
  bytes: Uint8Array
): AssetSecurityError | null {
  if (bytes.byteLength === 0) {
    return {
      code: 'ARCHIVE_UNSAFE_SVG',
      message: `SVG asset "${entryPath}" is empty.`,
      entryPath,
    };
  }

  // Reject UTF-16 / UTF-32 BOMs or raw NUL bytes that evade ASCII/UTF-8 scanners
  if (
    (bytes.byteLength >= 2 &&
      ((bytes[0] === 0xff && bytes[1] === 0xfe) || (bytes[0] === 0xfe && bytes[1] === 0xff))) ||
    bytes.includes(0)
  ) {
    return {
      code: 'ARCHIVE_UNSAFE_SVG',
      message: `SVG asset "${entryPath}" uses unsupported UTF-16/UTF-32 encoding or contains NUL bytes.`,
      entryPath,
    };
  }

  let rawText: string;
  try {
    rawText = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return {
      code: 'ARCHIVE_UNSAFE_SVG',
      message: `SVG asset "${entryPath}" is not valid UTF-8 text.`,
      entryPath,
    };
  }

  const withoutComments = rawText.replace(/<!--[\s\S]*?-->/g, '');
  const decodedOnce = decodeXmlEntities(withoutComments);
  const decodedTwice = decodeXmlEntities(decodedOnce);
  const variants = [rawText, withoutComments, decodedOnce, decodedTwice];

  // Must actually be an <svg> document after optional XML prolog
  const trimmedRoot = withoutComments
    .replace(/^\uFEFF/, '')
    .replace(/^\s*(?:<\?xml\b[^?]*\?>\s*)*/i, '')
    .trimStart()
    .toLowerCase();
  if (!trimmedRoot.startsWith('<svg')) {
    return {
      code: 'ARCHIVE_UNSAFE_SVG',
      message: `SVG asset "${entryPath}" does not have a root <svg> element.`,
      entryPath,
    };
  }

  const forbiddenTags =
    /<(?:[a-z0-9_-]+:)?(script|foreignobject|iframe|object|embed|applet|meta|link|base|frame|frameset|animate|animatetransform|animatemotion|set|handler|style)\b/i;

  for (const v of variants) {
    const lower = v.toLowerCase();
    const compact = stripControlChars(lower).replace(/[\s\u00A0]+/g, '');

    if (lower.includes('<!entity') || lower.includes('<!doctype') || lower.includes('<?xml-stylesheet')) {
      return {
        code: 'ARCHIVE_UNSAFE_SVG',
        message: `SVG asset "${entryPath}" contains forbidden XML DOCTYPE, ENTITY, or stylesheet directives.`,
        entryPath,
      };
    }

    if (forbiddenTags.test(v)) {
      return {
        code: 'ARCHIVE_UNSAFE_SVG',
        message: `SVG asset "${entryPath}" contains forbidden active elements (<script>, <foreignObject>, <embed>, SMIL <animate>/<set>, etc.).`,
        entryPath,
      };
    }

    // Matches inline event handlers even with `/` instead of whitespace (e.g., <svg/onload=...>)
    if (/(?:^|[\s/"'>])on[a-z0-9_-]+\s*=/i.test(v)) {
      return {
        code: 'ARCHIVE_UNSAFE_SVG',
        message: `SVG asset "${entryPath}" contains inline event-handler attributes (on*=).`,
        entryPath,
      };
    }

    if (
      compact.includes('javascript:') ||
      compact.includes('vbscript:') ||
      compact.includes('data:text/') ||
      compact.includes('data:image/svg') ||
      compact.includes('data:application/') ||
      /@import\b/i.test(v) ||
      /expression\s*\(/i.test(v) ||
      /-moz-binding\b/i.test(v) ||
      /behavior\s*:/i.test(v)
    ) {
      return {
        code: 'ARCHIVE_UNSAFE_SVG',
        message: `SVG asset "${entryPath}" contains executable script URIs, dangerous data: URIs, or active CSS expressions.`,
        entryPath,
      };
    }

    // Block external http(s):// or protocol-relative // references in href, xlink:href, src, url(...)
    if (/(?:xlink:)?(?:href|src)\s*=\s*["']?\s*(?:https?:)?\/\//i.test(v)) {
      return {
        code: 'ARCHIVE_UNSAFE_SVG',
        message: `SVG asset "${entryPath}" references external URLs in href/src attributes, which are blocked for offline security.`,
        entryPath,
      };
    }
    if (/url\s*\(\s*["']?\s*(?:https?:)?\/\//i.test(v)) {
      return {
        code: 'ARCHIVE_UNSAFE_SVG',
        message: `SVG asset "${entryPath}" references external URLs inside url(), which are blocked for offline security.`,
        entryPath,
      };
    }
  }

  return null;
}

/**
 * Validates raw asset bytes against its file extension (magic bytes + markup sniffing)
 * and, when `declaredMimeType` is given, ensures extension and declared MIME match strictly.
 */
export function validateSafeAssetEntry(
  entryPath: string,
  bytes: Uint8Array,
  declaredMimeType?: string
): AssetSecurityError | null {
  const ext = getAssetExtension(entryPath);

  if (declaredMimeType !== undefined) {
    const normMime = normalizeMimeType(declaredMimeType);
    const allowedMimes = EXPECTED_MIME_BY_EXTENSION[ext];
    if (!allowedMimes || !allowedMimes.includes(normMime)) {
      return {
        code: normMime === 'image/svg+xml' ? 'ARCHIVE_UNSAFE_SVG' : 'ARCHIVE_UNSAFE_ASSET',
        message: `Asset "${entryPath}" declares MIME type "${declaredMimeType}", which does not match extension "${ext || '(none)'}".`,
        entryPath,
      };
    }
  }

  if (ext === '.svg') {
    return validateSafeSvgBytes(entryPath, bytes);
  }

  // Binary image extensions must match exact file signatures and never contain SVG/HTML markup
  const magicErr = hasMagicMismatch(ext, bytes);
  if (magicErr) {
    return {
      code: looksLikeSvgOrHtmlMarkup(bytes) ? 'ARCHIVE_UNSAFE_SVG' : 'ARCHIVE_UNSAFE_ASSET',
      message: `Asset "${entryPath}" failed signature verification: ${magicErr}`,
      entryPath,
    };
  }

  // Any non-image text/data asset under assets/ (e.g. .txt, .json, .csv, .md) must not disguise raw HTML/SVG/scripts
  if (
    ext === '.json' ||
    ext === '.csv' ||
    ext === '.txt' ||
    ext === '.yaml' ||
    ext === '.yml' ||
    ext === '.md'
  ) {
    const candidates = sniffCandidateTexts(bytes);
    for (const text of candidates) {
      const trimmed = text.replace(/^\uFEFF/, '').trimStart().toLowerCase();
      if (trimmed.startsWith('<svg') || trimmed.startsWith('<!doctype html') || trimmed.startsWith('<html')) {
        return {
          code: 'ARCHIVE_UNSAFE_SVG',
          message: `Asset "${entryPath}" appears to disguise active SVG or HTML markup under extension "${ext}".`,
          entryPath,
        };
      }
    }
  }

  return null;
}
