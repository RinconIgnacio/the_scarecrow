// The skin of the mill's van in metres, nose to +z, as out/van.bin: build.py lays door frames, rubber and a filler neck on it. node art/station/van.mjs
import { io } from '../../tools/pack.mjs';
import fs from 'node:fs';
const doc = await io.read(new URL('../../assets/models/w-van.glb', import.meta.url).pathname), n = doc.getRoot().listNodes().find(n => n.getMesh()), M = n.getWorldMatrix(), p = n.getMesh().listPrimitives()[0], at = p.getAttribute('POSITION'), P = new Float32Array(at.getCount() * 3), F = new Uint32Array(p.getIndices().getArray());
for (let i = 0; i < at.getCount(); i++) { const [x, y, z] = at.getElement(i, []); for (let k = 0; k < 3; k++) P[i * 3 + k] = M[k] * x + M[4 + k] * y + M[8 + k] * z + M[12 + k]; }
fs.writeFileSync(new URL('./out/van.bin', import.meta.url).pathname, Buffer.concat([Buffer.from(new Uint32Array([at.getCount(), F.length / 3]).buffer), Buffer.from(P.buffer), Buffer.from(F.buffer)])); console.log('van.bin', at.getCount(), 'points', F.length / 3, 'triangles');
