// Screenshots of the built portal (dist/) at desktop and mobile widths -> portal/shots/
import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright';
import { listen } from './lib/serve.mjs'; import { ROOT } from './lib/live.mjs';
const dist = path.join(ROOT, 'dist'), out = path.join(ROOT, 'portal', 'shots'); fs.mkdirSync(out, { recursive: true });
const { server, url } = await listen(dist, JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'))));
const b = await chromium.launch();
for (const [name, w, h] of [['desktop-1440', 1440, 1000], ['mobile-390', 390, 844]]) {
  const p = await (await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: name.startsWith('mobile') ? 2 : 1 })).newPage();
  await p.goto(url + '/'); await p.waitForLoadState('networkidle');
  await p.screenshot({ path: path.join(out, name + '.png') });
  await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } scrollTo(0, 0); });
  await p.waitForLoadState('networkidle'); await p.waitForTimeout(500);
  await p.screenshot({ path: path.join(out, name + '-full.png'), fullPage: true });
}
await b.close(); server.close();
