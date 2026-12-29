import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

export const ROOT = path.resolve(import.meta.dirname, '..', '..');
export const WORK = path.join(ROOT, 'portal', '.work');
const SKIP = new Set(['node_modules', '.next', 'dist', 'out', '.git', '.turbo', '.vercel']);

function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    if (SKIP.has(e.name)) continue;
    const s = path.join(src, e.name), d = path.join(dst, e.name);
    if (e.isDirectory()) copyDir(s, d);
    else if (e.isFile()) fs.copyFileSync(s, d);
  }
}

function sh(cmd, args, cwd, log, env = {}) {
  const r = spawnSync(cmd, args, { cwd, encoding: 'utf8', env: { ...process.env, CI: '1', NEXT_TELEMETRY_DISABLED: '1', ...env }, maxBuffer: 1 << 28, timeout: 900000 });
  fs.appendFileSync(log, `\n$ ${cmd} ${args.join(' ')}\n${r.stdout || ''}${r.stderr || ''}\n(exit ${r.status})\n`);
  return r.status === 0;
}

function walk(dir, fn) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(e.name)) continue;
    const p = path.join(dir, e.name);
    e.isDirectory() ? walk(p, fn) : fn(p);
  }
}

function patchRouter(root, slug) {
  const base = `/${slug}`;
  walk(path.join(root, 'src'), (f) => {
    if (!/\.(jsx?|tsx?)$/.test(f)) return;
    let s = fs.readFileSync(f, 'utf8'), o = s;
    s = s.replace(/<BrowserRouter(?![\w.])(?![^>]*basename)/g, `<BrowserRouter basename="${base}"`);
    s = s.replace(/createBrowserRouter\(([\s\S]*?)\)(\s*;?\s*)$/m, (m) => m); // handled below
    if (/createBrowserRouter\(/.test(s) && !/basename/.test(s)) {
      // append options argument by locating the matching paren
      const i = s.indexOf('createBrowserRouter(');
      let depth = 0, j = i + 'createBrowserRouter'.length;
      for (; j < s.length; j++) { if (s[j] === '(') depth++; else if (s[j] === ')') { depth--; if (!depth) break; } }
      s = s.slice(0, j) + `, { basename: "${base}" }` + s.slice(j);
    }
    if (s !== o) fs.writeFileSync(f, s);
  });
}

// Root-absolute references to files in public/ ("/logo.png") need the subpath prefix.
function patchPublicRefs(root, slug) {
  const pub = path.join(root, 'public');
  if (!fs.existsSync(pub)) return;
  const names = fs.readdirSync(pub).filter((n) => !n.startsWith('.'));
  if (!names.length) return;
  const esc = names.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  const re = new RegExp('(["\'`(=])/(' + esc + ')(?=[/"\'`)?#.\\s]|$)', 'g');
  const re2 = new RegExp('(["\'`(=])/(' + esc + ')(?=[/"\'`)?#\\s])', 'g');
  const skipDirs = new Set(['node_modules', '.next', 'dist', 'out', 'public']);
  const go = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if (skipDirs.has(e.name)) continue;
      const f = path.join(dir, e.name);
      if (e.isDirectory()) { go(f); continue; }
      if (!/\.(jsx?|tsx?|css|html|mjs|md|mdx|json)$/.test(e.name) || /package(-lock)?\.json$/.test(e.name)) continue;
      const s = fs.readFileSync(f, 'utf8');
      const t = s.replace(re2, `$1/${slug}/$2`);
      if (t !== s) fs.writeFileSync(f, t);
    }
  };
  go(root);
}

