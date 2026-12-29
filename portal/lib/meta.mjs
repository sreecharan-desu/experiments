import * as si from 'simple-icons';

// --- titles -----------------------------------------------------------------
const TITLES = {
  'guava': 'Guava (BunkWise)', 'aloe': 'Aloe (Sentinel)', 'mango': 'Mango (Truck Routing)', 'portfolio-v0': 'Portfolio v0',
  '2025-prediction': '2025 Prediction', 'aws-ec2-instance': 'AWS EC2 Instance', 'ci-cd-pipeline': 'CI/CD Pipeline',
  'dsa': 'DSA', 'edge-ai': 'Edge AI', 'eigenh-ai': 'EigenH AI', 'getpgn': 'GetPGN', 'hackx': 'HackX', 'hackx-slides': 'HackX Slides',
  'hho-admin': 'HHO Admin', 'hho-site': 'HHO Site', 'nptel-iot-practice': 'NPTEL IoT Practice', 'trpc-api': 'tRPC API',
  'trpc-playground': 'tRPC Playground', 'schat': 'SChat', 'schat-ws-server': 'SChat WebSocket Server', 'spay': 'SPay',
  'kits': 'Kits', 'youre-invited': "You're Invited", 'nextauthx': 'NextAuthX', 'getpgn-': '', 'odoo-hackathon-2026': 'Odoo Hackathon 2026',
  'redis-crud-cache-demo': 'Redis CRUD Cache Demo', 'internship-pow': 'Internship PoW', 'vinirjichess': 'VinirjiChess',
  'notification-service-synapstore': 'Notification Service (Synapstore)', 'manusmriti-intern-tasks': 'Manusmriti Intern Tasks',
  'echo-ink': 'Echo Ink', 'country-app': 'Country App', 'chroma-post': 'Chroma Post', 'git-seek': 'Git Seek', 'kabuka': 'Kabuka',
  'prewise-requests': 'Prewise Requests', 'switch-incident-desk': 'Switch Incident Desk', 'club-portal-backend': 'Club Portal Backend',
  'getpgn2': '',
};
export function titleOf(slug) {
  if (TITLES[slug]) return TITLES[slug];
  return slug.split('-').map((w) => (w.length ? w[0].toUpperCase() + w.slice(1) : w)).join(' ');
}

