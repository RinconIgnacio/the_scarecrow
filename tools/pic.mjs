// One picture for assets/tex: node tools/pic.mjs in.jpg name [size=1024] [q=80]
import sharp from 'sharp';
const [src, name, ...o] = process.argv.slice(2), { size = 1024, q = 80 } = Object.fromEntries(o.map(s => s.split('=')));
const i = await sharp(src).resize(+size, +size, { fit: 'inside', withoutEnlargement: true }).webp({ quality: +q }).toFile(new URL(`../assets/tex/${name}.webp`, import.meta.url).pathname); console.log(name, i.width, i.height, i.size >> 10, 'KB');