export function buildLive(slug, cfg) {
  const log = path.join(WORK, 'logs', `${slug}.log`);
  fs.mkdirSync(path.dirname(log), { recursive: true });
  fs.writeFileSync(log, '');
  const root = path.join(WORK, slug);
  fs.rmSync(root, { recursive: true, force: true });
  copyDir(path.join(ROOT, 'apps', slug, cfg.dir), root);
  // per-app source patches applied to the temp copy only
  for (const f of cfg.forceStatic || []) {
    const fp = path.join(root, f);
    fs.writeFileSync(fp, fs.readFileSync(fp, 'utf8').replace(/export const dynamic = "force-dynamic";/, 'export const dynamic = "force-static";'));
  }
  for (const r of cfg.replace || []) {
    const fp = path.join(root, r.file);
    fs.writeFileSync(fp, fs.readFileSync(fp, 'utf8').split(r.from).join(r.to.replace(/\{\{base\}\}/g, `/${slug}`)));
  }
  if (cfg.dropDeps && fs.existsSync(path.join(root, 'package.json'))) {
    const pj = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
    for (const k of ['dependencies', 'devDependencies']) for (const d of cfg.dropDeps) if (pj[k]) delete pj[k][d];
    fs.writeFileSync(path.join(root, 'package.json'), JSON.stringify(pj, null, 2));
    fs.rmSync(path.join(root, 'package-lock.json'), { force: true });
  }
  const out = path.join(WORK, 'out', slug);
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const notes = [];
  if (cfg.type === 'html') {
    fs.cpSync(root, out, { recursive: true });
    // relative asset URLs must resolve the same at /<slug> and /<slug>/
    const idx = path.join(out, 'index.html');
    if (fs.existsSync(idx)) {
      let h = fs.readFileSync(idx, 'utf8');
      if (!/<base\s/i.test(h)) fs.writeFileSync(idx, h.replace(/<head[^>]*>/i, (m) => `${m}<base href="/${slug}/">`));
    }
    for (const d of ['api']) fs.rmSync(path.join(out, d), { recursive: true, force: true });
    for (const f of ['package.json', 'package-lock.json', 'vercel.json', 'README.md']) fs.rmSync(path.join(out, f), { force: true });
    return { ok: true, outDir: out, notes };
  }
  // drop lockfile-less ambiguity: prefer npm ci when lock exists, else install
  const hasLock = fs.existsSync(path.join(root, 'package-lock.json'));
  let ok = sh('npm', ['install', '--legacy-peer-deps', '--no-audit', '--no-fund', '--ignore-scripts=false'], root, log);
  if (!ok) return { ok: false, reason: 'npm install failed', log };
  if (cfg.type === 'vite') {
    patchRouter(root, slug);
    patchPublicRefs(root, slug);
    ok = sh('npx', ['vite', 'build', `--base=/${slug}/`, '--outDir', 'dist'], root, log, cfg.env || {});
    if (!ok) return { ok: false, reason: 'vite build failed', log };
    fs.cpSync(path.join(root, 'dist'), out, { recursive: true });
    return { ok: true, outDir: out, notes };
  }
  if (cfg.type === 'next') {
    patchPublicRefs(root, slug);
    for (const f of fs.readdirSync(root)) if (/^next\.config\./.test(f)) fs.rmSync(path.join(root, f));
    fs.writeFileSync(path.join(root, 'next.config.mjs'),
      `export default { output: 'export', basePath: '/${slug}', trailingSlash: true, images: { unoptimized: true }, typescript: { ignoreBuildErrors: true }, turbopack: { root: process.cwd() } };\n`);
    const env = { NEXT_PUBLIC_BASE_PATH: `/${slug}`, ...(cfg.env || {}) };
    ok = sh('npx', ['next', 'build'], root, log, env);
    if (!ok) {
      // retry without server-only routes
      let removed = false;
      for (const rel of ['app/api', 'src/app/api', 'middleware.ts', 'src/middleware.ts', 'proxy.ts', 'src/proxy.ts']) {
        const p = path.join(root, rel);
        if (fs.existsSync(p)) { fs.rmSync(p, { recursive: true }); removed = true; notes.push(`removed ${rel} for static export`); }
      }
      // dynamic metadata routes (og images, icons, robots, sitemap) cannot be exported
      walk(path.join(root, fs.existsSync(path.join(root, 'src/app')) ? 'src/app' : 'app'), (f) => {
        if (/(^|\/)(opengraph-image|twitter-image|apple-icon|icon|robots|sitemap|manifest|route)\.(tsx?|jsx?)$/.test(f)) {
          fs.rmSync(f); removed = true; notes.push(`removed ${path.relative(root, f)} (dynamic metadata route)`);
        }
      });
      if (removed) ok = sh('npx', ['next', 'build'], root, log, env);
    }
    // dynamic routes without generateStaticParams cannot be exported: drop them from the temp copy and retry
    for (let i = 0; i < 12 && !ok; i++) {
      const txt = fs.readFileSync(log, 'utf8');
      const ms = [...txt.matchAll(/Page "([^"]+)" is missing "generateStaticParams\(\)"|prerendering page "([^"]+)"[^\n]*\nError: Page with `dynamic = "force-dynamic"`/g)].map((m) => [m[0], m[1] || m[2]]);
      if (!ms.length) break;
      const route = ms[ms.length - 1][1];
      const appDir = fs.existsSync(path.join(root, 'src/app')) ? 'src/app' : 'app';
      const dir = path.join(root, appDir, ...route.split('/').filter(Boolean));
      if (!fs.existsSync(dir)) break;
      fs.rmSync(dir, { recursive: true }); notes.push(`removed dynamic route ${route} (needs a server)`);
      ok = sh('npx', ['next', 'build'], root, log, env);
    }
    if (!ok || !fs.existsSync(path.join(root, 'out'))) return { ok: false, reason: 'next static export failed', log };
    fs.cpSync(path.join(root, 'out'), out, { recursive: true });
    return { ok: true, outDir: out, notes };
  }
  return { ok: false, reason: 'unknown type' };
}
