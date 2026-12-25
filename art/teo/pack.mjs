// The last step for Teo: node art/teo/pack.mjs
import { pack } from '../../tools/pack.mjs';
console.log(await pack(new URL('out/t-teo.glb', import.meta.url).pathname, 't-teo', { tex: 2048, q: 78 }));
