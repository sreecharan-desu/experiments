// Regenerates ../dist from ../apps + ../experiments.json. See README.md.
//   node build.mjs              full build (installs deps + builds every live candidate)
//   node build.mjs --reuse      reuse portal/.work/out from a previous live build
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';
import { chromium } from 'playwright';
import { ROOT, WORK } from './lib/live.mjs';
import { makeVercelJson } from './lib/routes.mjs';
import { verifySlugs } from './lib/verify.mjs';
import { overviewHtml, thumbHtml } from './lib/overview.mjs';
import { portalHtml } from './lib/portal.mjs';
import { titleOf } from './lib/meta.mjs';

const P = path.join(ROOT, 'portal');
const DIST = path.join(ROOT, 'dist');
const reuse = process.argv.includes('--reuse');
const entries = JSON.parse(fs.readFileSync(path.join(ROOT, 'experiments.json'), 'utf8'));
const cands = JSON.parse(fs.readFileSync(path.join(P, 'candidates.json'), 'utf8'));
const log = (...a) => console.log(...a);

// 1. build live candidates in temp copies -------------------------------------------------
const toBuild = Object.keys(cands).filter((s) => cands[s].force !== 'overview');
if (!reuse) {
  fs.rmSync(path.join(WORK, 'out'), { recursive: true, force: true });
  spawnSync('node', [path.join(P, 'build-live.mjs'), ...toBuild], { stdio: 'inherit' });
}
const buildRes = fs.existsSync(path.join(WORK, 'build-results.json')) ? JSON.parse(fs.readFileSync(path.join(WORK, 'build-results.json'), 'utf8')) : {};

// 2. assemble dist ----------------------------------------------------------------------
fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(path.join(DIST, 'previews'), { recursive: true });
const manifest = {};
const types = {};
for (const e of entries) {
  const c = cands[e.slug];
  const m = { kind: 'overview', type: 'overview', source: `apps/${e.slug}`, buildDir: null, attempted: !!c, notes: [] };
  manifest[e.slug] = m;
  if (!c) { m.notes.push('backend/CLI/infra/non-web project; overview page'); continue; }
  m.buildDir = `portal/.work/${e.slug}`; m.appDir = c.dir; m.framework = c.type;
  if (c.force === 'overview') { m.fallbackReason = c.reason; m.notes.push(`attempted: ${c.reason}`); continue; }
  const out = path.join(WORK, 'out', e.slug);
  if (!fs.existsSync(path.join(out, 'index.html'))) {
    m.fallbackReason = (buildRes[e.slug] && buildRes[e.slug].reason) || 'build failed';
    if (c.failReason) m.fallbackReason = c.failReason;
    m.notes.push(`attempted live build: ${m.fallbackReason}`); continue;
  }
  fs.cpSync(out, path.join(DIST, e.slug), { recursive: true });
  m.kind = 'live'; m.type = c.type; types[e.slug] = c.type;
  if (buildRes[e.slug] && buildRes[e.slug].notes) m.notes.push(...buildRes[e.slug].notes);
}
fs.writeFileSync(path.join(DIST, 'vercel.json'), JSON.stringify(makeVercelJson(DIST, types), null, 1));

// 2b. shrink oversized raster images in place (same filename + format, so references keep working)
async function shrink(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const f = path.join(dir, e.name);
    if (e.isDirectory()) { await shrink(f); continue; }
    const ext = path.extname(e.name).toLowerCase();
    if (!['.jpg', '.jpeg', '.png', '.webp'].includes(ext) || fs.statSync(f).size < 400 * 1024) continue;
    try {
      let img = sharp(f).rotate().resize({ width: 1800, withoutEnlargement: true });
      img = ext === '.png' ? img.png({ compressionLevel: 9, palette: true }) : ext === '.webp' ? img.webp({ quality: 75 }) : img.jpeg({ quality: 76, mozjpeg: true });
      const buf = await img.toBuffer();
      if (buf.length < fs.statSync(f).size) fs.writeFileSync(f, buf);
    } catch {}
  }
}
for (const s of Object.keys(types)) await shrink(path.join(DIST, s));

