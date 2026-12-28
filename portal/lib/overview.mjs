import fs from 'node:fs';
import path from 'node:path';
import { marked } from 'marked';
import { ROOT } from './live.mjs';
import { BASE_CSS } from './style.mjs';
import { titleOf, shortDesc, sentence, catLabel, iconRow, stackIcons, iconSvg, esc } from './meta.mjs';

const GH = 'https://github.com/sreecharan-desu/experiments';
const NOISE = new Set(['node_modules', '.git', '.DS_Store', 'dist', 'build', '.next', '.turbo', '__pycache__', '.venv', 'venv', 'package-lock.json', 'yarn.lock', 'pnpm-lock.yaml', 'bun.lockb', 'bun.lock', 'poetry.lock', 'Cargo.lock', 'uv.lock', '.env', '.gitignore', '.gitattributes', 'LICENSE', 'CLAUDE.md', 'AGENTS.md']);

export const ACCENTS = {
  'full-stack apps': ['#4f46e5', '#eef2ff'],
  'apis & backends': ['#0f766e', '#f0fdfa'],
  'auth & infra demos': ['#b45309', '#fffbeb'],
  'campus & community': ['#be185d', '#fdf2f8'],
  'learning & archives': ['#475569', '#f1f5f9'],
};

export function listDir(dir, limit = 14) {
  let ents = [];
  try { ents = fs.readdirSync(dir, { withFileTypes: true }); } catch { return []; }
  ents = ents.filter((e) => !NOISE.has(e.name) && !(e.name.startsWith('.') && e.name !== '.github'));
  ents.sort((a, b) => (b.isDirectory() - a.isDirectory()) || a.name.localeCompare(b.name));
  const total = ents.length;
  const out = ents.slice(0, limit).map((e) => ({ name: e.name, dir: e.isDirectory() }));
  if (total > limit) out.push({ name: `… ${total - limit} more`, more: true });
  return out;
}
export function treeLines(slugDir) {
  const lines = [];
  const top = listDir(slugDir, 18);
  top.forEach((e, i) => {
    const last = i === top.length - 1;
    lines.push(`${last ? '└── ' : '├── '}${e.name}${e.dir ? '/' : ''}`);
    if (e.dir && !e.more) {
      const sub = listDir(path.join(slugDir, e.name), 7);
      sub.forEach((s, j) => lines.push(`${last ? '    ' : '│   '}${j === sub.length - 1 ? '└── ' : '├── '}${s.name}${s.dir ? '/' : ''}`));
    }
  });
  return lines;
}

