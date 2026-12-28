import fs from 'node:fs'; import path from 'node:path';
import { verifySlugs } from './lib/verify.mjs'; import { WORK } from './lib/live.mjs';
const stage = path.join(WORK, 'stage');
const slugs = process.argv.slice(2).length ? process.argv.slice(2) : fs.readdirSync(stage).filter((f) => fs.statSync(path.join(stage, f)).isDirectory());
const r = await verifySlugs(stage, slugs, path.join(WORK, 'shots'));
fs.writeFileSync(path.join(WORK, 'verify.json'), JSON.stringify(r, null, 1));
for (const [s, v] of Object.entries(r)) console.log(s.padEnd(20), v.fatal ? 'FATAL ' + v.fatal : `text=${v.textLen} vis=${v.vis} bad=${v.bad.length} err=${v.errors.length} cerr=${v.consoleErr.length}`, v.bad.slice(0, 2).join(' '), (v.errors[0] || '').slice(0, 80));
