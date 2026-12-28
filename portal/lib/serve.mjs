// Static server over a dist dir that emulates Vercel filesystem-first routing + vercel.json rewrites.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif', '.ico': 'image/x-icon', '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.txt': 'text/plain', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm', '.map': 'application/json', '.xml': 'application/xml', '.webmanifest': 'application/manifest+json' };

function srcToRegex(src) {
  // supports literal paths and ":name" / ":name(regex)" segments
  let out = '', i = 0;
  while (i < src.length) {
    if (src[i] === ':') {
      let j = i + 1; while (/\w/.test(src[j] || '')) j++;
      if (src[j] === '(') {
        let depth = 0, k = j;
        for (; k < src.length; k++) { if (src[k] === '(') depth++; else if (src[k] === ')') { depth--; if (!depth) break; } }
        out += '(' + src.slice(j + 1, k) + ')'; i = k + 1;
      } else { out += '([^/]+)'; i = j; }
    } else { out += src[i].replace(/[.*+?^${}|[\]\\]/g, '\\$&'); i++; }
  }
  return new RegExp('^' + out + '/?$');
}

export function createServer(dist, vercelJson) {
  const rules = (vercelJson.rewrites || []).map((r) => ({ re: srcToRegex(r.source), dest: r.destination }));
  const resolveFile = (p) => {
    const f = path.join(dist, p);
    if (!f.startsWith(dist)) return null;
    if (fs.existsSync(f)) {
      const st = fs.statSync(f);
      if (st.isFile()) return f;
      if (st.isDirectory() && fs.existsSync(path.join(f, 'index.html'))) return path.join(f, 'index.html');
    }
    return null;
  };
  return http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    let file = resolveFile(p);
    if (!file) for (const r of rules) if (r.re.test(p)) { file = resolveFile(r.dest); if (file) break; }
    if (!file) { res.writeHead(404, { 'content-type': 'text/plain' }); return res.end('404'); }
    res.writeHead(200, { 'content-type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
}
export function listen(dist, vercelJson, port = 0) {
  return new Promise((r) => { const s = createServer(dist, vercelJson); s.listen(port, '127.0.0.1', () => r({ server: s, url: `http://127.0.0.1:${s.address().port}` })); });
}
