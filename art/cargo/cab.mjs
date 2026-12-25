// What src/cab.js needs for the last drives, assets/models/n-cab.glb. node art/cargo/cab.mjs
// The one who sleeps in the cargo room, as the mirror shows him: his own head and one arm out of assets/models/him.glb with a quarter of the triangles. His skin stays in the pictures of him.glb, which the game has loaded anyway. And the two hard parts of the passenger's belt.
globalThis.matchMedia = () => ({ matches: false }); globalThis.window ??= globalThis;
import { Document } from '@gltf-transform/core';
import { dequantize, meshopt, prune } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import { io, sharp } from '../../tools/pack.mjs';
import * as T from 'three';
import fs from 'node:fs';
const { Him } = await import('../../src/him.js'), at = f => new URL('../../' + f, import.meta.url).pathname, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), D = Math.PI / 180, say = p => p.toArray().map(v => v.toFixed(3)).join();

// his model as three.js knows it
const src = await io.read(at('assets/models/him.glb')); await src.transform(dequantize()); const root = src.getRoot(), skin = root.listSkins()[0], scene = new T.Group(), made = new Map(), joints = new Set(skin.listJoints());
for (const n of root.listNodes()) { const o = joints.has(n) ? new T.Bone() : new T.Object3D(); o.name = n.getName(); o.position.fromArray(n.getTranslation()); o.quaternion.fromArray(n.getRotation()); o.scale.fromArray(n.getScale()); made.set(n, o); }
for (const [n, o] of made) { const p = n.getParentNode(); (p ? made.get(p) : scene).add(o); }
const bones = skin.listJoints().map(j => made.get(j)), ib = skin.getInverseBindMatrices(), names = bones.map(b => b.name), skeleton = new T.Skeleton(bones, bones.map((_, i) => new T.Matrix4().fromArray(ib.getElement(i, [])))), parts = [];
for (const p of root.listMeshes()[0].listPrimitives()) {
  const g = new T.BufferGeometry(), A = (s, n) => p.getAttribute(s) && g.setAttribute(n, new T.BufferAttribute(Float32Array.from(p.getAttribute(s).getArray()), p.getAttribute(s).getElementSize())); A('POSITION', 'position'); A('NORMAL', 'normal'); A('TEXCOORD_0', 'uv'); A('WEIGHTS_0', 'skinWeight'); A('COLOR_0', 'color'); g.setAttribute('skinIndex', new T.BufferAttribute(Uint16Array.from(p.getAttribute('JOINTS_0').getArray()), 4)); g.setIndex(Array.from(p.getIndices().getArray()));
  const m = new T.SkinnedMesh(g, new T.MeshStandardMaterial({ name: p.getMaterial().getName() })); scene.add(m); m.bind(skeleton, new T.Matrix4()); parts.push(m);
}
const by = n => parts.find(m => m.material.name === n), pose = (n, x) => made.forEach(o => { if (o.name === n) o.rotation.x = x * D; });

/** The triangles of a mesh whose corners all hang most on these bones, where the bones have put them */
function take(name, keep, kind) {
  const m = by(name), g = m.geometry, { position: P, normal: N, uv: U, color: C, skinIndex: J, skinWeight: W } = g.attributes, I = g.index.array, M = new T.Matrix4(), a = V(), b = V(), c = V(), who = [], map = new Map(), o = { P: [], A: [], C: [], I: [], kind }; scene.updateMatrixWorld(true); skeleton.update();
  for (let i = 0; i < P.count; i++) { let most = 0; for (let k = 0; k < 4; k++) if (W.getComponent(i, k) > most) { most = W.getComponent(i, k); who[i] = names[J.getComponent(i, k)]; } }
  const add = i => { if (map.has(i)) return map.get(i); map.set(i, o.P.length / 3); a.set(0, 0, 0); b.set(0, 0, 0); for (let k = 0; k < 4; k++) { const w = W.getComponent(i, k); if (!w) continue; M.fromArray(skeleton.boneMatrices, J.getComponent(i, k) * 16); a.addScaledVector(c.fromBufferAttribute(P, i).applyMatrix4(M), w); b.addScaledVector(c.fromBufferAttribute(N, i).transformDirection(M), w); } o.P.push(...a); o.A.push(...b.normalize(), U ? U.getX(i) : 0, U ? U.getY(i) : 0); o.C.push(...(C ? [C.getX(i), C.getY(i), C.getZ(i)].map(Math.sqrt) : [0, 0, 0])); return map.get(i); };
  for (let i = 0; i < I.length; i += 3) if (keep.test(who[I[i]]) && keep.test(who[I[i + 1]]) && keep.test(who[I[i + 2]])) o.I.push(add(I[i]), add(I[i + 1]), add(I[i + 2])); return o;
}
const each = (o, p, n) => { for (let i = 0; i * 3 < o.P.length; i++) { p(V().fromArray(o.P, i * 3)).toArray(o.P, i * 3); if (n) n(V().fromArray(o.A, i * 5)).toArray(o.A, i * 5); } };

