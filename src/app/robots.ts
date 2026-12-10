import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/catalog', '/downloads/'],
        disallow: [
          '/library',
          '/settings',
          '/notes',
          '/projects',
          '/courses/',
          '/lessons/',
          '/learning-paths',
        ],
      },
    ],
    sitemap: '/sitemap.xml',
  };
}
