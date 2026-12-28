import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: '/*.pdf',
    },
    sitemap: 'https://sreecharandesu.in/sitemap.xml',
  };
}
