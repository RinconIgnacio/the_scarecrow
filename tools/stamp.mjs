// The page as it goes online: every file's address carries a short sum of its contents. Cloudflare tells browsers to keep scripts, pictures and sound for four hours, so a changed file needs a new address or people play yesterday's game
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';

const sum = b => createHash('sha1').update(b).digest('hex').slice(0, 8), walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.name === '.DS_Store' ? [] : fs.statSync(path.join(d, e.name)).isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
/** root: the game's folder. Gives back { html, css }: index.html and style.css with stamped addresses. */
export function stamp(root) {
  const read = f => fs.readFileSync(path.join(root, f)), assets = Object.fromEntries(walk(path.join(root, 'assets')).map(f => { const n = path.relative(root, f); return [n, sum(read(n))]; }));
  const own = s => s.replace(/assets\/[\w./-]+/g, f => { if (!assets[f]) throw Error(`${f} is not there`); return `${f}?v=${assets[f]}`; }), css = own(read('style.css').toString());
  const code = Object.fromEntries(fs.readdirSync(path.join(root, 'src')).filter(f => f.endsWith('.js')).map(f => [`src/${f}`, `src/${f}?v=${sum(read(`src/${f}`))}`]));
  const html = own(read('index.html').toString()).replace('href="style.css"', `href="style.css?v=${sum(css)}"`).replace(/src="(src\/[\w-]+\.js)"/g, (_, f) => `src="${code[f]}"`)
    .replace(/(<script type="importmap">)(.*?)(<\/script>)/s, (_, a, map, z) => { const m = JSON.parse(map); for (const f in code) m.imports[`./${f}`] = `./${code[f]}`; return `<script>window.stamps = ${JSON.stringify(assets)};</script>\n${a}${JSON.stringify(m)}${z}`; });
  return { html, css };
}
if (process.argv[2]) { const { html, css } = stamp(path.resolve(import.meta.dirname, '..')); fs.writeFileSync(path.join(process.argv[2], 'index.html'), html); fs.writeFileSync(path.join(process.argv[2], 'style.css'), css); }
