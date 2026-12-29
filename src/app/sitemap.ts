import type { MetadataRoute } from 'next';
import { defaultPublicCatalog } from '@/lib/catalog';

const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'https://engineering-lab.local';

export default function sitemap(): MetadataRoute.Sitemap {
  const meta = defaultPublicCatalog.getManifestMetadata();
  const lastModified = new Date(meta.generatedAt);

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${BASE_URL}/`, lastModified, changeFrequency: 'weekly', priority: 1 },
    { url: `${BASE_URL}/catalog`, lastModified, changeFrequency: 'weekly', priority: 0.95 },
    { url: `${BASE_URL}/catalog/packs`, lastModified, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${BASE_URL}/catalog/books`, lastModified, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${BASE_URL}/certifications`, lastModified, changeFrequency: 'weekly', priority: 0.85 },
  ];

  const packRoutes: MetadataRoute.Sitemap = defaultPublicCatalog.getPublishedPacks().map((p) => ({
    url: `${BASE_URL}/catalog/packs/${p.id}`,
    lastModified: new Date(p.lastUpdated),
    changeFrequency: 'weekly',
    priority: 0.85,
  }));

  const bookRoutes: MetadataRoute.Sitemap = defaultPublicCatalog.getPublishedBooks().map((b) => ({
    url: `${BASE_URL}/catalog/books/${b.id}`,
    lastModified: new Date(b.lastUpdated),
    changeFrequency: 'weekly',
    priority: 0.85,
  }));

  const subjectRoutes: MetadataRoute.Sitemap = defaultPublicCatalog
    .getPublishedSubjects()
    .map((s) => ({
      url: `${BASE_URL}/catalog/subjects/${s.id}`,
      lastModified,
      changeFrequency: 'monthly',
      priority: 0.7,
    }));

  return [...staticRoutes, ...packRoutes, ...bookRoutes, ...subjectRoutes];
}
