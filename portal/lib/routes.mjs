import fs from 'node:fs';
import path from 'node:path';

// Build the vercel.json for a dist dir given { slug: kind-type } where type is vite|next|html|overview
export function makeVercelJson(dist, types) {
  const rewrites = [];
  for (const slug of Object.keys(types).sort()) {
    rewrites.push({ source: `/${slug}`, destination: `/${slug}/index.html` });
    const t = types[slug];
    if (t === 'next') {
      const base = path.join(dist, slug);
      const walk = (d, rel) => {
        for (const e of fs.readdirSync(d, { withFileTypes: true })) {
          if (!e.isDirectory() || e.name === '_next') continue;
          const r = rel ? `${rel}/${e.name}` : e.name;
          if (fs.existsSync(path.join(d, e.name, 'index.html')) && !/[\[\]]/.test(r)) rewrites.push({ source: `/${slug}/${r}`, destination: `/${slug}/${r}/index.html` });
          walk(path.join(d, e.name), r);
        }
      };
      walk(base, '');
    } else if (t === 'vite') {
      rewrites.push({ source: `/${slug}/:path((?!.*\\.).*)`, destination: `/${slug}/index.html` });
    }
  }
  return {
    cleanUrls: false,
    trailingSlash: undefined,
    outputDirectory: 'dist',
    rewrites,
    headers: [
      { source: '/previews/(.*)', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, stale-while-revalidate=86400' }] },
      { source: '/:slug/assets/(.*)', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
      { source: '/:slug/_next/static/(.*)', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
      { source: '/experiments.json', headers: [{ key: 'Cache-Control', value: 'public, max-age=300, stale-while-revalidate=3600' }] },
    ],
  };
}