export const sentence = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);
export function shortDesc(d, max = 120) {
  let s = sentence((d || '').trim());
  // a sentence ends at . or ! + whitespace, but not after a single-letter abbreviation like "u.s."
  const m = s.match(/^(.+?(?<!(?:^|[\s.])[a-z])[.!])(\s|$)/i);
  if (m && m[1].length >= 30) s = m[1];
  s = s.replace(/\.$/, '');
  if (s.length > max) s = s.slice(0, max - 1).replace(/[\s,;:(-]+\S*$/, '') + '…';
  return s;
}
export const catLabel = (c) => sentence(c);

// --- icons ------------------------------------------------------------------
const SI = (key) => { const i = si['si' + key[0].toUpperCase() + key.slice(1)]; return i ? { title: i.title, path: i.path } : null; };
const custom = {
  aws: { title: 'AWS', path: 'M6.76 10.1c0 .3.03.55.09.72.07.17.15.36.27.56.04.07.06.13.06.2 0 .09-.05.17-.16.26l-.52.35a.4.4 0 0 1-.22.08c-.09 0-.17-.04-.26-.12a2.7 2.7 0 0 1-.31-.41 6.8 6.8 0 0 1-.27-.52c-.69.81-1.55 1.22-2.59 1.22-.74 0-1.32-.21-1.75-.63-.42-.42-.64-.98-.64-1.69 0-.75.27-1.35.8-1.8.54-.45 1.25-.67 2.16-.67.3 0 .6.03.93.07.33.04.66.12 1.01.19V7c0-.67-.14-1.14-.42-1.4-.29-.27-.77-.4-1.46-.4-.31 0-.64.04-.96.11-.33.08-.65.18-.96.3a2.5 2.5 0 0 1-.31.12.6.6 0 0 1-.14.03c-.12 0-.19-.09-.19-.27v-.43c0-.14.02-.24.06-.3a.7.7 0 0 1 .25-.18c.31-.16.68-.3 1.12-.4a5.4 5.4 0 0 1 1.38-.17c1.05 0 1.82.24 2.3.72.48.48.72 1.2.72 2.18v2.87zm-3.57 1.34c.29 0 .59-.05.91-.16.32-.1.6-.3.85-.57.15-.17.26-.36.31-.57.05-.22.09-.48.09-.79v-.38a7.4 7.4 0 0 0-.81-.15 6.6 6.6 0 0 0-.83-.05c-.59 0-1.02.12-1.31.35-.29.23-.43.56-.43 1 0 .41.1.72.32.93.21.22.52.33.9.33zM11.3 12.1c-.16 0-.27-.03-.34-.09-.07-.06-.14-.18-.2-.35L8.9 5.3a1.3 1.3 0 0 1-.09-.36c0-.14.07-.22.21-.22h.87c.17 0 .28.03.34.09.07.06.13.18.19.35l1.58 6.22 1.47-6.22c.05-.18.1-.3.17-.35.07-.06.19-.09.35-.09h.71c.17 0 .28.03.35.09.07.06.13.18.17.35l1.49 6.3 1.63-6.3c.06-.18.12-.3.19-.35.07-.06.18-.09.34-.09h.83c.14 0 .22.07.22.22 0 .04 0 .09-.01.14a1.2 1.2 0 0 1-.07.22l-2.28 6.46c-.06.18-.13.3-.2.35-.07.06-.19.09-.34.09h-.76c-.17 0-.28-.03-.35-.09-.07-.07-.13-.18-.17-.35l-1.46-6.06-1.45 6.05c-.04.18-.1.3-.17.36-.07.06-.19.09-.35.09zM20.1 12.66c-.5 0-1-.06-1.48-.17-.48-.11-.85-.24-1.1-.37-.16-.09-.27-.19-.3-.27a.6.6 0 0 1-.06-.27v-.45c0-.18.07-.27.2-.27.05 0 .1.01.16.03l.2.09c.27.12.56.22.88.28.32.06.64.1.95.1.5 0 .89-.09 1.16-.26.27-.18.42-.42.42-.74 0-.22-.07-.4-.21-.55-.14-.15-.4-.28-.78-.41l-1.12-.35c-.56-.18-.98-.44-1.24-.78a1.8 1.8 0 0 1-.39-1.13c0-.33.07-.62.21-.87.14-.25.33-.47.57-.64.24-.18.51-.31.83-.4.32-.09.65-.13 1-.13.17 0 .35.01.53.04.18.02.35.06.51.09.16.04.31.08.45.13.14.05.25.1.33.16a.7.7 0 0 1 .23.2.5.5 0 0 1 .07.28v.41c0 .18-.07.28-.2.28a.9.9 0 0 1-.34-.1 4.1 4.1 0 0 0-1.73-.35c-.45 0-.8.07-1.05.22-.25.15-.37.38-.37.69 0 .22.08.41.23.56.16.15.45.3.86.43l1.1.35c.55.18.96.42 1.2.74.25.32.37.69.37 1.1 0 .34-.07.65-.2.92-.14.27-.33.51-.57.7-.24.2-.53.34-.87.45-.35.11-.72.16-1.12.16z' },
};
const gen = { title: 'Code', path: 'M9.4 16.6 4.8 12l4.6-4.6L8 6l-6 6 6 6 1.4-1.4zm5.2 0 4.6-4.6-4.6-4.6L16 6l6 6-6 6-1.4-1.4z' };

// ordered: first matching rule wins for a token
const RULES = [
  [/^typescript$|^ts$/, 'typescript'], [/^javascript$|^js$/, 'javascript'],
  [/react native|^expo/, 'expo'], [/^react/, 'react'], [/next-?auth/, null, 'NextAuth'], [/^next/, 'nextdotjs'], [/^vite/, 'vite'],
  [/tailwind/, 'tailwindcss'], [/^node/, 'nodedotjs'], [/^python/, 'python'], [/django/, 'django'], [/express/, 'express'],
  [/^go$|golang/, 'go'], [/^rust/, 'rust'], [/postgres/, 'postgresql'], [/mongo/, 'mongodb'], [/docker/, 'docker'],
  [/^html/, 'html5'], [/prisma/, 'prisma'], [/redis/, 'redis'], [/jupyter/, 'jupyter'], [/c\+\+|g\+\+/, 'cplusplus'],
  [/^shell|bash/, 'gnubash'], [/ubuntu/, 'ubuntu'], [/nestjs/, 'nestjs'], [/fastify/, 'fastify'], [/trpc/, 'trpc'],
  [/socket\.?io/, 'socketdotio'], [/firebase/, 'firebase'], [/leaflet/, 'leaflet'], [/fastapi/, 'fastapi'], [/razorpay/, 'razorpay'],
  [/github actions/, 'githubactions'], [/aws|amazon ec2|ec2/, 'aws'], [/^jwt/, 'jsonwebtokens'], [/^zod/, 'zod'], [/turborepo/, 'turborepo'],
  [/mongoose/, 'mongoose'], [/caddy/, 'caddy'], [/vercel/, 'vercel'], [/neon/, 'neon'], [/recoil/, null, 'Recoil'],
];
const cache = {};
export function iconFor(token) {
  const t = token.toLowerCase().trim();
  for (const [re, key, label] of RULES) {
    if (re.test(t)) {
      if (!key) return { id: 'txt-' + (label || token), title: label || token, text: label || token };
      const ic = custom[key] || SI(key);
      if (ic) return { id: key, title: ic.title === 'Express' ? 'Express' : ic.title, path: ic.path };
      return { id: 'txt-' + token, title: token, text: token };
    }
  }
  return { id: 'txt-' + t, title: token.trim(), text: token.trim() };
}
export function stackIcons(stack) {
  const seen = new Set(), out = [];
  for (const tok of (stack || '').split(',')) {
    if (!tok.trim()) continue;
    const ic = iconFor(tok);
    if (seen.has(ic.id)) continue; seen.add(ic.id); out.push(ic);
  }
  return out;
}
export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export function iconSvg(ic, size = 24) {
  if (ic.path) return `<span class="ti" title="${esc(ic.title)}"><svg viewBox="0 0 24 24" width="${size}" height="${size}" role="img" aria-label="${esc(ic.title)}" fill="currentColor"><title>${esc(ic.title)}</title><path d="${ic.path}"/></svg></span>`;
  return `<span class="ti ti-txt" title="${esc(ic.title)}">${esc(ic.text.length > 14 ? ic.text.slice(0, 13) + '…' : ic.text)}</span>`;
}
export function iconRow(stack, max = 8) {
  const l = stackIcons(stack);
  const shown = l.slice(0, max).map((i) => iconSvg(i)).join('');
  const more = l.length > max ? `<span class="ti ti-txt" title="${esc(l.slice(max).map((i) => i.title).join(', '))}">+${l.length - max}</span>` : '';
  return shown + more;
}
export { gen as genericIcon };
