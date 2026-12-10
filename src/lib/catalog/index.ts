import { PUBLIC_CATALOG_RAW } from '../../../content/catalog/generated/catalogBundle';
import { createPublicCatalogService } from '@/lib/catalog/catalogService';

export const defaultPublicCatalog = createPublicCatalogService(PUBLIC_CATALOG_RAW);

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