// The head, straight, the mouth a little open. Its middle is where the neck begins, and it is tipped as the hat in the mirror is: HAT and the last V are where the middle of his own hat is in him.glb and in v-cargo.glb, measured on the corners of both
pose('Jaw', 7); const HEAD = /^(Head|Jaw|Brow|Lip|Flap|Hat|Neck|Tongue)/, face = take('skin', HEAD, 22), teeth = take('mouth', HEAD, 23); pose('Jaw', 0);
const HAT = V(.0192, 2.1287, .0135), CROWN = V(0, 2.1287, .02), S = 1.023, tip = new T.Matrix4().makeRotationX(-8.9 * D), turn = tip.clone().multiply(new T.Matrix4().makeRotationY(Math.PI)), over = p => p.sub(CROWN).multiplyScalar(S).applyMatrix4(turn), pivot = over(V(0, 1.875, -.018)), neck = CROWN.clone().sub(HAT).multiplyScalar(S).applyMatrix4(tip).add(V(.0192, -.1736, -.0319)).add(pivot);
for (const o of [face, teeth]) each(o, p => over(p).sub(pivot), n => n.transformDirection(turn));
// the blue of this picture marks the eyes
const orm = root.listTextures().find(t => t.getName() === 'skin-orm'), mark = await sharp(Buffer.from(orm.getImage())).removeAlpha().raw().toBuffer({ resolveWithObject: true }), EYE = V(); { let n = 0; for (let i = 0; i < face.I.length; i += 3) for (let a = 0; a <= 12; a++) for (let b = 0; a + b <= 12; b++) { const w = [a / 12, b / 12, 1 - (a + b) / 12], mix = (l, s, k) => w.reduce((v, q, j) => v + q * l[face.I[i + j] * s + k], 0), x = mix(face.A, 5, 3) * mark.info.width | 0, y = mix(face.A, 5, 4) * mark.info.height | 0; if (mark.data[(y * mark.info.width + x) * 3 + 2] > 128) { n++; EYE.add(V(Math.abs(mix(face.P, 3, 0)), mix(face.P, 3, 1), mix(face.P, 3, 2))); } } EYE.divideScalar(n); } console.log('neck, seen from the hook of the coat', say(neck), 'eyes, seen from the neck', say(EYE));

// The arm that holds the raincoat: he is posed by the game's own class, in the places of the cargo room (see src/cab.js), and the arm hangs from its shoulder
const him = new Him(new T.Scene(), { models: { him: { scene } } }), B = him.b, w = n => V().setFromMatrixPosition(B[n].matrixWorld), q = new T.Quaternion(), run = () => { for (let i = 0; i < 240; i++) him.update(1 / 60); him.g.updateMatrixWorld(true); }, HOOK = V(.08, .40, 2.46);
him.show().at(HOOK.x + .05, HOOK.z - .05, Math.PI).be('stand', 9, true); him.want({ wrap: 0, fold: 1, bend: 0, crane: 0, nod: 0 }, 9); run(); him.at(him.x, him.z, Math.PI, HOOK.y + neck.y + .06 - w('Neck2').y);
const to = V(.705, .345, 2.045); him.hand = { L: { to, k: 1, turn: him.palm(q, 'L', V(.02, -.46, -.88).normalize(), V(0, -1, .10).normalize()) } }; run(); console.log('wrist off by', w('Hand_L').distanceTo(to).toFixed(3), 'm'); const arm = w('Arm_L'), sleeve = take('cloth', /^(Arm|Fore|Twist|Hand)_L/, 21), claw = take('skin', /^(Fore|Twist|Hand|Index\d|Middle\d|Ring\d|Pinky\d|Thumb\d)_L/, 22);
for (const o of [sleeve, claw]) each(o, p => p.sub(arm));

// The coat in v-cargo.glb is one mesh of loose pieces: from which triangle on is it the hat, and which ones are the black core that fills the empty collar while nobody is in it?
const cargo = await io.read(at('assets/models/v-cargo.glb')); await cargo.transform(dequantize()); const PIECES = (() => {
  const p = cargo.getRoot().listNodes().find(n => n.getName() === 'long').getMesh().listPrimitives()[0], P = p.getAttribute('POSITION').getArray(), I = p.getIndices().getArray(), first = new Map(), up = Array.from({ length: P.length / 3 }, (_, i) => { const k = [0, 1, 2].map(a => Math.round(P[i * 3 + a] * 1e4)).join(); return first.get(k) ?? (first.set(k, i), i); }), top = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }; for (let i = 0; i < I.length; i += 3) for (const k of [1, 2]) up[top(I[i])] = top(I[i + k]);
  const all = new Map(); for (let i = 0; i < I.length; i += 3) { const t = top(I[i]), o = all.get(t) ?? all.set(t, { n: 0, from: i / 3, to: 0, high: -9 }).get(t); o.n++; o.to = i / 3 + 1; for (let k = 0; k < 3; k++) o.high = Math.max(o.high, P[I[i + k] * 3 + 1]); }
  const [hat, core] = [...all.values()].filter(o => o.n > 100 && o.n === o.to - o.from || o.n > 400).sort((a, b) => b.high - a.high); console.log('hat', hat, 'core', core); if (core.n !== 122) throw Error('v-cargo.glb has changed: look which piece is the core'); return [hat.from, core.from, core.to];
})();