// 3. verify live apps in chromium, take previews ----------------------------------------
const liveSlugs = Object.keys(types);
log(`verifying ${liveSlugs.length} live apps…`);
const shotDir = path.join(WORK, 'shots');
const minWait = Object.fromEntries(Object.entries(cands).filter(([, c]) => c.settleMs).map(([k, c]) => [k, c.settleMs]));
const hide = Object.fromEntries(Object.entries(cands).filter(([, c]) => c.previewHide).map(([k, c]) => [k, c.previewHide]));
const ver = await verifySlugs(DIST, liveSlugs, shotDir, { minWait, hide });
for (const s of liveSlugs) {
  const v = ver[s]; const problems = [];
  if (v.fatal) problems.push(v.fatal);
  else {
    if (v.textLen < 20 && v.vis < 3) problems.push('blank page');
    if (v.loader) problems.push('still on a loader/intro screen after settling');
    if (v.slashVariantOk === false) problems.push('/<slug>/ variant failed to load cleanly');
    if (v.errors.length) problems.push('uncaught error: ' + v.errors[0]);
    const own = v.bad.filter((b) => /\.(js|mjs|css)(\?|$)/.test(b));
    if (own.length) problems.push('asset 404: ' + own[0]);
  }
  const m = manifest[s];
  if (hide[s]) m.notes.push(`preview hides transient error element(s) caused by the offline backend: ${hide[s].join(', ')}`);
  m.verify = v.fatal ? { fatal: v.fatal } : { textLen: v.textLen, visible: v.vis, failedRequests: v.bad, consoleErrors: v.consoleErr.length, errorBannerText: v.errorText || null, slashVariantOk: v.slashVariantOk };
  if (problems.length) {
    m.kind = 'overview'; m.type = 'overview'; m.fallbackReason = problems.join('; '); m.notes.push('live build failed verification: ' + m.fallbackReason);
    delete types[s]; fs.rmSync(path.join(DIST, s), { recursive: true, force: true });
  } else {
    await sharp(path.join(shotDir, `${s}.png`)).resize({ width: 1280 }).webp({ quality: 75 }).toFile(path.join(DIST, 'previews', `${s}.webp`));
  }
}

// 4. overview pages + generated previews ------------------------------------------------
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
const pg = await ctx.newPage();
for (const e of entries) {
  const m = manifest[e.slug];
  if (m.kind !== 'overview') continue;
  fs.mkdirSync(path.join(DIST, e.slug), { recursive: true });
  fs.writeFileSync(path.join(DIST, e.slug, 'index.html'), overviewHtml(e));
  await pg.setContent(thumbHtml(e), { waitUntil: 'load' });
  await sharp(await pg.screenshot({ type: 'png' })).webp({ quality: 80 }).toFile(path.join(DIST, 'previews', `${e.slug}.webp`));
}
await browser.close();

// 5. portal index, experiments.json, vercel.json, manifest ---------------------------------
const ordered = [...entries.filter((e) => manifest[e.slug].kind === 'live'), ...entries.filter((e) => manifest[e.slug].kind !== 'live')];
const out = ordered.map((e) => ({ ...e, title: titleOf(e.slug), kind: manifest[e.slug].kind, path: `/${e.slug}` }));
fs.writeFileSync(path.join(DIST, 'experiments.json'), JSON.stringify(out, null, 2) + '\n');
fs.writeFileSync(path.join(DIST, 'index.html'), portalHtml(out));
const vj = makeVercelJson(DIST, Object.fromEntries(entries.map((e) => [e.slug, manifest[e.slug].kind === 'live' ? manifest[e.slug].type : 'overview'])));
fs.writeFileSync(path.join(DIST, 'vercel.json'), JSON.stringify(vj, null, 1)); // used by the local emulator; Vercel reads the root vercel.json
fs.writeFileSync(path.join(ROOT, 'vercel.json'), JSON.stringify(vj, null, 2) + '\n');
fs.rmSync(path.join(DIST, 'vercel.json'));
fs.writeFileSync(path.join(P, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');

const live = entries.filter((e) => manifest[e.slug].kind === 'live').map((e) => e.slug);
const ov = entries.filter((e) => manifest[e.slug].kind !== 'live').map((e) => e.slug);
log(`\nlive: ${live.length}  overview: ${ov.length}`);
log('live slugs:', live.join(', '));
log('overview slugs:', ov.join(', '));
log('attempted live, fell back:');
for (const s of ov) if (manifest[s].attempted) log(`  - ${s}: ${manifest[s].fallbackReason}`);
