import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { PackageArtifactRef } from '@/types/catalog';

export interface ArtifactVerificationResult {
  status: 'AVAILABLE' | 'MISSING_ARTIFACT' | 'SIZE_MISMATCH' | 'CHECKSUM_MISMATCH';
  actualSizeBytes?: number;
  actualSha256?: string;
  filePath: string;
}

export function computeSha256Hex(bytes: Uint8Array): string {
  return crypto.createHash('sha256').update(bytes).digest('hex');
}

/**
 * Verifies that a catalog entry's distributed ZIP exists in `public/downloads/`, matches its
 * exact byte length, and matches the SHA-256 digest computed from those distributed bytes.
 */
export function inspectDistributedArtifact(
  publicDir: string,
  artifact: PackageArtifactRef
): ArtifactVerificationResult {
  const rel = artifact.downloadPath.replace(/^\/+/, '');
  const absPath = path.join(publicDir, rel);

  if (!fs.existsSync(absPath)) {
    return {
      status: 'MISSING_ARTIFACT',
      filePath: absPath,
    };
  }

  const bytes = new Uint8Array(fs.readFileSync(absPath));
  const actualSha256 = computeSha256Hex(bytes);

  if (bytes.byteLength !== artifact.sizeBytes) {
    return {
      status: 'SIZE_MISMATCH',
      actualSizeBytes: bytes.byteLength,
      actualSha256,
      filePath: absPath,
    };
  }

  if (actualSha256 !== artifact.sha256) {
    return {
      status: 'CHECKSUM_MISMATCH',
      actualSizeBytes: bytes.byteLength,
      actualSha256,
      filePath: absPath,
    };
  }

  return {
    status: 'AVAILABLE',
    actualSizeBytes: bytes.byteLength,
    actualSha256,
    filePath: absPath,
  };
}
