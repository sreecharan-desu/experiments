import sharp from 'sharp'; import path from 'node:path';
const [out, ...slugs] = process.argv.slice(2);
const dir = path.resolve('.work/shots');
const W = 560, H = 315;
const tiles = await Promise.all(slugs.map(async (s, i) => ({ input: await sharp(path.join(dir, s + '.png')).resize(W, H).toBuffer(), left: (i % 3) * W, top: Math.floor(i / 3) * H })));
const rows = Math.ceil(slugs.length / 3);
await sharp({ create: { width: W * 3, height: H * rows, channels: 3, background: '#888' } }).composite(tiles).png().toFile(out);
