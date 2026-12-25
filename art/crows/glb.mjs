// Step 7. The bodies as one small file: node glb.mjs coat
import { Document } from '@gltf-transform/core';
import { dedup, meshopt, weld } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import fs from 'node:fs';
import { io } from '../../tools/pack.mjs'; // not pack() itself: it throws away places in a picture that the file does not carry
const kind = process.argv[2], M = JSON.parse(fs.readFileSync(new URL(`out/${kind}.json`, import.meta.url))), d = new Document(), buf = d.createBuffer(), scene = d.createScene(), a = (t, v) => d.createAccessor().setType(t).setArray(v).setBuffer(buf);
for (const [name, m] of Object.entries(M)) scene.addChild(d.createNode(name).setMesh(d.createMesh(name).addPrimitive(d.createPrimitive().setIndices(a('SCALAR', new Uint16Array(m.f))).setAttribute('POSITION', a('VEC3', new Float32Array(m.p))).setAttribute('NORMAL', a('VEC3', new Float32Array(m.n))).setAttribute('TEXCOORD_0', a('VEC2', new Float32Array(m.uv))).setAttribute('COLOR_0', a('VEC4', new Uint8Array(m.w.map(v => Math.round(v * 255)))).setNormalized(true)))));
await d.transform(dedup(), weld(), meshopt({ encoder: MeshoptEncoder, level: 'medium' })); const bytes = await io.writeBinary(d); fs.writeFileSync(new URL(`../../assets/models/c-${kind}.glb`, import.meta.url), bytes); console.log(`c-${kind}: ${bytes.length >> 10} KB`);
