// The last step for the old woman: node art/folk/pack.mjs
import { pack } from '../../tools/pack.mjs';
console.log(await pack(new URL('out/f-woman.glb', import.meta.url).pathname, 'f-woman', { tex: 2048, q: 80 }));