// The belt: a steel tongue with a black grip, and its buckle on a stalk with a red button. Metres, y is the way out of the buckle, z looks at the driver
const flat = (w, h, r, x = 0, y = 0, S = T.Shape) => { const s = new S(), a = x - w / 2, b = y - h / 2; s.moveTo(a + r, b).lineTo(a + w - r, b).quadraticCurveTo(a + w, b, a + w, b + r).lineTo(a + w, b + h - r).quadraticCurveTo(a + w, b + h, a + w - r, b + h).lineTo(a + r, b + h).quadraticCurveTo(a, b + h, a, b + h - r).lineTo(a, b + r).quadraticCurveTo(a, b, a + r, b); return s; };
const solid = (shape, thick, edge, kind, z = 0) => {
  const g = new T.ExtrudeGeometry(shape, { depth: thick - edge * 2, bevelThickness: edge, bevelSize: edge, bevelOffset: -edge, bevelSegments: 1, curveSegments: 2 }).translate(0, 0, z - thick / 2 + edge), { position: p, normal: n } = g.attributes, o = { P: [], A: [], C: [], I: [], kind }, seen = new Map();
  for (let i = 0; i < p.count; i++) { const c = [p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i)], k = c.map(v => v.toFixed(4)).join(); if (!seen.has(k)) { seen.set(k, seen.size); o.P.push(...c.slice(0, 3)); o.A.push(...c.slice(3), c[0], c[1]); o.C.push(0, 0, 0); } o.I.push(seen.get(k)); } return o;
};
const blade = flat(.021, .040, .003, 0, -.018), grip = flat(.056, .026, .006, 0, .011); blade.holes.push(flat(.010, .009, .001, 0, -.024, T.Path)); grip.holes.push(flat(.048, .005, .001, 0, .012, T.Path));

// Fewer triangles; one mesh for the head and one for the arm, each with the place it turns about
const doc = new Document(), buf = doc.createBuffer(), out = doc.createScene(), acc = (t, a, norm = false) => doc.createAccessor().setType(t).setArray(a).setNormalized(norm).setBuffer(buf);
const write = (name, place, list) => {
  const P = [], N = [], U = [], K = [], I = []; for (const [o, tris, error] of list) { const map = new Map(), [less, off] = !tris ? [o.I, 0] : MeshoptSimplifier.simplifyWithAttributes(Uint32Array.from(o.I), Float32Array.from(o.P), 3, Float32Array.from(o.A), 5, [.3, .3, .3, 1, 1], null, tris * 3, error, []); for (const i of less) { if (!map.has(i)) { map.set(i, P.length / 3); P.push(...o.P.slice(i * 3, i * 3 + 3)); N.push(...o.A.slice(i * 5, i * 5 + 3)); U.push(...o.A.slice(i * 5 + 3, i * 5 + 5).map(v => Math.round((v + 2) / 8 * 65535))); K.push(o.kind, ...o.C.slice(i * 3, i * 3 + 3).map(v => Math.round(v * 255))); } I.push(map.get(i)); } console.log(name, o.kind, o.I.length / 3, '->', less.length / 3, 'triangles, off by', off.toFixed(4)); }
  out.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(doc.createPrimitive().setAttribute('POSITION', acc('VEC3', Float32Array.from(P))).setAttribute('NORMAL', acc('VEC3', Float32Array.from(N))).setAttribute('TEXCOORD_0', acc('VEC2', Uint16Array.from(U), true)).setAttribute('TEXCOORD_1', acc('VEC2', new Uint8Array(P.length / 3 * 2).fill(110), true)).setAttribute('COLOR_0', acc('VEC4', Uint8Array.from(K), true)).setIndices(acc('SCALAR', Uint32Array.from(I))))).setExtras({ place: place.map(v => +v.toFixed(4)) }));
};
write('tongue', [0, 0, 0], [[solid(blade, .0022, .0005, 5)], [solid(grip, .0062, .0012, 2)]]); write('buckle', [0, 0, 0], [[solid(flat(.036, .064, .006, 0, -.032), .021, .003, 5)], [solid(flat(.024, .019, .002, 0, -.016), .006, .001, 23, .0105)], [solid(flat(.021, .26, .003, 0, -.185), .006, .001, 2)]]);
write('face', [...neck, ...EYE, ...PIECES], [[face, 3600, .02], [teeth, 900, .05]]); write('arm', [...arm.clone().sub(HOOK)], [[sleeve, 900, .03], [claw, 1400, .03]]);
await doc.transform(prune({ keepAttributes: true, keepExtras: true }), meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 13, quantizeNormal: 8, quantizeTexcoord: 16, quantizeColor: 8 })); const bytes = await io.writeBinary(doc); fs.writeFileSync(at('assets/models/n-cab.glb'), bytes); console.log('n-cab.glb', (bytes.length / 1024).toFixed(1), 'KB');
