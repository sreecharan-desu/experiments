// stage all successfully built apps into portal/.work/stage and write a vercel.json there (for classification)
import fs from 'node:fs'; import path from 'node:path';
import { makeVercelJson } from './lib/routes.mjs';
import { WORK } from './lib/live.mjs';
const cands = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'candidates.json')));
const stage = path.join(WORK, 'stage'); fs.rmSync(stage, { recursive: true, force: true }); fs.mkdirSync(stage, { recursive: true });
const types = {};
for (const [s, c] of Object.entries(cands)) {
  const o = path.join(WORK, 'out', s);
  if (!fs.existsSync(path.join(o, 'index.html'))) continue;
  fs.cpSync(o, path.join(stage, s), { recursive: true }); types[s] = c.type;
}
fs.writeFileSync(path.join(stage, 'vercel.json'), JSON.stringify(makeVercelJson(stage, types), null, 1));
console.log(Object.keys(types).length, 'staged');
