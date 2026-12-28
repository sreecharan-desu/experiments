// Serves ../dist with vercel.json rewrites emulated; checks every route returns 200 and previews exist.
import fs from 'node:fs'; import path from 'node:path';
import { listen } from './lib/serve.mjs'; import { ROOT } from './lib/live.mjs';
const dist = path.join(ROOT, 'dist');
const { server, url } = await listen(dist, JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'))));
const slugs = JSON.parse(fs.readFileSync(path.join(ROOT, 'experiments.json'))).map((e) => e.slug);
const paths = ['/', '/experiments.json', ...slugs.flatMap((s) => [`/${s}`, `/${s}/`, `/previews/${s}.webp`]), '/guava/some/client/route'];
let bad = 0;
for (const p of paths) { const r = await fetch(url + p); if (r.status !== 200) { bad++; console.log(r.status, p); } }
console.log(`${paths.length} paths checked, ${bad} not 200`);
const miss = slugs.filter((s) => !fs.existsSync(path.join(dist, s, 'index.html')) || !fs.existsSync(path.join(dist, 'previews', s + '.webp')));
console.log('missing index/preview:', miss.length ? miss : 'none');
server.close(); process.exit(bad || miss.length ? 1 : 0);
