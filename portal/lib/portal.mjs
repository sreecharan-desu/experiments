import { BASE_CSS } from './style.mjs';
import { titleOf, shortDesc, catLabel, iconRow, esc } from './meta.mjs';

const CSS = BASE_CSS + `
.wrap{max-width:1160px;margin:0 auto;padding:56px 24px 96px}
header h1{font-size:clamp(34px,5vw,48px);letter-spacing:-.03em;line-height:1.1;margin:0 0 8px;font-weight:600}
header p{margin:0;color:var(--mute);font-size:18px}
.bar{margin:32px 0 16px}
.search{width:100%;max-width:520px;font:inherit;font-size:16px;color:var(--fg);background:#fff;border:1px solid var(--line);border-radius:12px;padding:11px 16px;outline:none;transition:border-color .15s}
.search:focus{border-color:#a3a3a3}
.pills{display:flex;flex-wrap:wrap;gap:8px;margin:16px 0 8px}
.pill{font:inherit;font-size:14px;color:var(--mute);background:#fff;border:1px solid var(--line);border-radius:999px;padding:5px 14px;cursor:pointer;transition:border-color .15s,color .15s}
.pill:hover{color:var(--fg);border-color:#a3a3a3}
.pill[aria-pressed=true]{background:#171717;color:#fff;border-color:#171717}
.pill small{opacity:.65;font-size:12px;margin-left:4px}
.count{color:var(--soft);font-size:14px;margin:12px 0 22px}
.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px}
.card{display:block;background:var(--card);border:1px solid var(--line);border-radius:16px;overflow:hidden;text-decoration:none;color:inherit;transition:transform .18s ease,border-color .18s ease,box-shadow .18s ease}
.card:hover,.card:focus-visible{transform:translateY(-3px);border-color:#a3a3a3;box-shadow:0 12px 28px -16px rgba(0,0,0,.18);outline:none}
.pv{aspect-ratio:16/9;border-bottom:1px solid #eee;background:#f5f5f5;overflow:hidden}
.pv img{display:block;width:100%;height:100%;object-fit:cover;object-position:top}
.body{padding:22px 26px 24px}
.body h2{margin:0;font-size:26px;line-height:1.2;font-weight:600;letter-spacing:-.015em;color:#0a0a0a}
.body h2 span{font-size:20px;color:var(--soft);font-weight:400;margin-left:4px}
.d{margin:8px 0 0;color:#525252;font-size:19px;line-height:1.4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.c{margin:10px 0 0;color:#8a8a8a;font-size:16px}
.st{display:flex;flex-wrap:nowrap;overflow:hidden;gap:14px;align-items:center;margin-top:18px;height:28px}
.empty{display:none;color:var(--soft);padding:40px 0;text-align:center}
footer{margin-top:56px;color:var(--soft);font-size:14px}
footer a{color:var(--mute)}
@media (max-width:760px){.grid{grid-template-columns:1fr;gap:20px}.wrap{padding:36px 16px 72px}.body{padding:18px 20px 20px}.body h2{font-size:23px}.d{font-size:17px}}
`;

const JS = `
(function(){
  var q=document.getElementById('q'),cards=[].slice.call(document.querySelectorAll('.card')),pills=[].slice.call(document.querySelectorAll('.pill')),count=document.getElementById('count'),empty=document.getElementById('empty');
  var st={cat:'',live:false};
  function apply(){
    var t=q.value.trim().toLowerCase(),n=0;
    cards.forEach(function(c){
      var ok=(!st.cat||c.dataset.cat===st.cat)&&(!st.live||c.dataset.kind==='live')&&(!t||c.dataset.q.indexOf(t)>-1);
      c.parentNode.hidden=!ok; if(ok)n++;
    });
    pills.forEach(function(p){
      var k=p.dataset.k,v=p.dataset.v,on=k==='all'?(!st.cat&&!st.live):k==='live'?st.live:st.cat===v;
      p.setAttribute('aria-pressed',on?'true':'false');
    });
    count.textContent='Showing '+n+' of '+cards.length;
    empty.style.display=n?'none':'block';
  }
  pills.forEach(function(p){p.addEventListener('click',function(){
    var k=p.dataset.k;
    if(k==='all'){st.cat='';st.live=false;q.value='';}
    else if(k==='live'){st.live=!st.live;}
    else{st.cat=st.cat===p.dataset.v?'':p.dataset.v;}
    apply();
  });});
  q.addEventListener('input',apply);
  apply();
})();
`;

export function portalHtml(entries) {
  const cats = [...new Set(entries.map((e) => e.category))].sort();
  const live = entries.filter((e) => e.kind === 'live').length;
  const pills = [
    `<button class="pill" data-k="all" aria-pressed="true">All ${entries.length}</button>`,
    `<button class="pill" data-k="live" aria-pressed="false">Live interactive<small>${live}</small></button>`,
    ...cats.map((c) => `<button class="pill" data-k="cat" data-v="${esc(c)}" aria-pressed="false">${esc(catLabel(c))}<small>${entries.filter((e) => e.category === c).length}</small></button>`),
  ].join('');
  const cards = entries.map((e) => {
    const title = titleOf(e.slug);
    const ctx = `${e.kind === 'live' ? 'Live interactive' : 'Project overview'} · ${catLabel(e.category)}`;
    const q = [title, e.slug, e.description, e.stack, e.category].join(' ').toLowerCase();
    return `<li><a class="card" href="/${e.slug}" data-cat="${esc(e.category)}" data-kind="${e.kind}" data-q="${esc(q)}">
<div class="pv"><img src="/previews/${e.slug}.webp" alt="" width="1280" height="720" loading="lazy" decoding="async"></div>
<div class="body"><h2>${esc(title)} <span aria-hidden="true">↗</span></h2><p class="d">${esc(shortDesc(e.description))}</p><p class="c">${esc(ctx)}</p><div class="st">${iconRow(e.stack, 8)}</div></div></a></li>`;
  }).join('\n');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>experiments</title><meta name="description" content="small projects, demos and coursework, collected in one place.">
<style>${CSS}.grid{list-style:none;margin:0;padding:0}.grid li[hidden]{display:none}</style></head><body><div class="wrap">
<header><h1>experiments</h1><p>small projects, demos and coursework, collected in one place.</p></header>
<div class="bar"><input id="q" class="search" type="search" placeholder="Search experiments" aria-label="Search experiments" autocomplete="off"><div class="pills" role="group" aria-label="Filters">${pills}</div><p class="count" id="count" aria-live="polite"></p></div>
<ul class="grid">${cards}</ul><p class="empty" id="empty">Nothing matches.</p>
<footer>Source on <a href="https://github.com/sreecharan-desu/experiments" rel="noopener">GitHub</a></footer>
</div><script>${JS}</script></body></html>`;
}
