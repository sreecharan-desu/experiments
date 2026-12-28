// usage: node build-live.mjs [slug...]   (default: all candidates) -> portal/.work/out/<slug>
import fs from 'node:fs';
import path from 'node:path';
import { buildLive, WORK } from './lib/live.mjs';
const cands = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'candidates.json'), 'utf8'));
const slugs = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(cands);
const results = {};
let i = 0;
async function worker() {
  while (i < slugs.length) {
    const s = slugs[i++];
    await new Promise((r) => setImmediate(r));
    const t = Date.now();
    results[s] = buildLive(s, cands[s]);
    console.log(s, results[s].ok ? 'OK' : 'FAIL ' + results[s].reason, ((Date.now() - t) / 1000).toFixed(0) + 's');
  }
}
// buildLive is synchronous; run slugs in child processes for parallelism
if (process.env.PORTAL_CHILD) { await worker(); fs.writeFileSync(path.join(WORK, `res-${process.pid}.json`), JSON.stringify(results)); }
else {
  const { spawn } = await import('node:child_process');
  fs.mkdirSync(WORK, { recursive: true });
  const N = 4; const q = [...slugs]; let running = 0;
  await new Promise((done) => {
    const next = () => {
      if (!q.length && !running) return done();
      while (running < N && q.length) {
        const s = q.shift(); running++;
        const c = spawn('node', [import.meta.filename, s], { env: { ...process.env, PORTAL_CHILD: '1' }, stdio: 'inherit' });
        c.on('exit', () => { running--; next(); });
      }
    };
    next();
  });
  const merged = {};
  for (const f of fs.readdirSync(WORK)) if (/^res-\d+\.json$/.test(f)) { Object.assign(merged, JSON.parse(fs.readFileSync(path.join(WORK, f)))); fs.rmSync(path.join(WORK, f)); }
  fs.writeFileSync(path.join(WORK, 'build-results.json'), JSON.stringify({ ...(fs.existsSync(path.join(WORK,'build-results.json'))?JSON.parse(fs.readFileSync(path.join(WORK,'build-results.json'))):{}), ...merged }, null, 1));
}