function renderReadme(slug) {
  const dir = path.join(ROOT, 'apps', slug);
  const name = fs.readdirSync(dir).find((f) => /^readme(\.md|\.markdown)?$/i.test(f));
  if (!name) return '';
  let html = marked.parse(fs.readFileSync(path.join(dir, name), 'utf8'), { gfm: true, breaks: false });
  html = html.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/\son\w+="[^"]*"/gi, '');
  const rel = (u) => !/^(?:[a-z][a-z0-9+.-]*:|#|\/\/|\/)/i.test(u);
  const clean = (u) => u.replace(/^\.\//, '');
  html = html.replace(/(<img[^>]*?\ssrc=")([^"]+)(")/g, (m, a, u, b) => (rel(u) ? `${a}https://raw.githubusercontent.com/sreecharan-desu/experiments/main/apps/${slug}/${clean(u)}${b}` : m));
  html = html.replace(/(<a[^>]*?\shref=")([^"]+)(")/g, (m, a, u, b) => (rel(u) ? `${a}${GH}/blob/main/apps/${slug}/${clean(u)}${b}` : m));
  html = html.replace(/<a /g, '<a rel="noopener" ');
  return html;
}

export const PAGE_CSS = BASE_CSS + `
.wrap{max-width:860px;margin:0 auto;padding:40px 20px 96px}
.back{display:inline-flex;gap:6px;align-items:center;color:var(--mute);text-decoration:none;font-size:15px;margin-bottom:28px}
.back:hover{color:var(--fg)}
h1.t{font-size:clamp(30px,5vw,44px);line-height:1.1;margin:0 0 10px;letter-spacing:-.02em;font-weight:600}
.lead{font-size:19px;color:var(--mute);margin:0 0 18px}
.meta{display:flex;flex-wrap:wrap;gap:12px 18px;align-items:center;margin:0 0 22px}
.badge{font-size:13px;font-weight:600;border-radius:999px;padding:3px 12px;border:1px solid}
.icons{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
.btn{display:inline-flex;align-items:center;gap:8px;background:#171717;color:#fff;text-decoration:none;border-radius:10px;padding:10px 16px;font-weight:600;font-size:15px;border:1px solid #171717}
.btn:hover{background:#000}
.note{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:12px 16px;color:var(--mute);font-size:15px;margin:22px 0 0}
section.box{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:22px 24px;margin:28px 0 0}
section.box>h2{font-size:13px;text-transform:uppercase;letter-spacing:.08em;color:var(--soft);margin:0 0 14px;font-weight:600}
pre.tree{margin:0;overflow:auto;font:13.5px/1.55 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:#262626}
.md{overflow-wrap:anywhere}
.md h1,.md h2,.md h3,.md h4{line-height:1.25;margin:1.6em 0 .5em;letter-spacing:-.01em}
.md>:first-child{margin-top:0}
.md h1{font-size:26px}.md h2{font-size:21px;border-bottom:1px solid var(--line2);padding-bottom:6px}.md h3{font-size:17px}
.md p,.md ul,.md ol{margin:.7em 0}
.md a{color:#2563eb}
.md code{font:13.5px ui-monospace,SFMono-Regular,Menlo,monospace;background:#f5f5f5;border-radius:5px;padding:2px 5px}
.md pre{background:#f5f5f5;border:1px solid var(--line2);border-radius:10px;padding:14px 16px;overflow:auto}
.md pre code{background:none;padding:0;font-size:13px}
.md table{border-collapse:collapse;display:block;overflow:auto;max-width:100%}
.md th,.md td{border:1px solid var(--line);padding:6px 12px;text-align:left}
.md th{background:#fafafa}
.md img{max-width:100%;height:auto;border-radius:8px}
.md blockquote{margin:1em 0;padding:2px 16px;border-left:3px solid var(--line);color:var(--mute)}
.md hr{border:0;border-top:1px solid var(--line);margin:1.6em 0}
`;

export function overviewHtml(entry) {
  const slug = entry.slug;
  const [accent, tint] = ACCENTS[entry.category] || ACCENTS['learning & archives'];
  const tree = treeLines(path.join(ROOT, 'apps', slug));
  const readme = renderReadme(slug);
  const title = titleOf(slug);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} · experiments</title><meta name="description" content="${esc(shortDesc(entry.description, 200))}">
<meta property="og:image" content="/previews/${slug}.webp"><style>${PAGE_CSS}</style></head><body><div class="wrap">
<a class="back" href="/">← experiments</a>
<h1 class="t">${esc(title)}</h1>
<p class="lead">${esc(sentence(entry.description))}</p>
<div class="meta"><span class="badge" style="color:${accent};background:${tint};border-color:${accent}33">${esc(catLabel(entry.category))}</span><span class="icons">${iconRow(entry.stack, 12)}</span></div>
<a class="btn" href="${GH}/tree/main/apps/${slug}" rel="noopener">View source on GitHub <span aria-hidden="true">↗</span></a>
<section class="box"><h2>Files</h2><pre class="tree">${esc(`apps/${slug}/\n` + tree.join('\n'))}</pre></section>
${readme ? `<section class="box"><h2>README</h2><div class="md">${readme}</div></section>` : ''}
</div></body></html>`;
}

// 1280x720 thumbnail for the grid
export function thumbHtml(entry) {
  const slug = entry.slug;
  const [accent, tint] = ACCENTS[entry.category] || ACCENTS['learning & archives'];
  const top = listDir(path.join(ROOT, 'apps', slug), 11);
  const rows = [];
  for (const e of top) {
    rows.push(`<div class="f ${e.dir ? 'd' : ''}">${e.dir ? '▸' : '·'} ${esc(e.name)}${e.dir ? '/' : ''}</div>`);
  }
  const icons = stackIcons(entry.stack).slice(0, 7).map((i) => iconSvg(i, 34)).join('');
  const dirs = top.filter((e) => e.dir && !e.more).map((e) => e.name);
  const title = titleOf(slug);
  return `<!doctype html><html><head><meta charset="utf-8"><style>${BASE_CSS}
html,body{width:1280px;height:720px;margin:0;overflow:hidden}
body{background:radial-gradient(1100px 600px at 12% -10%,${tint},#fafafa 70%)}
.l{position:absolute;left:84px;top:96px;width:600px}
.badge{display:inline-block;font-size:22px;font-weight:600;color:${accent};background:#fff;border:2px solid ${accent}40;border-radius:999px;padding:6px 22px}
h1{font-size:${title.length > 22 ? 64 : 80}px;line-height:1.02;letter-spacing:-.03em;margin:30px 0 22px;font-weight:700}
p{font-size:28px;line-height:1.4;color:#525252;margin:0;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.ic{position:absolute;left:84px;bottom:84px;display:flex;gap:18px}
.ic .ti{height:36px;min-width:36px;color:#404040}
.ic .ti svg{width:34px;height:34px}
.ic .ti-txt{font-size:18px;height:34px;padding:0 12px;border-radius:9px}
.win{position:absolute;right:72px;top:50%;transform:translateY(-50%);width:470px;min-height:360px;background:#fff;border:2px solid #e5e5e5;border-radius:22px;box-shadow:0 18px 50px -20px rgba(0,0,0,.18);overflow:hidden}
.bar{height:50px;border-bottom:2px solid #eee;display:flex;align-items:center;gap:9px;padding:0 20px}
.bar i{width:13px;height:13px;border-radius:50%;background:#e5e5e5;display:block}
.bar b{font:600 17px ui-monospace,Menlo,monospace;color:#737373;margin-left:10px}
.fl{padding:18px 26px;font:22px/1.62 ui-monospace,SFMono-Regular,Menlo,monospace;color:#404040}
.f.d{color:${accent};font-weight:600}
.dot{position:absolute;left:0;top:50px;bottom:0;width:6px;background:${accent}}
</style></head><body>
<div class="l"><span class="badge">${esc(catLabel(entry.category))}</span><h1>${esc(title)}</h1><p>${esc(shortDesc(entry.description, 150))}</p></div>
<div class="ic">${icons}</div>
<div class="win"><div class="bar"><i></i><i></i><i></i><b>apps/${esc(slug)}</b></div><div class="fl">${rows.join('')}</div></div>
</body></html>`;
}
