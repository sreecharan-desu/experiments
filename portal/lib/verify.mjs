import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
import { listen } from './serve.mjs';

// Runs in the page: is a loader / intro / error banner on screen?
const PROBE = () => {
  const vis = (e) => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 2 && r.height > 2 && s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05; };
  const text = (document.body.innerText || '').trim();
  const loaderText = /\b(connecting to|loading|initiali[sz]ing|please wait|booting)\b/i.test(text.slice(0, 400)) && text.length < 400;
  const spinners = [...document.querySelectorAll('[class*="spinner" i],[class*="loader" i],[class*="loading" i],[role="progressbar"],[aria-busy="true"],svg.animate-spin,.animate-spin')].filter(vis);
  const skeletons = [...document.querySelectorAll('[class*="skeleton" i],.animate-pulse')].filter(vis);
  const errorText = (text.match(/(failed to fetch|something went wrong|application error|unhandled runtime error|cannot read propert|is not defined|404|this page could not be found|network error)/i) || [])[0] || '';
  const visCount = [...document.body.querySelectorAll('img,svg,canvas,video,h1,h2,h3,p,button,a,input')].filter(vis).length;
  return { text, textLen: text.length, loaderText, spinners: spinners.length, skeletons: skeletons.length, errorText, visCount, sig: text.slice(0, 2000) + '|' + document.body.querySelectorAll('*').length };
};

// Wait until intro/loader animations are finished: no loader on screen and the page unchanged for ~1.5 s.
export async function settle(page, { minWait = 2500, maxWait = 15000 } = {}) {
  const t0 = Date.now();
  await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => {});
  await page.waitForTimeout(minWait);
  let last = '', stableSince = Date.now(), p;
  while (Date.now() - t0 < maxWait + minWait) {
    p = await page.evaluate(PROBE);
    const busy = p.loaderText || (p.spinners > 0 && p.textLen < 150);
    if (p.sig !== last || busy) { last = p.sig; stableSince = Date.now(); }
    if (!busy && Date.now() - stableSince > 1500) break;
    await page.waitForTimeout(400);
  }
  return page.evaluate(PROBE);
}

// Render each slug at /<slug> and /<slug>/ in headless chromium; report health + save a settled PNG screenshot.
// opts.minWait: { slug: ms } extra settle time for apps with long intro animations.
export async function verifySlugs(dist, slugs, shotDir, opts = {}) {
  const vj = JSON.parse(fs.readFileSync(path.join(dist, 'vercel.json')));
  fs.mkdirSync(shotDir, { recursive: true });
  const { server, url } = await listen(dist, vj);
  const browser = await chromium.launch();
  const out = {};
  for (const slug of slugs) {
    const res = { slashVariantOk: null };
    for (const variant of ['', '/']) {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
      const page = await ctx.newPage();
      const bad = [], errors = [], consoleErr = [];
      page.on('response', (r) => { const u = new URL(r.url()); if (u.origin === url && r.status() >= 400 && !u.pathname.startsWith('/_vercel/')) bad.push(`${r.status()} ${u.pathname}`); });
      page.on('pageerror', (e) => errors.push(String(e.message || e).slice(0, 200)));
      page.on('console', (m) => { if (m.type() === 'error') consoleErr.push(m.text().slice(0, 200)); });
      try {
        await page.goto(`${url}/${slug}${variant}`, { waitUntil: 'load', timeout: 30000 });
        const info = variant === '' ? await settle(page, { minWait: (opts.minWait && opts.minWait[slug]) || 2000 }) : await settle(page, { minWait: 1200, maxWait: 4000 });
        const own = bad.filter((b) => /\.(js|mjs|css)(\?|$)/.test(b));
        if (variant === '') {
          // preview only: hide transient error banners/toasts caused by the offline backend (the live app is untouched)
          const hide = opts.hide && opts.hide[slug];
          if (hide && hide.length) await page.addStyleTag({ content: `${hide.join(',')}{display:none !important}` });
          await page.screenshot({ path: path.join(shotDir, `${slug}.png`) });
          Object.assign(res, { textLen: info.textLen, text: info.text.slice(0, 300), vis: info.visCount, loader: info.loaderText || (info.spinners > 0 && info.textLen < 150), skeletons: info.skeletons, errorText: info.errorText, bad, errors, consoleErr: consoleErr.slice(0, 5) });
        } else {
          res.slashVariantOk = own.length === 0 && !errors.length && info.visCount >= 3;
        }
      } catch (e) {
        if (variant === '') Object.assign(res, { fatal: String(e.message).slice(0, 200), bad, errors, consoleErr });
        else res.slashVariantOk = false;
      }
      await ctx.close();
    }
    out[slug] = res;
  }
  await browser.close(); server.close();
  return out;
}
