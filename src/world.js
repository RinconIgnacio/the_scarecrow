// The mill itself: walls, light and weather. Every light in the game is made here, once.
import * as T from 'three';
import { BEAM, BOXES, DOOR, GLASS, NODE, POSTS, ROOM, SPOT, WAYS, roomAt } from './layout.js';
import { breather, dice, phone } from './load.js';
import { LIT, MIST, STARS, PI, Pile, SUN, UP, V, air, baked, card, clamp, lerp, noise, seeds, skin, skins, soft, spark } from './kit.js';

const MOON = V(-.84, .47, .27).normalize(); // over the fence in the west, a little to the south, so the front of the mill gets some of it
const SKINS = ['brick', 'plaster', 'planks', 'boards', 'dark', 'concrete', 'iron', 'rust', 'shutter'];
const RIDGE = 9.7, EAVE = 7, BAY = 3.75, SODIUM = 0xffa354;

const HALL = [[0, 13.3], [-6, 8.5], [6, 8.5], [0, 3.5], [-6, -1.5], [6, -1.5], [0, -6.5], [-6, -11.4], [6, -11.4]];
const LAMPS = [
  ...HALL.map(([x, z], i) => ({ x, z, y: 7.05, drop: 3.1, room: 'hall', on: 'mill', color: SODIUM, power: 62, reach: 11, kind: 'hang', beat: i * 1.7 })),
  { x: 1.2, z: 18.7, y: 2.98, drop: .72, room: 'office', on: 'office', color: 0xffd9a0, power: 15, reach: 10, kind: 'tube', beat: 3 },
  { x: -2.6, z: 21.42, y: 2.72, drop: 0, room: 'yard', on: 'office', color: 0xffb566, power: 5, reach: 9, kind: 'cage', yaw: 0, beat: 5 },
  { x: -16.6, z: -5.88, y: 2.5, drop: 0, room: 'plant', on: 'mill', color: 0xffa868, power: 66, reach: 11, kind: 'cage', yaw: 0, beat: 7 },
  { x: -20.9, z: .2, y: 2.45, drop: 0, room: 'plant', on: 'mill', color: 0xffb478, power: 52, reach: 10, kind: 'cage', yaw: PI / 2, beat: 2 },
  { x: 9, z: 15.88, y: 4.0, drop: 0, room: 'hall', on: 'mill', color: 0xffa85a, power: 9, reach: 9, kind: 'cage', yaw: PI, beat: 9 },
  { x: 15.4, z: -9.9, y: 5.6, drop: 3.3, room: 'loft', on: 'mill', color: 0xffa650, power: 6, reach: 8, kind: 'bulb', beat: 4 },
  { x: 4.13, z: 27.22, y: 1.48, drop: 0, room: 'yard', on: 'torch', color: 0xffc47a, power: 5, reach: 5, kind: 'none', beat: 6 },
];

const BOUNCE = { office: .9, plant: .8, loft: .5 }, HAZE = { office: .03, hall: .052, plant: .05, loft: .05, yard: .03 }; // light the torch throws back, thickness of the air

export class World {
  static needs = { models: ['w-van', 'w-lamp', 'w-tube', 'w-cage', 'w-grass', 'w-straw', 'w-brush'], tex: [...SKINS.flatMap(n => [`w-${n}`, `w-${n}_n`, `w-${n}_r`]), 'w-gravel', 'w-gravel_n', 'w-cloth', 'w-leak'] };

  constructor(renderer, { models, tex }) {
    this.renderer = renderer; this.models = models; this.tex = tex; const scene = this.scene = new T.Scene(); air.uNoise.value = noise();
    scene.fog = this.fog = new T.FogExp2(0x04060a, .06);
    this.storm = .6; this.dawn = 0; this.gloom = .5; this.needle = null; this.level = { mill: 0, office: 0, van: 0, torch: 0 }; this.doors = { front: 0, hall: 0, plant: 0, loft: 0, dock: 0 }; this.night = 0; this.sun = SUN.clone(); this.heat = 4.2; this.parked = true; this.blink = 0; this.blinks = [V(), V(), V(), V()]; /* the night after: clear, with a moon. Where the sun stands, and whether her van is there. Somebody else's hazard lights */ this.bolt = 9; this.boltK = 0;
    this.eye = V(); this.dir = V(); this.zones = {}; for (const k of ['office', 'hall', 'plant', 'loft', 'yard']) { const group = new T.Group(); group.name = 'w-' + k; scene.add(group); this.zones[k] = { group, piles: {} }; }
    this.lights(); this.looks(); this.office_(); this.hall_(); this.plant_(); this.loft_(); this.yard_(); this.doors_(); this.lamps_();
    for (const z of Object.values(this.zones)) for (const [k, p] of Object.entries(z.piles)) { const m = new T.Mesh(p.geometry(), this.look[k]); m.castShadow = m.receiveShadow = true; m.name = k; m.matrixAutoUpdate = false; z.group.add(m); }
    this.air_(); this.bars(); for (const k in this.doors) this.door(k, 0); this.own = new Set(scene.children);
    // Black until reflections() has been round. A skin with nothing to reflect is another shader, and each one takes a while to build
    this.pm = new T.PMREMGenerator(renderer); scene.environment = this.pm.fromScene(new T.Scene(), 0, .1, 9, { size: 128 }).texture;
  }

  // ---- The story's handles ----
  power(k) { this.level.mill = k; }
  office(k) { this.level.office = k; }
  van(k) { this.level.van = k; }
  /** A van drives in: where its lights are. Its nose points north. */
  vanAt(x, z) { this.head.position.set(x, .82, z - 2.6); this.head.target.position.set(x, .1, z - 32); this.head.target.updateMatrixWorld(); air.uVanAt.value.copy(this.head.position); for (const o of this.eyes) o.at.set(x + o.x, .92, z - 2.46); }
  flash(k = 1) { this.bolt = 0; this.boltK = k; this.struck = 0; }
  door(name, k) {
    const d = this.leaf[name]; this.doors[name] = k; const s = DOOR[name];
    if (name === 'loft') d.position.y = k * s.h; else if (name === 'dock') d.position.y = k * (s.h - .12); else d.rotation.y = k * d.userData.swing;
  }

  lights() {
    const torch = this.torch = new T.SpotLight(0xffe2b4, 0, 42, .6, .85, .45); torch.castShadow = !phone; torch.shadow.mapSize.set(1024, 1024); torch.shadow.camera.near = .25; torch.shadow.bias = -.0012; torch.shadow.normalBias = .02; torch.map = this.beam();
    const head = this.head = new T.SpotLight(0xffd9a0, 0, 60, .62, .7, .9); head.position.set(SPOT.van[0], .82, SPOT.van[2] - 2.6); head.target.position.set(SPOT.van[0], .1, 14); air.uVanAt.value.copy(head.position);
    const bolt = this.boltLight = new T.DirectionalLight(0xb9cdff, 0); bolt.castShadow = !phone; bolt.shadow.mapSize.set(2048, 2048); bolt.shadow.autoUpdate = false; bolt.shadow.bias = -.0002; bolt.shadow.normalBias = .03; bolt.shadow.radius = 1;
    this.sky = new T.HemisphereLight(0x5f7fb4, 0x1a1510, .1); this.face = new T.PointLight(0xffd9b0, 0, 4, 1.8);
    this.pool = Array.from({ length: 4 }, () => new T.PointLight(SODIUM, 0, 12, 2)); this.bounce = new T.PointLight(0xffcf98, 0, 11, 1.7); // what the torch falls on throws some of it back
    this.scene.add(torch, torch.target, head, head.target, bolt, bolt.target, this.sky, this.face, ...this.pool, this.bounce);
  }
  beam() { // A cheap torch: hot centre, dark ring, uneven rim
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), f = g.createRadialGradient(128, 128, 4, 128, 128, 126);
    for (const [s, v] of [[0, 255], [.2, 235], [.32, 150], [.44, 172], [.7, 84], [.9, 36], [1, 0]]) f.addColorStop(s, `rgb(${v},${v},${v})`);
    g.fillStyle = f; g.fillRect(0, 0, 256, 256); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
  }

  // What is spilled, worn and flooded where. Red: dirt and shade, green: worn by feet, blue: water.
  paint(r, draw, px = 24) {
    const c = document.createElement('canvas'), w = r.x1 - r.x0, h = r.z1 - r.z0; c.width = w * px; c.height = h * px; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.scale(px, px); g.translate(-r.x0, -r.z0); g.globalCompositeOperation = 'lighter'; g.lineCap = g.lineJoin = 'round';
    const ink = { r: '255,0,0', g: '0,255,0', b: '0,0,255' };
    const blob = (k, x, z, rx, rz = rx, a = 1) => { g.save(); g.translate(x, z); g.scale(rx, rz); const f = g.createRadialGradient(0, 0, 0, 0, 0, 1); f.addColorStop(0, `rgba(${ink[k]},${a})`); f.addColorStop(.5, `rgba(${ink[k]},${a * .7})`); f.addColorStop(1, `rgba(${ink[k]},0)`); g.fillStyle = f; g.fillRect(-1, -1, 2, 2); g.restore(); };
    const line = (k, points, width, a) => { for (let i = 1; i <= 5; i++) { g.strokeStyle = `rgba(${ink[k]},${a / 5})`; g.lineWidth = width * i / 5; g.beginPath(); points.forEach((p, j) => g[j ? 'lineTo' : 'moveTo'](...p)); g.stroke(); } };
    const inside = ([x, z]) => x > r.x0 - 1 && x < r.x1 + 1 && z > r.z0 - 1 && z < r.z1 + 1;
    for (const a in WAYS) for (const b in WAYS[a]) if (a < b && (inside(NODE[a]) || inside(NODE[b]))) line('g', [NODE[a], NODE[b]], 1.5, .62);
    for (const [k, [x, z, w, d]] of Object.entries(BOXES)) if (inside([x, z])) { g.fillStyle = 'rgba(255,0,0,.8)'; g.fillRect(x - w / 2 + .05, z - d / 2 + .05, w - .1, d - .1); blob('r', x, z, w * .85 + .2, d * .85 + .2, .7); }
    draw?.({ blob, line, g }); const t = new T.CanvasTexture(c); t.flipY = false; t.anisotropy = 4; return t;
  }

  looks() {
    const { tex } = this, { office, hall, plant, loft, yard } = ROOM, L = this.look = {}, roll = dice(5), S = (k, o) => L[k] = skin(tex, o);
    this.drips = [[-7.6, 13.2], [3.4, 9.2], [-3.6, 4.6], [8.7, 3.2], [-9.8, .2], [1.8, -3.1], [-6.7, -7.4], [6.2, -6.2], [9.6, -10.6], [-1.4, -11.6], [2.4, 12.7], [-10.9, 6.4], [10.8, 7.2], [-18.4, -2.6], [18.8, -8.8]];
    const hallPaint = this.paint(hall, ({ blob, line }) => {
      for (const [x, z] of this.drips) blob('b', x, z, .7 + roll() * 1.3, .5 + roll() * 1.2, .95);
      for (const z of [-12.1, -8.4, 6.6, 10.4, 14.1]) blob('b', -11.3, z, 1.5, 1.7, .85); for (const z of [2.9, 6.6, 10.4]) blob('b', 11.4, z, 1.2, 1.6, .8); blob('b', 9, 15.4, 2.6, 1.3, .9);
      for (let i = 0; i < 26; i++) blob('r', -11 + roll() * 22, -13 + roll() * 28, .3 + roll() * 1.1, .3 + roll() * .9, .55);
      line('r', [[4.3, 15.6], [3.6, 13.4], [5.2, 11.6], [8.6, 8.6], [10, 3.4], [10.4, -1.4], [11, -5.4], [12, -6.5]], .8, .95); // something heavy was dragged to his door
    });
    const damp = { office: 1.1, hall: 2.6, plant: 1.7, loft: 1.2 };
    S('hallWall', { tex: 'brick', size: 2.3, room: hall, kind: 'WALL', high: RIDGE, damp: damp.hall, run: 1, lime: 1, sat: .62, tint: [.88, .8, .74], limeTint: [.42, .44, .4], bump: 1.25, shift: [1, 0] });
    S('hallFloor', { tex: 'planks', size: 2.1, room: hall, kind: 'FLOOR', high: RIDGE, paint: hallPaint, sat: .5, tint: [1, .88, .76], rough: .92, bump: 2.2, shift: [0, 1] });
    S('roof', { tex: 'iron', size: 2.4, sat: .5, tint: [.55, .55, .58], rough: .9, metal: .3, grime: 1, side: T.DoubleSide, shift: [0, 1] });
    S('steel', { tex: 'rust', size: 1.3, sat: .75, tint: [.5, .42, .37], rough: 1, metal: .4 });
    S('timber', { tex: 'dark', size: 1.8, sat: .8, tint: [.58, .5, .43], bump: 1.5, shift: [1, 0] });
    S('officeWall', { tex: 'plaster', size: 2.4, room: office, kind: 'WALL', damp: damp.office, run: .55, band: 1.18, sat: .8, tint: [.86, .8, .68], bump: 1 });
    S('officeRoof', { tex: 'boards', size: 1.5, room: office, kind: 'WALL', run: .7, sat: .22, tint: [1.15, 1.05, .82], rough: 1.4, bump: 2, shift: [1, 0] });
    S('officeFloor', { tex: 'boards', size: 1.7, room: office, kind: 'FLOOR', sat: .62, tint: [.66, .55, .45], rough: .85, bump: 1.6, shift: [1, 0], paint: this.paint(office, ({ blob }) => { blob('b', -2.6, 20.4, 1.5, .9, .8); blob('b', -2.4, 19.2, .8, .6, .55); blob('r', 4.6, 20.4, 1, 1, .6); blob('r', -4.6, 20.3, 1, 1.4, .6); }, 48) });
    S('trim', { tex: 'dark', size: 1.5, sat: .5, tint: [.62, .56, .46], rough: .8, shift: [1, 0] });
    S('plantWall', { tex: 'brick', size: 2.3, room: plant, kind: 'WALL', damp: damp.plant, run: .8, lime: .9, band: 1.4, sat: .42, tint: [1.15, 1.05, .95], limeTint: [.42, .36, .29], bump: .9, shift: [1, 0] });
    S('plantFloor', { tex: 'concrete', size: 2, room: plant, kind: 'FLOOR', sat: .6, tint: [1.15, 1, .86], rough: 1, paint: this.paint(plant, ({ blob, line }) => { blob('b', -18.4, -2.6, 1.6, 1, .95); blob('b', -14.4, .9, 1.5, 1.1, .85); blob('r', -17, -3.6, 1.8, .9, .95); blob('r', -19.4, .2, 1.4, .8, .9); line('r', [[-17, -4], [-15.6, -2.4], [-13.8, 1.6]], .5, .8); }, 40) });
    S('rust', { tex: 'rust', size: 1.1, sat: .85, tint: [.95, .78, .68], rough: .95, metal: .45 });
    S('loftWall', { tex: 'dark', size: 1.9, room: loft, kind: 'WALL', damp: damp.loft, run: .7, sat: .7, tint: [.6, .5, .43], bump: 1.6, shift: [1, 0] });
    S('loftFloor', { tex: 'planks', size: 2, room: loft, kind: 'FLOOR', sat: .45, tint: [.5, .42, .36], rough: 1, bump: 2, shift: [0, 1], paint: this.paint(loft, ({ blob, line }) => { blob('r', SPOT.roost[0], -6.5, 1.7, 1.5, 1); blob('b', 18.8, -8.8, .9, .8, .7); for (let i = 0; i < 9; i++) blob('r', 13 + roll() * 8, -10.5 + roll() * 8, .7, .6, .6); }, 40) });
    S('gravel', { tex: 'gravel', size: 2.6, room: { ...yard, h: 60 }, kind: 'FLOOR', rained: true, sat: .5, tint: [.78, .72, .66], rough: 1, bump: .7, paint: this.paint(yard, ({ blob, line }) => {
      line('b', [[-.8, 56], [-.8, 46], [-.7, 40], [-.2, 33], [.8, 27], [5, 23.6], [8.4, 21.6]], .7, .75); line('b', [[.8, 56], [.8, 46], [.9, 40], [1.4, 33], [2.6, 28.4], [6.6, 25], [9.8, 22]], .7, .75); // wheel tracks, full of water
      for (let i = 0; i < 46; i++) blob('b', -12 + roll() * 24, 22 + roll() * 33, .4 + roll() * 1.7, .3 + roll() * 1.1, .4 + roll() * .55); blob('b', -2.6, 22.2, 1.6, .9, .85);
      for (let i = 0; i < 20; i++) blob('r', roll() < .5 ? -12.6 : 12.6, 22 + roll() * 34, 1.6, 2, .5); }, 22) });
    S('field', { tex: 'gravel', size: 5, sat: .4, tint: [.2, .17, .14] });
    S('outBrick', { tex: 'brick', size: 2.3, room: { x0: -60, x1: 60, z0: -40, z1: 90, h: 40 }, kind: 'WALL', damp: 2.4, run: 1.2, dry: .75, sat: .6, tint: [.8, .7, .64], bump: .4, shift: [1, 0] });
    S('shutter', { tex: 'shutter', size: 1.6, sat: .5, tint: [.75, .62, .54], rough: .9, metal: .6, bump: 1.4, shift: [1, 0] });
    S('stone', { tex: 'concrete', size: 1.4, sat: .6, tint: [1.3, 1.2, 1.05] });
    this.grain = { hallFloor: 'v', loftFloor: 'v', roof: 'v' };
  }
  at(zone, look) { return this.zones[zone].piles[look] ??= new Pile(this.grain[look]); }

  // The inside of a hole through a wall: its four sides, and a frame of wood on each face.
  jamb(zone, look, d, y0, y1, frame) {
    const p = this.at(zone, look), a = d.along === 'z', [u0, u1, w0, w1] = a ? [d.x0, d.x1, d.z0, d.z1] : [d.z0, d.z1, d.x0, d.x1], ax = a ? 'x' : 'z';
    const side = (at, f) => a ? p.sheet('x', at, f, w0, w1, y0, y1) : p.sheet('z', at, f, w0, w1, y0, y1); side(u0, 1); side(u1, -1);
    const flat = (y, f) => a ? p.sheet('y', y, f, u0, u1, w0, w1) : p.sheet('y', y, f, w0, w1, u0, u1); flat(y1, -1); if (y0 > .01) flat(y0, 1);
    if (!frame) return; const t = this.at(zone, frame), W = .13, D = .05, box = (u, y, su, sy, w) => a ? t.box(u, y, w, su, sy, D) : t.box(w, y, u, D, sy, su);
    for (const w of [w0 - .012, w1 + .012]) { box(u0 - W / 2 + .02, (y0 + y1 + W) / 2, W, y1 - y0 + W, w); box(u1 + W / 2 - .02, (y0 + y1 + W) / 2, W, y1 - y0 + W, w); box((u0 + u1) / 2, y1 + W / 2 - .02, u1 - u0 + W * 2.3, W, w); if (y0 > .01) box((u0 + u1) / 2, y0 - .05, u1 - u0 + W * 2.6, .09, w); }
  }
  // A tall factory window with a round head: brick arch, stone sill, iron bars. The glass is one card, broken in the shader.
  window(zone, look, axis, at, face, mid, y0, y1, w = 2, depth = .28, cols = 4, rise = .34) {
    const a0 = mid - w / 2, a1 = mid + w / 2, p = this.at(zone, look), steel = this.at(zone, 'steel'), stone = this.at(zone, 'stone'), back = at - face * depth, P = (a, y, t = at) => axis === 'x' ? [t, y, a] : [a, y, t], N = axis === 'x' ? [face, 0, 0] : [0, 0, face];
    const arc = a => y1 - rise + rise * Math.sqrt(Math.max(0, 1 - ((a - mid) / (w / 2)) ** 2)), n = 10;
    for (let i = 0; i < n; i++) { const a = a0 + w * i / n, b = a0 + w * (i + 1) / n, ya = arc(a), yb = arc(b); p.quad(P(a, ya), P(b, yb), P(b, y1), P(a, y1), N, [a, ya], [b, yb], [b, y1], [a, y1]); const m = axis === 'x' ? [0, -1, 0] : [0, -1, 0]; p.quad(P(a, ya), P(b, yb), P(b, yb, back), P(a, ya, back), m, [a, 0], [b, 0], [b, depth], [a, depth]); }
    for (const [a, f] of [[a0, 1], [a1, -1]]) p.quad(P(a, y0), P(a, y0, back), P(a, y1 - rise, back), P(a, y1 - rise), axis === 'x' ? [0, 0, f] : [f, 0, 0], [0, y0], [depth, y0], [depth, y1], [0, y1]);
    const q = new T.Quaternion(), about = axis === 'x' ? V(1, 0, 0) : V(0, 0, 1); for (let i = 0; i <= 14; i++) { const t = -1 + 2 * i / 14, a = mid + t * w / 2 * 1.04, y = arc(mid + t * w / 2 * .999) + .1, lean = Math.asin(clamp(t, -.95, .95)) * .75; q.setFromAxisAngle(about, axis === 'x' ? lean : -lean); const [x, yy, z] = P(a, y, at + face * .012); p.box(x, yy, z, axis === 'x' ? .1 : .115, .25, axis === 'x' ? .115 : .1, q); }
    { const [x, y, z] = P(mid, y0 - .06, at - face * (depth / 2 - .06)); stone.box(x, y, z, axis === 'x' ? depth + .14 : w + .24, .13, axis === 'x' ? w + .24 : depth + .14); }
    const g = back + face * .05, bar = (a, y, s, h) => { const [x, yy, z] = P(a, y, g); steel.box(x, yy, z, axis === 'x' ? .05 : s, h, axis === 'x' ? s : .05); }, rows = Math.round((y1 - y0) / (w / cols) / 1.15), rh = (y1 - y0) / rows;
    for (let i = 0; i <= cols; i++) { const a = a0 + w * i / cols, top = i % cols ? arc(a) : y1 - rise; bar(a, (y0 + top) / 2, i === cols / 2 ? .055 : .03, top - y0); }
    for (let j = 0; j < rows; j++) bar(mid, y0 + rh * j, w, j % 3 ? .028 : .055);
    this.panes ??= {}; const pile = this.panes[zone] ??= new Pile(); pile.quad(P(a0, y0, back), P(a1, y0, back), P(a1, y1, back), P(a0, y1, back), N, [mid * 7, 0], [mid * 7 + cols, 0], [mid * 7 + cols, rows], [mid * 7, rows]);
  }

  office_() {
    const r = ROOM.office, wall = this.at('office', 'officeWall'), trim = this.at('office', 'trim'), D = DOOR, W = [18.1, 19.7, 1.15, 2.45];
    wall.sheet('z', r.z0, 1, r.x0, r.x1, 0, r.h, [[GLASS.x0, GLASS.x1, GLASS.y0, GLASS.y1], [D.hall.x0, D.hall.x1, 0, D.hall.h]]); wall.sheet('z', r.z1, -1, r.x0, r.x1, 0, r.h, [[D.front.x0, D.front.x1, 0, D.front.h]]); wall.sheet('x', r.x1, -1, r.z0, r.z1, 0, r.h); wall.sheet('x', r.x0, 1, r.z0, r.z1, 0, r.h, [W]);
    this.at('office', 'officeRoof').sheet('y', r.h, -1, r.x0, r.x1, r.z0, r.z1); this.at('office', 'officeFloor').sheet('y', 0, 1, r.x0, r.x1, r.z0, r.z1);
    this.window('office', 'officeWall', 'x', r.x0, 1, 18.9, W[2], W[3], 1.6, .24, 4, .001);
    this.jamb('office', 'trim', { x0: GLASS.x0, x1: GLASS.x1, z0: 16, z1: 16.3, along: 'z' }, GLASS.y0, GLASS.y1, 'trim'); this.jamb('office', 'trim', D.hall, 0, D.hall.h, 'trim'); this.jamb('office', 'trim', D.front, 0, D.front.h, 'trim');
    for (const y of [.09, 2.42]) { const h = y < 1 ? .18 : .07, t = y < 1 ? .03 : .045, gap = y < 1 ? [[3.6, 5]] : []; // skirting and picture rail
      const run = (x0, x1, z) => { if (x1 - x0 > .05) trim.box((x0 + x1) / 2, y, z, x1 - x0, h, t); }; if (y < 1) { run(-5, 3.6, r.z0 + t / 2); run(-5, -3.32, r.z1 - t / 2); run(-1.88, 5, r.z1 - t / 2); } else { run(-5, 3.55, r.z0 + t / 2 + .03); run(-5, -3.35, r.z1 - t / 2); run(-1.85, 5, r.z1 - t / 2); }
      trim.box(r.x0 + t / 2, y, 18.65, t, h, 4.7); trim.box(r.x1 - t / 2, y, 18.65, t, h, 4.7); }
    for (const x of [-3.4, 0, 3.4]) trim.box(x, r.h - .1, 18.65, .2, .22, 4.7);
    // Bare wire along the ceiling to the lamp and down to a switch
    const steel = this.at('office', 'steel'); steel.pipe([[1.2, 2.96, 18.7], [1.2, 2.96, 20.96], [-1.72, 2.96, 20.96], [-1.72, 1.45, 20.96]], .011, false, .05, 5); trim.box(-1.72, 1.4, 20.97, .09, .13, .05);
    const page = new T.Mesh(new T.PlaneGeometry(.34, .5), new T.MeshStandardMaterial({ map: this.calendar(), roughness: .95 })); page.position.set(-1.35, 1.72, r.z0 + .012); page.rotation.set(.02, 0, -.03); page.receiveShadow = true; this.zones.office.group.add(page);
  }
  calendar() { // the last month anybody turned the page
    const c = document.createElement('canvas'); c.width = 340; c.height = 500; const g = c.getContext('2d'), roll = dice(9); g.fillStyle = '#b8a883'; g.fillRect(0, 0, 340, 500);
    let f = g.createLinearGradient(0, 16, 0, 220); f.addColorStop(0, '#6d8088'); f.addColorStop(.6, '#c9a468'); f.addColorStop(.62, '#8a6a30'); f.addColorStop(1, '#5d4a22'); g.fillStyle = f; g.fillRect(16, 16, 308, 204);
    g.fillStyle = '#2c2418'; g.fillRect(228, 92, 5, 74); g.fillRect(206, 108, 50, 5); g.fillRect(222, 78, 17, 14); g.fillRect(214, 88, 33, 4); // a field, and what stands in it
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${90 + roll() * 80 | 0},${66 + roll() * 50 | 0},20,.6)`; g.fillRect(16 + roll() * 306, 146 + roll() * 70, 2, 4 + roll() * 6); }
    g.fillStyle = '#3a1410'; g.font = '700 32px Georgia, serif'; g.textAlign = 'center'; g.fillText('OCTOBER 1996', 170, 262); g.font = '20px Georgia, serif'; g.fillStyle = '#2b241a';
    for (let d = 1; d <= 31; d++) { const i = d + 1, x = 40 + i % 7 * 43, y = 304 + (i / 7 | 0) * 38; g.fillText(d, x, y); if (d < 24) { g.strokeStyle = 'rgba(90,20,14,.75)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 12, y - 16); g.lineTo(x + 12, y + 3); g.moveTo(x + 12, y - 16); g.lineTo(x - 11, y + 2); g.stroke(); } }
    f = g.createRadialGradient(300, 480, 10, 300, 480, 260); f.addColorStop(0, 'rgba(50,34,14,.75)'); f.addColorStop(.7, 'rgba(70,50,20,.35)'); f.addColorStop(.74, 'rgba(50,34,14,.5)'); f.addColorStop(.76, 'rgba(0,0,0,0)'); g.fillStyle = f; g.fillRect(0, 0, 340, 500);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
  }

  hall_() {
    const r = ROOM.hall, D = DOOR, wall = this.at('hall', 'hallWall'), steel = this.at('hall', 'steel'), stone = this.at('hall', 'stone'), timber = this.at('hall', 'timber'), roof = this.at('hall', 'roof'), roll = dice(31);
    const bays = Array.from({ length: 8 }, (_, i) => r.z0 + BAY * (i + .5)), west = [], east = [], top = 6.45;
    for (const z of bays) { const low = z > -7 && z < 4 ? 4.15 : 2.6; west.push([z - 1, z + 1, low, top]); if (z < -11.2 || z > -2) east.push([z - 1, z + 1, 2.6, top]); }
    wall.sheet('x', r.x0, 1, r.z0, r.z1, 0, EAVE, [...west, [D.plant.z0, D.plant.z1, 0, D.plant.h]]); wall.sheet('x', r.x1, -1, r.z0, r.z1, 0, EAVE, [...east, [D.loft.z0, D.loft.z1, 0, D.loft.h]]);
    for (const [a, b, lo, hi] of west) this.window('hall', 'hallWall', 'x', r.x0, 1, (a + b) / 2, lo, hi); for (const [a, b, lo, hi] of east) this.window('hall', 'hallWall', 'x', r.x1, -1, (a + b) / 2, lo, hi);
    for (const z of [-8.375, -4.625]) this.blind('hall', 'hallWall', r.x1, -1, z, 3.6, top); // bricked up when his room was built
    wall.sheet('z', r.z1, -1, r.x0, r.x1, 0, EAVE, [[D.hall.x0, D.hall.x1, 0, D.hall.h], [D.dock.x0, D.dock.x1, 0, D.dock.h], [GLASS.x0, GLASS.x1, GLASS.y0, GLASS.y1]]); wall.sheet('z', r.z0, 1, r.x0, r.x1, 0, EAVE, [[-1.1, 1.1, 2.4, 6.6], [-6.1, -3.9, 2.4, 6.2], [3.9, 6.1, 2.4, 6.2]]);
    this.window('hall', 'hallWall', 'z', r.z0, 1, 0, 2.4, 6.6, 2.2); for (const x of [-5, 5]) this.window('hall', 'hallWall', 'z', r.z0, 1, x, 2.4, 6.2, 2.2);
    for (const [z, f] of [[r.z0, 1], [r.z1, -1]]) wall.quad([-12, EAVE, z], [12, EAVE, z], [0, RIDGE, z], [0, RIDGE, z], [0, 0, f], [-12, EAVE], [12, EAVE], [0, RIDGE], [0, RIDGE]);
    this.jamb('hall', 'stone', D.plant, 0, D.plant.h, 'timber'); this.jamb('hall', 'timber', D.loft, 0, D.loft.h, 'timber'); this.jamb('hall', 'stone', D.dock, 0, D.dock.h); 
    for (const x of [D.dock.x0 - .09, D.dock.x1 + .09]) steel.box(x, 1.7, 15.95, .16, 3.4, .12); steel.box(9, 3.42, 15.8, 4.1, .46, .42); // the shutter's rails and its drum
    this.at('hall', 'hallFloor').sheet('y', 0, 1, r.x0, r.x1, r.z0, r.z1);
    // Piers between the windows, a plinth all round
    const lines = Array.from({ length: 9 }, (_, i) => r.z0 + BAY * i), clear = (x, z, a, b) => [D.plant, D.loft].every(d => Math.abs((d.x0 + d.x1) / 2 - x) > 1 || b < d.z0 - .15 || a > d.z1 + .15);
    for (const z of lines.slice(1, -1)) for (const s of [-1, 1]) if (clear(s * 12, z, z - .3, z + .3)) { wall.box(s * 11.9, 3.35, z, .2, 6.7, .56); stone.box(s * 11.86, 6.78, z, .34, .2, .74); stone.box(s * 11.87, .2, z, .26, .4, .66); } else stone.box(s * 11.86, 6.78, z, .34, .2, .74);
    for (const s of [-1, 1]) for (let z = r.z0; z < r.z1; z += .75) if (clear(s * 12, z, z, z + .75)) stone.box(s * 11.97, .14, z + .375, .07, .28, .746);
    for (let x = -12; x < 12; x += .75) { stone.box(x + .375, .14, r.z0 + .03, .746, .28, .07); const a = x, b = x + .75; if ([D.hall, D.dock].every(d => b < d.x0 - .1 || a > d.x1 + .1)) stone.box(x + .375, .14, r.z1 - .03, .746, .28, .07); }
    // Iron trusses, purlins and the sheets on top, some of them gone
    const S = s => { const k = Math.abs(s) / 12; return EAVE + .1 + (RIDGE - EAVE - .1) * (1 - k); };
    for (const z of lines.slice(1, -1)) {
      for (const dz of [-.05, .05]) { steel.bar([-12, EAVE, z + dz], [12, EAVE, z + dz], .035, .13); for (const s of [-1, 1]) steel.bar([s * 12, EAVE + .05, z + dz], [0, RIDGE - .06, z + dz], .035, .15); }
      const N = 5; for (const s of [-1, 1]) for (let i = 0; i < N; i++) { const x = s * 12 * i / N, x1 = s * 12 * (i + 1) / N; steel.bar([x, EAVE, z], [x, S(x) - .12, z], .05, .05); if (i < N - 1) steel.bar([x1, S(x1) - .12, z], [x, EAVE, z], .045, .045); if (i) steel.box(x, EAVE, z, .3, .26, .13); }
    }
    for (const s of [-1, 1]) for (let i = 0; i <= 8; i++) { const x = s * Math.max(.12, 12 * i / 8); steel.bar([x, S(x) + .03, r.z0], [x, S(x) + .03, r.z1], .07, .12); }
    this.gaps = [[-9.6, 11.4, 1.1, 1.6], [6.3, 6.9, .8, 2.2], [-4.4, 3.9, 1.3, .9], [8.4, -7.6, 1, 1.9], [-7.2, -8, .9, 1.5], [2.7, -11, 1.2, .8], [3.4, 12.2, .7, 1.3]];
    const slope = Math.hypot(12, RIDGE - EAVE);
    for (const s of [-1, 1]) { // each side: strips of sheet, laid a little crooked
      const n = [s * (RIDGE - EAVE) / slope, 12 / slope, 0], Q = (x, z) => [x, RIDGE + .12 - (RIDGE - EAVE) * Math.abs(x) / 12, z], holes = this.gaps.filter(g => Math.sign(g[0]) === s).map(([x, z, w, d]) => [Math.abs(x) - w / 2, Math.abs(x) + w / 2, z - d / 2, z + d / 2]);
      const xs = [0, 12.4], zs = [r.z0 - .4, r.z1 + .4]; for (const h of holes) { xs.push(h[0], h[1]); zs.push(h[2], h[3]); } xs.sort((a, b) => a - b); zs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < zs.length; j++) { const a = xs[i], b = xs[i + 1], c = zs[j], d = zs[j + 1]; if (b - a < 1e-4 || d - c < 1e-4 || holes.some(h => (a + b) / 2 > h[0] && (a + b) / 2 < h[1] && (c + d) / 2 > h[2] && (c + d) / 2 < h[3])) continue; roof.quad(Q(s * a, c), Q(s * b, c), Q(s * b, d), Q(s * a, d), n, [c, a], [c, b], [d, b], [d, a]); }
      for (const h of holes) { const q = new T.Quaternion().setFromEuler(new T.Euler(roll() * .2 - .1, roll() * .4, -s * (.22 + .5))); const [x, y, z] = Q(s * h[1], (h[2] + h[3]) / 2); roof.box(x - s * .25, y - .32, z, .9, .012, (h[3] - h[2]) * .8, q); } // a sheet hanging by its last nail
    }
    // A rainwater pipe that no longer reaches the ground, conduit to the button, chains nobody took down
    const rust = this.at('hall', 'rust'); rust.pipe([[-11.7, 6.9, 5.1], [-11.7, 3.1, 5.1], [-11.5, 2.7, 5.1]], .06, true); rust.pipe([[11.72, 6.9, 12.6], [11.72, .3, 12.6]], .06, true); rust.pipe([[-11.8, 3.75, -13.8], [-11.8, 3.75, 15.8]], .045); rust.pipe([[6.45, 1.7, 15.94], [6.45, 3.9, 15.94], [-11.8, 3.9, 15.94]], .022, false, .08, 6); rust.pipe([[8.86, 4.06, 15.94], [6.45, 4.06, 15.94], [6.45, 3.8, 15.94]], .018, false, .08, 6);
    for (const [x, z, l] of [[-2.8, 8.5, 2.6], [8.2, .9, 3.3], [-8.7, -5.2, 2.2], [3.2, -8.9, 3]]) for (let i = 0; i < l / .075; i++) { const q = new T.Quaternion().setFromAxisAngle(UP, i % 2 ? PI / 2 : 0).multiply(new T.Quaternion().setFromAxisAngle(V(1, 0, 0), .1)); rust.add(new T.TorusGeometry(.036, .009, 4, 7).scale(.7, 1.25, 1), new T.Matrix4().compose(V(x, EAVE - .1 - i * .075, z), q, V(1, 1, 1)), .2, .1); }
    this.stains('hall', [['x', -12, 1, 5.1, 2.9, 1.7, 2.9], ['x', 12, -1, 12.6, 3.4, 1.6, 3.2], ['x', -12, 1, -12.1, 2.55, 2.1, 2.5], ['x', -12, 1, 10.4, 2.55, 1.5, 2.3], ['x', 12, -1, 6.6, 2.55, 2.2, 2.5], ['x', 12, -1, -.9, 2.55, 1.4, 2.2], ['x', 12, -1, -10, 4.6, 2.2, 4], ['z', -14, 1, -2.4, 5.4, 2.4, 4.8], ['z', -14, 1, 8.6, 6, 2.6, 5], ['z', 16, -1, -5.6, 5.6, 2.4, 4.6], ['z', 16, -1, 6, 6, 1.8, 3.4], ['z', 16, -1, -1.6, 4, 1.4, 3.6]]);
    // Bricks, slates and plaster that came down, along the walls where nobody walks
    const junk = this.at('hall', 'hallWall'), q = new T.Quaternion(); for (let i = 0; i < 230; i++) { const s = roll() < .5 ? -1 : 1, heap = [[-11.4, 14.6], [-11.3, -12.6], [11.3, 2.6], [-11.5, 10.2], [11.4, -13], [-5, -13.3], [3, -13.4]][i % 7], x = clamp(heap[0] + (roll() + roll() - 1) * 1.1, -11.85, 11.85), z = clamp(heap[1] + (roll() + roll() - 1) * 1.5, -13.85, 15.8), h = Math.max(0, .3 - Math.hypot(x - heap[0], z - heap[1]) * .3); q.setFromEuler(new T.Euler(roll() * h * 3, roll() * 6.3, roll() * h * 3)); const b = .4 + roll() * .6; junk.box(x, .03 + roll() * h, z, .22 * b, .07, .11 * (b + .2), q); }
    for (let i = 0; i < 40; i++) { const at = r.z0 + .6 + roll() * 28.6; if (Math.abs(at + 1.5) < 1.8 || Math.abs(at + 6.5) < 2) continue; q.setFromEuler(new T.Euler(0, roll() < .7 ? (roll() - .5) * .5 : roll() * 3, (roll() - .5) * .04)); const s = roll() < .5 ? -1 : 1; timber.box(s * (10.4 + roll() * 1.3), .02 + roll() * .03, at, .1 + roll() * .08, .025, .5 + roll() * 1.3, q); }
    this.rags('hall', 34, i => { const z = lines[1 + i % 7] + .08, x = (roll() - .5) * 19; return { x, z, y: EAVE - .05, l: 1 + roll() * 2, w: .12 + roll() * roll() * .9, a: (roll() - .5) * .8 }; });
  }
  // Rust and lime that ran down the wall: [axis, stands at, looks to, middle, top, width, height]
  stains(zone, list) {
    const p = new Pile(), m = this.stain ??= new T.MeshStandardMaterial({ map: this.tex['w-leak'], transparent: true, depthWrite: false, color: 0x6e5a48, roughness: .85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    for (const [ax, at, f, mid, top, w, h] of list) { const P = (a, y) => ax === 'x' ? [at + f * .006, y, a] : [a, y, at + f * .006]; p.quad(P(mid - w / 2, top - h), P(mid + w / 2, top - h), P(mid + w / 2, top), P(mid - w / 2, top), ax === 'x' ? [f, 0, 0] : [0, 0, f], [0, 0], [1, 0], [1, 1], [0, 1]); }
    const o = new T.Mesh(p.geometry(), m); o.receiveShadow = true; this.zones[zone].group.add(o);
  }
  // A window hole filled in with rough brick
  blind(zone, look, x, face, mid, y0, y1) { const p = this.at(zone, look); for (let i = 0; i <= 14; i++) { const t = -1 + i / 7, q = new T.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.asin(clamp(t, -.95, .95)) * .75); p.box(x + face * .015, y1 - .34 + .34 * Math.sqrt(Math.max(0, 1 - t * t)) + .1, mid + t * 1.04, .1, .25, .115, q); } this.at(zone, 'stone').box(x + face * .03, y0 - .06, mid, .16, .13, 2.24); }

  plant_() {
    const r = ROOM.plant, D = DOOR.plant, wall = this.at('plant', 'plantWall'), rust = this.at('plant', 'rust'), steel = this.at('plant', 'steel'), stone = this.at('plant', 'stone');
    wall.sheet('x', r.x1, -1, r.z0, r.z1, 0, r.h, [[D.z0, D.z1, 0, D.h]]); wall.sheet('x', r.x0, 1, r.z0, r.z1, 0, r.h); wall.sheet('z', r.z0, 1, r.x0, r.x1, 0, r.h); wall.sheet('z', r.z1, -1, r.x0, r.x1, 0, r.h); wall.sheet('y', r.h, -1, r.x0, r.x1, r.z0, r.z1); this.at('plant', 'plantFloor').sheet('y', 0, 1, r.x0, r.x1, r.z0, r.z1);
    for (const x of [-14.5, -16.7, -18.9]) { steel.box(x, 3.33, -1.5, .16, .03, 9); steel.box(x, 3.45, -1.5, .03, .24, 9); }
    for (const [x, z] of [[-12.36, -5.94], [-12.36, 2.94], [-20.94, -5.94], [-20.94, 2.94]]) wall.box(x, 1.8, z, .5, 3.6, .5);
    stone.box(-19.2, .06, 1.7, 2.5, .12, 2.1); stone.box(-17, .06, -4.7, 2.7, .12, 1.6);
    // Steam and water: from the boiler along the ceiling, down the walls
    rust.pipe([[-19.2, 2.7, 1.7], [-19.2, 3.05, 1.7], [-19.2, 3.05, -2.8], [-13, 3.05, -2.8], [-13, 3.05, 2.6], [-13, .2, 2.6]], .11, true); rust.pipe([[-20.75, 0, -4.2], [-20.75, 2.75, -4.2], [-20.75, 2.75, 2.7], [-14.6, 2.75, 2.7], [-14.6, 0, 2.7]], .075, true); rust.pipe([[-20.8, 0, -4.6], [-20.8, 3.2, -4.6], [-12.9, 3.2, -4.6], [-12.9, 3.2, -5.75], [-12.9, 0, -5.75]], .06, true); rust.pipe([[-15.6, 0, -5.8], [-15.6, 3.6, -5.8]], .09, true); rust.pipe([[-15.25, 0, -5.8], [-15.25, 1.5, -5.8], [-13.6, 1.5, -5.8], [-13.6, 0, -5.8]], .05, true); rust.pipe([[-17.2, 3.6, 2.75], [-17.2, 1.1, 2.75], [-18, 1.1, 2.75]], .07, true);
    rust.pipe([[-20.94, 1.95, -1.5], [-20.94, 3.5, -1.5], [-12.4, 3.5, -1.5]], .025, false, .08, 6); rust.pipe([[-20.94, 1.95, -1.36], [-20.94, 3.42, -1.36], [-20.94, 3.42, .2], [-20.94, 2.7, .2]], .016, false, .06, 6);
    for (const [x, y, z, a] of [[-15.6, 1.35, -5.8, 0], [-14.6, 1.5, 2.7, PI], [-13, 1.7, 2.6, PI]]) { const m = new T.Matrix4().compose(V(x, y, z + (a ? -.2 : .2)), new T.Quaternion(), V(1, 1, 1)); rust.add(new T.TorusGeometry(.13, .017, 6, 18), m, .8, .1); for (let k = 0; k < 3; k++) steel.box(x, y, z + (a ? -.2 : .2), .25, .02, .014, new T.Quaternion().setFromAxisAngle(V(0, 0, 1), k * PI / 3)); steel.bar([x, y, z], [x, y, z + (a ? -.21 : .21)], .025); }
    for (let i = 0; i < 9; i++) steel.box(-15.4 + .02, .012, -2.25 + i * .19, 1.9, .02, .03); steel.box(-15.4, .012, -2.35, 1.98, .024, .04); steel.box(-15.4, .012, -.62, 1.98, .024, .04); // a floor grating
    this.stains('plant', [['x', -21, 1, -2.9, 3.4, 1.7, 3.1], ['z', -6, 1, -18.8, 3.3, 2, 3], ['z', 3, -1, -15.9, 2.7, 1.5, 2.5], ['x', -12.3, -1, -4, 3.3, 1.8, 3], ['x', -12.3, -1, 1.2, 3.2, 1.6, 2.9]]);
  }

  loft_() {
    const r = ROOM.loft, D = DOOR.loft, wall = this.at('loft', 'loftWall'), timber = this.at('loft', 'timber'), roll = dice(77), W = [-8, -5, 2.9, 5.95];
    wall.sheet('x', r.x0, 1, r.z0, r.z1, 0, r.h, [[D.z0, D.z1, 0, D.h]]); wall.sheet('x', r.x1, -1, r.z0, r.z1, 0, r.h, [W]); wall.sheet('z', r.z0, 1, r.x0, r.x1, 0, r.h); wall.sheet('z', r.z1, -1, r.x0, r.x1, 0, r.h); wall.sheet('y', r.h, -1, r.x0, r.x1, r.z0, r.z1); this.at('loft', 'loftFloor').sheet('y', 0, 1, r.x0, r.x1, r.z0, r.z1);
    wall.sheet('x', r.x1 + .22, -1, r.z0 - 1, r.z1 + 1, -1, 8, [W]); wall.sheet('z', r.z0 - .15, 1, r.x0, r.x1 + .4, -1, 8); // an outer skin, so no lightning gets in at the seams
    this.window('loft', 'loftWall', 'x', r.x1, -1, -6.5, W[2], W[3], 3, .2, 5, .001);
    // Posts, ties and the beam he sleeps on
    for (const x of [12.42, 16.7, 20.88]) for (const z of [r.z0 + .12, r.z1 - .12]) timber.box(x, 3.2, z, .24, 6.4, .24);
    for (const x of [14.3, 16.7, SPOT.roost[0]]) timber.box(x, BEAM, -6.5, x === SPOT.roost[0] ? .27 : .2, x === SPOT.roost[0] ? .27 : .22, 9);
    for (const z of [-10.86, -8.7, -4.3, -2.14]) timber.box(16.65, BEAM + .25, z, 8.7, .2, .16); for (const s of [-1, 1]) timber.bar([16.7, BEAM - 1.1, -6.5 + s * 4.35], [16.7, BEAM - .1, -6.5 + s * 3.2], .13, .13);
    for (let x = 12.9; x < 21; x += .85) timber.box(x, 6.28, -6.5, .09, .2, 9);
    for (const y of [.12, 2.55]) { timber.box(16.65, y, r.z0 + .05, 8.7, .2, .08); timber.box(16.65, y, r.z1 - .05, 8.7, .2, .08); } timber.box(20.95, .12, -6.5, .08, .2, 9); timber.box(20.95, 2.6, -6.5, .1, .14, 9);
    for (const y of [2.84, 6.02]) timber.box(20.95, y, -6.5, .14, .16, 3.4); for (const z of [-8.07, -4.93]) timber.box(20.95, 4.43, z, .14, 3.2, .14);
    // Deep grooves where his claws have held on for thirty years
    const claw = this.claws = this.at('loft', 'raw'); this.look.raw = skin(this.tex, { tex: 'dark', size: .5, sat: 1.1, tint: [.85, .55, .36], rough: 1, shift: [1, 0] });
    const dark = this.at('loft', 'pit'); this.look.pit = new T.MeshStandardMaterial({ color: 0x050302, roughness: 1 });
    this.look.raw.side = this.look.pit.side = T.DoubleSide;
    // One claw: a point high on the side, widest over the edge, running out to a point underneath. Raw wood shows round the cut
    const cut = (side, z, lean, up, under, w) => { const f = SPOT.roost[0] + side * .135, wob = roll() * 6; for (const [p, k, o] of [[claw, 1.55, .0012], [dark, 1, .0024]]) {
      const run = (at, n, thin) => { for (let i = 0; i < 6; i++) { const t = [i / 6, (i + 1) / 6], h = t.map(v => w * k * .5 * thin(v)), [a, b, c, d] = [at(t[0], -h[0]), at(t[1], -h[1]), at(t[1], h[1]), at(t[0], h[0])]; p.quad(a, b, c, d, n, [0, t[0]], [0, t[1]], [.05, t[1]], [.05, t[0]]); } };
      const bend = v => Math.sin(v * 5 + wob) * .004; run((t, h) => [f + side * o, BEAM - .1355 + up * (1 - t), z + lean * (1 - t) + bend(1 - t) + h], [side, 0, 0], t => t ** .6); run((t, h) => [f - side * under * t, BEAM - .135 - o, z - lean * .6 * t + bend(t) - bend(0) * t + h], [0, -1, 0], t => (1 - t) ** .6); } };
    for (let g = 0; g < 26; g++) { const side = g % 2 ? 1 : -1, z = -7.55 + (g >> 1) * .165 + roll() * .07, lean = (roll() - .5) * .1, deep = .6 + roll() * .4, n = g % 5 ? 4 : 3; for (let i = 0; i < n; i++) cut(side, z + i * .031 + roll() * .006, lean, (.13 + roll() * .12) * deep, (.07 + roll() * .13) * deep, .012 + roll() * .009); }
    this.rags('loft', 330, () => { const edge = roll() < .55, x = edge ? (roll() < .5 ? 12.5 + roll() * 1.2 : 19.6 + roll() * 1.2) : 12.8 + roll() * 7.8, z = edge ? -10.8 + roll() * 8.6 : roll() < .5 ? -10.85 + roll() * 2.2 : -4.4 + roll() * 2.2, high = [BEAM - .05, 6.1, BEAM + .15][roll() * 3 | 0], mid = Math.abs(z + 6.5) < 1.8, over = mid && x < 14, bare = z < -9 && x > 16.8 && x < 19.7 || z > -3.6 && x > 13 && x < 16.7; return { x, z: mid && !over ? z + (z < -6.5 ? -1.8 : 1.8) : z, y: high, l: Math.min(high - (over ? 3.4 : bare ? 2.3 : .7), .5 + roll() * 2.6), w: .08 + roll() * roll() * 1.1, a: roll() * 6.3 }; });
    for (const [a, b, h] of [[[12.5, 3.6, -10], [20.9, 3.4, -8.9], .5], [[12.6, 3.5, -3.2], [20.8, 3.7, -4.1], .4]]) { let p = a; for (let i = 1; i <= 10; i++) { const t = i / 10, q = [lerp(a[0], b[0], t), lerp(a[1], b[1], t) - h * 4 * t * (1 - t), lerp(a[2], b[2], t)]; timber.bar(p, q, .014); p = q; } } // washing lines
  }
  // Torn cloth, one instanced strip, moved by the draught
  rags(zone, n, place) {
    const g = new T.PlaneGeometry(1, 1, 3, 8).translate(0, -.5, 0), m = new T.MeshStandardMaterial({ map: this.tex['w-cloth'], side: T.DoubleSide, roughness: 1 }), roll = dice(41 + n);
    m.onBeforeCompile = s => { Object.assign(s.uniforms, { uTime: air.uTime, uStorm: air.uStorm, uNoise: air.uNoise });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime, uStorm; varying vec3 vRag;').replace('#include <begin_vertex>', `vec3 transformed = position; vec2 root = instanceMatrix[3].xz; float down = -position.y, size = length(instanceMatrix[1].xyz), wide = length(instanceMatrix[0].xyz), t = uTime * (.7 + .9 * uStorm) + root.x * 1.7 + root.y;
        transformed.z += down * down * (.06 + .5 * uStorm) * sin(t - down * 2.) + .05 * sin(position.x * 9. + root.x * 5.) * (.3 + down); transformed.x *= 1. - .35 * down * fract(root.x * 7.3); transformed.x += .1 * down * sin(t * .6); vRag = vec3((position.x + .5) * wide, down * size, fract(root.x * 13.7 + root.y * 3.1));`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uNoise; varying vec3 vRag;').replace('#include <map_fragment>', `vec2 u = vRag.xy; float e = texture2D(uNoise, u * .9 + vRag.z).r, h = texture2D(uNoise, u * vec2(3.1, .8) + vRag.z * 3.).g; float tall = vMapUv.y;
        if (tall < .28 * h + .1 * e || e * .6 + h * .4 > .72 || min(vMapUv.x, 1. - vMapUv.x) < .22 * (h - .35)) discard; vec3 c = texture2D(map, u * 1.4 + vRag.z).rgb; c *= mix(vec3(.42, .36, .29), vec3(.2, .19, .2), step(.6, vRag.z)) * mix(.35, 1.1, e); diffuseColor.rgb *= c * mix(.55, 1., tall);`); };
    const mesh = new T.InstancedMesh(g, m, n), at = new T.Object3D(); for (let i = 0; i < n; i++) { const p = place(i); at.position.set(p.x, p.y, p.z); at.rotation.set(0, p.a, (roll() - .5) * .25); at.scale.set(p.w, p.l, 1); at.updateMatrix(); mesh.setMatrixAt(i, at.matrix); }
    mesh.receiveShadow = true; mesh.castShadow = false; mesh.frustumCulled = false; this.zones[zone].group.add(mesh); return mesh;
  }

  yard_() {
    this.stains('yard', [['z', 16.3, 1, 11.4, 6.6, 1.6, 4.4], ['z', 16.3, 1, 6.2, 6.7, 1.8, 4], ['z', 16.3, 1, -7, 7.2, 2, 4.6], ['z', 16.3, 1, -10.2, 7.2, 1.5, 5], ['z', 21.3, 1, 3.4, 3.2, 1.6, 2.9], ['z', 21.3, 1, -4.2, 3.2, 1.3, 2.6], ['z', 21.3, 1, .2, 3.2, 1.8, 2.4]]);
    const D = DOOR, brick = this.at('yard', 'outBrick'), roof = this.at('yard', 'roof'), stone = this.at('yard', 'stone'), timber = this.at('yard', 'timber'), steel = this.at('yard', 'steel'), roll = dice(19), { scene } = this, group = this.zones.yard.group;
    // The face of the mill: office in front, the gable of the hall behind
    brick.sheet('z', 21.3, 1, -5.3, 5.3, 0, 3.3, [[D.front.x0, D.front.x1, 0, D.front.h]]); brick.sheet('x', 5.3, 1, 16.3, 21.3, 0, 3.3); brick.sheet('x', -5.3, -1, 16.3, 21.3, 0, 3.3);
    const high = 11.9, tall = Array.from({ length: 7 }, (_, i) => -10.2 + i * 3.4); // a front taller than what is behind it
    brick.sheet('z', 16.3, 1, -12.3, 12.3, 0, high, [[D.dock.x0, D.dock.x1, 0, D.dock.h], [-5.3, 5.3, 0, 3.4], ...tall.map(x => [x - .85, x + .85, 7.4, 10.6])]); for (const x of tall) this.window('yard', 'outBrick', 'z', 16.3, 1, x, 7.4, 10.6, 1.7);
    for (const [w, y, h] of [[24.6, high, .9], [9, high + .9, 1], [4.2, high + 1.9, .8]]) { brick.box(0, y + h / 2, 16.1, w, h, .5); stone.box(0, y + h, 16.12, w + .3, .16, .72); } stone.box(0, high - .1, 16.34, 24.8, .22, .34); stone.box(0, 6.85, 16.33, 24.6, .14, .2);
    for (const x of [-11.9, -8.5, -5.1, 5.1, 11.9]) brick.box(x, high / 2, 16.36, .55, high, .16);
    { const g = new T.CylinderGeometry(1.15, 1.85, 30, 20, 1, true); g.translate(-16.5, 15, 1); brick.add(g, null, 9, 30); const top = new T.CylinderGeometry(1.5, 1.4, 1.5, 20); top.translate(-16.5, 29, 1); brick.add(top, null, 9, 1.5); }
    for (const s of [-1, 1]) { brick.sheet('x', s * 12.3, s, -14, 16.3, 0, EAVE);  }
    for (const x of [-5.1, -1.7, 1.7, 5.1]) brick.box(x, 1.65, 21.36, .42, 3.3, .14); stone.box(0, 3.3, 21.4, 11, .14, .24); stone.box(-2.6, .02, 21.75, 1.7, .1, .9); stone.box(-2.6, 2.4, 21.36, 1.6, .2, .16);
    roof.quad([-5.6, 3.42, 21.62], [5.6, 3.42, 21.62], [5.6, 4.5, 16.3], [-5.6, 4.5, 16.3], [0, .98, .2], [-5.6, 0], [5.6, 0], [5.6, 5.5], [-5.6, 5.5]); steel.pipe([[-5.5, 3.36, 21.68], [5.5, 3.36, 21.68], [5.5, .3, 21.5]], .05, false, .1, 6);
    for (const x of [D.dock.x0 - .12, D.dock.x1 + .12]) steel.box(x, 1.65, 16.36, .2, 3.3, .12); steel.box(9, 3.34, 16.36, 4, .24, .16); stone.box(9, .015, 18.3, 4.6, .05, 3.9);
    const sign = new T.Mesh(new T.PlaneGeometry(13, 1.9), new T.MeshStandardMaterial({ map: this.sign(), transparent: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2 })); sign.position.set(0, 5.7, 16.32); group.add(sign);
    this.at('yard', 'gravel').sheet('y', 0, 1, -13, 13, 16.3, 56); this.at('yard', 'field').sheet('y', -.03, 1, -170, 170, -60, 220);
    // A fence that gave up years ago
    const posts = []; for (let z = 22; z <= 56; z += 2.6) for (const s of [-1, 1]) posts.push([s * (13 + roll() * .25), z, s]); for (let x = -10.4; x <= 11; x += 2.6) if (Math.abs(x) > 3) posts.push([x, 56.2, 0]);
    const heads = posts.map(([x, z]) => { const h = 1.25 + roll() * .25, a = (roll() - .5) * .42, b = (roll() - .5) * .3; timber.bar([x, -.1, z], [x + a, h, z + b], .1, .09); return [x, z, a, b, h]; });
    for (let i = 0; i < posts.length; i++) for (let j = i + 1; j < posts.length; j++) { const p = heads[i], q = heads[j], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d > 3.2 || posts[i][2] !== posts[j][2]) continue;
      for (const f of [.35, .62, .92]) { if (roll() < .16) continue; const P = t => [lerp(p[0] + p[2] * f, q[0] + q[2] * f, t), lerp(p[4], q[4], t) * f - (.12 + roll() * .02) * 4 * t * (1 - t) * (1 + f), lerp(p[1] + p[3] * f, q[1] + q[3] * f, t)]; let a = P(0); for (let k = 1; k <= 5; k++) { const b = P(k / 5); steel.bar(a, b, .009); a = b; } }
      if (roll() < .35) { const f = .3 + roll() * .5; timber.bar([p[0], p[4] * f, p[1]], [q[0], q[4] * f * (roll() < .5 ? .15 : 1), q[1]], .025, .13); } }
    this.rags('yard', 26, () => { const h = heads[roll() * heads.length | 0]; return { x: h[0] + h[2] + (roll() - .5) * .2, z: h[1] + h[3] + (roll() - .5) * 2, y: .75 + roll() * .5, l: .35 + roll() * .6, w: .08 + roll() * .35, a: PI / 2 + (roll() - .5) }; });
    // Bare trees and a line of poles, black against the sky
    const tree = (x, z, h) => { const grow = (p, d, l, w, n) => { const q = p.clone().addScaledVector(d, l); timber.bar([p.x, p.y, p.z], [q.x, q.y, q.z], w, w); if (n) for (let i = 0; i < (n > 2 ? 2 : 3); i++) grow(q, d.clone().add(V(roll() * 1.5 - .75, roll() * .7 - .1, roll() * 1.5 - .75)).normalize(), l * (.62 + roll() * .22), w * .6, n - 1); }; grow(V(x, -.1, z), V(roll() * .2 - .1, 1, roll() * .2 - .1).normalize(), h * .34, h * .045, 4); };
    for (const [x, z, h] of [[-17, 27, 9], [18.5, 37, 10], [-21, 47, 8], [16, 60, 9], [-9, 66, 11], [27, 52, 10], [-31, 34, 12]]) tree(x, z, h);
    for (let i = 0; i < 6; i++) { const x = -44 + i * 21, z = 72; timber.bar([x, 0, z], [x + .2, 8, z], .24); timber.box(x + .2, 7.4, z, 2, .12, .12); }
    // Dead weeds
    const at = new T.Object3D(), many = (name, spots) => { for (const p of baked(this.models[name])) { const m = new T.InstancedMesh(p.geometry, p.material.clone(), spots.length); m.material.color.setRGB(.42, .38, .32); m.material.side = T.DoubleSide; m.material.envMapIntensity = .3; spots.forEach(([x, z, s, y = 0], i) => { at.position.set(x, y, z); at.rotation.set(0, roll() * 6.3, 0); at.scale.setScalar(s); at.updateMatrix(); m.setMatrixAt(i, at.matrix); }); m.receiveShadow = true; m.castShadow = name === 'w-brush'; group.add(m); } };
    const edge = () => roll() < .8 ? [(roll() < .5 ? -1 : 1) * (12.6 - roll() * roll() * 4 + (roll() < .4 ? roll() * 6 : 0)), 21.6 + roll() * 36] : [-13 + roll() * 7.4, 17 + roll() * 6];
    many('w-straw', Array.from({ length: phone ? 300 : 900 }, () => [...edge(), 1.6 + roll() * 3.4])); many('w-grass', Array.from({ length: phone ? 60 : 200 }, () => [...edge(), 1.4 + roll() * 2.2])); many('w-brush', Array.from({ length: 34 }, (_, i) => i < 24 ? [(i % 2 ? -1 : 1) * (13.4 + roll() * 3), 22 + i * 1.45, .55 + roll() * .55] : [-12 + roll() * 6, 17.4 + roll() * 2.5, .5 + roll() * .4]));
    { // loose stones, so the headlights have something to catch on
      const n = phone ? 700 : 3600, m = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), this.look.pebble = skin(this.tex, { tex: 'concrete', size: 1, sat: .6, tint: [.42, .37, .31], rough: .7 }), n); m.geometry.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(m.geometry.attributes.position.count * 2).map(() => roll()), 2));
      for (let i = 0; i < n; i++) { const s = .007 + roll() ** 5 * .03, near = roll() < .5; at.position.set(near ? (roll() + roll() + roll() - 1.5) * 5 + .6 : -12.6 + roll() * 25.2, s * .3, 21.9 + roll() * 27); at.rotation.set(roll() * 6, roll() * 6, 0); at.scale.set(s * (1 + roll()), s * .8, s * (1 + roll() * .6)); at.updateMatrix(); m.setMatrixAt(i, at.matrix); } m.receiveShadow = true; group.add(m); }
    // The van, with two hot lights
    const van = this.vanBody = new T.Group(); van.position.set(...SPOT.van); van.rotation.y = PI; const body = this.models['w-van'].scene; body.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.material.roughness = .5; o.material.color.setRGB(.42, .4, .38); } }); van.add(body); scene.add(van);
    // Night sky: low cloud that lights up from inside
    const dome = this.dome = new T.Mesh(new T.SphereGeometry(300, 32, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { ...air, uFog: { value: this.fog.color }, uNight: this.clear = { value: 0 }, uMoon: { value: MOON }, uSun: { value: this.sun } }, vertexShader: 'varying vec3 d; void main() { d = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position, 1.); gl_Position = p.xyww; }',
      fragmentShader: `uniform sampler2D uNoise; uniform float uTime, uFlash, uDawn, uGloom, uNight; uniform vec3 uFog, uMoon, uSun; varying vec3 d;
        ${STARS}
        ${MIST}void main() { vec3 n = normalize(d); vec2 u = n.xz / (abs(n.y) + .16) * .11; float a = texture2D(uNoise, u + uTime * .0035).r, b = texture2D(uNoise, u * 2.7 - uTime * .005).g, c = a * .65 + b * .35, low = exp(-max(n.y, 0.) * 5.);
        vec3 night = mix(vec3(.006, .009, .016), vec3(.03, .041, .066), smoothstep(.3, .8, c)) + vec3(.02, .027, .038) * low; night *= .5 + uGloom; float spot = pow(max(0., dot(n, normalize(vec3(-.5, .22, .7)))), 3.) + .22;
        vec3 o = night + vec3(.42, .55, .95) * uFlash * spot * (.15 + 1.5 * pow(c, 2.5)); float s = max(0., dot(n, uSun));
        { float px = length(fwidth(n)) * .7, y = max(n.y, 0.), m = acos(clamp(dot(n, uMoon), -1., 1.)), thin = smoothstep(.50, .92, c); vec3 k = mix(vec3(.0044, .0076, .0185), vec3(.0240, .0345, .0590), low) + (stars(n, 58., px, .0017, 1.1) + stars(n + .013, 118., px, .0034, .9) * .45) * pow(1. - exp(-y * 7.), 2.) * (1. - .92 * exp(-m * 4.));
          k = mix(k, vec3(.018, .025, .041) + vec3(.30, .36, .46) * exp(-m * 5.), thin * .7) + vec3(.62, .74, 1.) * (.022 * exp(-m * 3.2) + .060 * exp(-m * 13.) + .25 * exp(-max(m - .030, 0.) * 70.)); vec3 r = normalize(cross(vec3(0., 1., 0.), uMoon)); float sea = smoothstep(.40, .70, texture2D(uNoise, vec2(dot(n, r), dot(n, cross(uMoon, r))) * 5. + .37).g); /* thin cloud, lit where the moon stands behind it */
          o = mix(o, mix(k, vec3(1.18, 1.14, 1.02) * (1. - .42 * sea) * (1. - .45 * thin), smoothstep(.0312, .0290, m)), uNight); }
        vec3 day = mix(vec3(.10, .125, .175), vec3(.25, .27, .31), c * .8 + low * .25) + vec3(.5, .22, .09) * pow(s, 2.5) * low * (.4 + c) + vec3(1.2, .56, .2) * pow(s, 12.) * (.3 + c) + vec3(14., 8., 3.2) * smoothstep(.9994, .9998, s);
        o = mix(o, day, uDawn); gl_FragColor = vec4(mix(mist(uFog, n), o, smoothstep(-.02, .16, n.y)), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); dome.renderOrder = -1; dome.frustumCulled = false; group.add(dome);
  }
  sign() { // painted on the brick before anybody alive was born
    const c = document.createElement('canvas'); c.width = 1300; c.height = 190; const g = c.getContext('2d'), roll = dice(3); g.fillStyle = 'rgba(200,190,165,.8)'; g.font = '700 150px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SACKS  &  BURLAP', 650, 102, 1240);
    g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(0,0,0,${roll() * .55})`; const s = roll() * roll() * 46; g.fillRect(roll() * 1300, roll() * 190, s * .5 + 2, s * .3 + 2); } for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(0,0,0,${roll() * .5})`; g.fillRect(roll() * 1300, 0, 1 + roll() * 9, 190); } for (let y = 0; y < 190; y += 9) { g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(0, y, 1300, 1.6); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
  }

  doors_() {
    const leaf = this.leaf = {}, mesh = (pile, look) => { const m = new T.Mesh(pile.geometry(), look); m.castShadow = m.receiveShadow = true; return m; }, L = this.look, roll = dice(61);
    const plank = (w, h) => { const p = new Pile(), s = new Pile(), n = 6; for (let i = 0; i < n; i++) p.box(w * (i + .5) / n, h / 2 + .02 - roll() * .02, 0, w / n - .008, h - .03, .04 + roll() * .008); for (const y of [.35, h / 2, h - .35]) p.box(w / 2, y, .038, w - .08, .15, .035); p.bar([.12, .42, .038], [w - .12, h / 2 - .08, .038], .035, .12); p.bar([.12, h / 2 + .08, .038], [w - .12, h - .42, .038], .035, .12); for (const y of [.35, h - .35]) for (const z of [-.03, .062]) s.box(w * .36, y, z, w * .7, .055, .01); s.box(w - .1, 1.08, .075, .035, .2, .035); s.box(w - .1, 1.08, -.04, .035, .2, .035); const g = new T.Group(); g.add(mesh(p, L.timber), mesh(s, L.steel)); return g; };
    const hang = (name, g, x, z, yaw, swing, zone) => { const o = new T.Group(); g.rotation.y = yaw; o.add(g); o.position.set(x, 0, z); o.userData.swing = swing; this.zones[zone].group.add(o); leaf[name] = o; };
    { const d = DOOR.hall; hang('hall', plank(1.19, 2.58), d.x1 - .005, 16.27, PI, 1.52, 'hall'); }
    { const d = DOOR.plant; hang('plant', plank(1.39, 2.68), -12.27, d.z0 + .005, -PI / 2, -1.5, 'hall'); }
    { // front: wood below, wired glass above
      const d = DOOR.front, w = 1.19, h = 2.28, p = new Pile(), s = new Pile(), g = new T.Group(); for (const x of [.07, w - .07]) p.box(x, h / 2, 0, .14, h, .05); for (const [y, t] of [[.12, .24], [1.02, .16], [h - .07, .14]]) p.box(w / 2, y, 0, w - .27, t, .05); p.box(w / 2, .56, 0, w - .26, .78, .022); s.box(w - .1, 1.02, .05, .03, .16, .05); s.box(w - .1, 1.02, -.05, .03, .16, .05); s.box(w / 2, .16, -.03, w - .1, .22, .006);
      const glass = new T.Mesh(new T.PlaneGeometry(w - .26, 1.06), this.wired = this.glass(true)); glass.position.set(w / 2, 1.63, 0); g.add(mesh(p, L.trim), mesh(s, L.steel), glass); hang('front', g, d.x0 + .005, 21.05, 0, 1.5, 'office'); }
    { // his: slats that slide up
      const d = DOOR.loft, p = new Pile(), w = d.z1 - d.z0, g = new T.Group(); for (let i = 0; i < 9; i++) p.box(12.15, d.h / 2, d.z0 + .07 + (w - .14) * i / 8, .035, d.h - .06, .085); for (const y of [.09, 1.05, 2, d.h - .1]) p.box(12.185, y, (d.z0 + d.z1) / 2, .04, .13, w); g.add(mesh(p, L.timber)); this.zones.hall.group.add(g); leaf.loft = g; }
    { const d = DOOR.dock, p = new Pile(), s = new Pile(), g = new T.Group(); p.sheet('z', 16.12, -1, d.x0, d.x1, .03, d.h, [], false); p.sheet('z', 16.16, 1, d.x0, d.x1, .03, d.h, [], false); s.box(9, .05, 16.14, d.x1 - d.x0, .1, .07); g.add(mesh(p, L.shutter), mesh(s, L.steel)); this.zones.hall.group.add(g); leaf.dock = g; }
  }

  // Panes: old glass, some cracked, some gone, rain running down. Lit only by what is outside.
  glass(wired) {
    return new T.ShaderMaterial({ side: wired ? T.DoubleSide : T.FrontSide, uniforms: { ...air, uBoost: this.boost ??= { value: 1 }, uFog: { value: this.fog.color }, uThick: this.thick ??= { value: .05 } }, vertexShader: 'varying vec2 u; varying vec3 w; varying float far; void main() { u = uv; vec4 a = modelMatrix * vec4(position, 1.); w = a.xyz; vec4 v = viewMatrix * a; far = -v.z; gl_Position = projectionMatrix * v; }',
      fragmentShader: `uniform sampler2D uNoise; uniform vec3 uFog; uniform float uTime, uFlash, uStorm, uDawn, uGloom, uOffice, uBoost, uThick, uBone; varying vec2 u; varying vec3 w; varying float far; float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        void main() { float along = w.x + w.z; vec2 q = vec2(along, w.y); float cloud = texture2D(uNoise, q * .06 + uTime * .004).r; vec3 sky = mix(vec3(.02, .036, .068), vec3(.055, .085, .14), cloud) * (.35 * (1. - uBone) + uGloom * 2.6) + vec3(1.5, 1.9, 2.9) * uFlash * (.4 + cloud) + vec3(.42, .45, .48) * uDawn;
          vec4 n = texture2D(uNoise, q * .55), m = texture2D(uNoise, q * 2.3); float slow = texture2D(uNoise, vec2(along * 1.9, 3.)).r; float run = smoothstep(.56, .8, texture2D(uNoise, vec2(along * 6.3 + m.r * .09 + n.g * .16, w.y * .11 + uTime * (.05 + .12 * slow))).g) * uStorm; vec3 c;
          ${wired ? `vec2 s = q * 17., g = .5 - abs(fract(s) - .5), z = fwidth(s); float wire = max(1. - smoothstep(.03, .03 + z.x, g.x), 1. - smoothstep(.03, .03 + z.y, g.y)) * min(1., .12 / max(z.x, z.y)); c = sky * (.3 + .5 * n.r) + sky * run * .9; if (gl_FrontFacing) c = c * .25 + vec3(.95, .55, .24) * uOffice * (.35 + .4 * n.g) * (1. - .3 * run); c *= 1. - .75 * wire;` : `
          vec2 id = floor(u), f = fract(u); float r = hash(id), a; vec2 d = f - .35 - .3 * vec2(hash(id + 3.), hash(id + 9.)); a = atan(d.y, d.x) * 1.75; float k = floor(a), jag = mix(hash(id + k * 1.7), hash(id + (k > 4.5 ? -6. : k + 1.) * 1.7), fract(a)); float rad = r < .13 ? 2. : r < .4 ? .14 + .42 * jag : 0., hole = step(length(d), rad), rim = smoothstep(.035, 0., abs(length(d) - rad)) * step(r, .4) * step(.13, r);
          float dirt = .2 + .55 * n.r * m.g; if (r > .9) dirt *= .22; c = sky * dirt + sky * run * .8 * (1. - hole); c = mix(c, sky * (w.z > 15.9 && w.z < 16.1 ? .03 : 1.35), hole); c += sky * rim * .35; float e = min(min(f.x, 1. - f.x), min(f.y, 1. - f.y)); c *= mix(1., smoothstep(0., .16, e) * .6 + .4, 1. - hole);`}
          gl_FragColor = vec4(mix(c * uBoost * exp(-far * .02), uFog, uDawn * (1. - exp(-far * far * uThick * uThick))), 1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }` });
  }

  lamps_() {
    const at = new T.Object3D(), kinds = { hang: 'w-lamp', bulb: null, tube: 'w-tube', cage: 'w-cage' }, bulb = new T.MeshBasicMaterial({ fog: false }), cable = new T.CylinderGeometry(.011, .011, 1, 5).translate(0, -.5, 0); this.fixtures = [];
    this.bulbs = LAMPS.map(l => ({ ...l, at: V(l.x, l.y - l.drop, l.z), level: 0, lean: [0, 0], tint: new T.Color(l.color) }));
    for (const kind in kinds) {
      const list = this.bulbs.filter(b => b.kind === kind), n = list.length; if (!n) continue; const add = (g, m) => { const o = new T.InstancedMesh(g, m, n); o.castShadow = kind !== 'tube'; o.frustumCulled = false; for (let i = 0; i < n; i++) o.setColorAt(i, new T.Color(1, 1, 1)); this.scene.add(o); return o; }, f = { kind, list, solid: [], glow: [] };
      if (kinds[kind]) for (const p of baked(this.models[kinds[kind]])) { const glass = /glass/.test(p.material.name); if (glass) f.glow.push(add(p.geometry, bulb)); else f.solid.push(add(p.geometry, p.material)); }
      if (kind === 'tube') f.glow.push(add(new T.BoxGeometry(.92, .035, .07).translate(0, -.71, 0), bulb)); if (kind === 'cage') f.glow.push(add(new T.SphereGeometry(.045, 10, 8).translate(0, -.02, .06), bulb)); if (kind === 'bulb') { f.glow.push(add(new T.SphereGeometry(.05, 12, 10), bulb)); f.solid.push(add(new T.ConeGeometry(.2, .13, 18, 1, true).translate(0, .1, 0), Object.assign(new T.MeshStandardMaterial({ color: 0x1b2420, roughness: .5, metalness: .5, side: T.DoubleSide })))); }
      if (kind === 'hang' || kind === 'bulb') f.cable = add(cable, new T.MeshStandardMaterial({ color: 0x0b0a09, roughness: .8 })); f.all = [...f.solid, ...f.glow, ...(f.cable ? [f.cable] : [])]; this.fixtures.push(f);
    }
    // Light you can see: a cone under each hanging lamp, a glow round every lamp and headlight
    const hang = this.bulbs.filter(b => b.kind === 'hang' || b.kind === 'bulb'), cone = new T.CylinderGeometry(.16, 1.9, 3.7, 28, 1, true).translate(0, -1.85, 0); this.coneOn = new T.InstancedBufferAttribute(new Float32Array(hang.length * 3), 3); cone.setAttribute('glow', this.coneOn);
    this.cones = new T.InstancedMesh(cone, spark(`attribute vec3 glow; varying vec3 g; varying float k, h; varying vec3 w; void main() { vec4 a = instanceMatrix * vec4(position, 1.); vec3 n = normalize(mat3(instanceMatrix) * vec3(normal.x, 0., normal.z)); w = a.xyz; vec3 e = cameraPosition - w; k = abs(dot(n, normalize(vec3(e.x, 0., e.z)))); h = uv.y; g = glow * smoothstep(1.2, 4.5, length(e)); gl_Position = projectionMatrix * viewMatrix * a; }`,
      'uniform sampler2D uNoise; uniform float uTime; varying vec3 g, w; varying float k, h; void main() { float n = texture2D(uNoise, w.xy * .16 + vec2(uTime * .012, -uTime * .02)).r; gl_FragColor = vec4(g * k * k * pow(clamp(h, 0., 1.), 1.6) * (.45 + .9 * n) * .16, 1.); }', {}, { side: T.DoubleSide }), hang.length); this.cones.frustumCulled = false; this.hanging = hang; this.scene.add(this.cones);
    const spots = [...this.bulbs.map(b => ({ b, size: b.kind === 'hang' ? 1.5 : .8 })), ...(this.eyes = [-.7, .7].map(x => ({ van: true, x, at: V(SPOT.van[0] + x, .92, SPOT.van[2] - 2.46), size: 1.6 }))), ...this.blinks.map(at => ({ blink: true, at, size: 1.5 }))], quad = new T.PlaneGeometry(1, 1), halo = new T.InstancedBufferGeometry(); halo.index = quad.index; halo.setAttribute('position', quad.attributes.position); halo.setAttribute('uv', quad.attributes.uv); halo.instanceCount = spots.length;
    halo.setAttribute('spot', this.haloAt = new T.InstancedBufferAttribute(new Float32Array(spots.length * 4), 4)); halo.setAttribute('glow', this.haloOn = new T.InstancedBufferAttribute(new Float32Array(spots.length * 3), 3)); this.spots = spots;
    const halos = new T.Mesh(halo, spark('attribute vec4 spot; attribute vec3 glow; varying vec2 u; varying vec3 g; void main() { u = uv - .5; vec4 v = viewMatrix * vec4(spot.xyz, 1.); g = glow; float s = spot.w * (.6 + .035 * -v.z); v.xyz -= normalize(v.xyz) * .22; v.xy += position.xy * s; gl_Position = projectionMatrix * v; }',
      'varying vec2 u; varying vec3 g; void main() { float d = length(u) * 2., a = pow(max(0., 1. - d), 3.) * .5 + .9 * smoothstep(.12, .0, d); gl_FragColor = vec4(g * a, 1.); }')); halos.frustumCulled = false; this.scene.add(halos);
    this.lens = new T.Mesh(new T.CircleGeometry(.1, 20), new T.MeshBasicMaterial({ color: 0, fog: false })); this.lens2 = this.lens.clone(); for (const [o, x] of [[this.lens, -.7], [this.lens2, .7]]) { o.position.set(SPOT.van[0] + x, .92, SPOT.van[2] - 2.45); o.rotation.y = PI; this.scene.add(o); }
  }

  air_() {
    for (const k in this.panes) { const m = new T.Mesh(this.panes[k].geometry(), this.pane ??= this.glass(false)); m.name = 'panes'; this.zones[k].group.add(m); }
    const roll = dice(5);
    const show = (g, m, o = this.scene) => { const e = new T.Mesh(g, m); e.frustumCulled = false; o.add(e); return e; };
    // Dust
    const dust = new Float32Array((phone ? 250 : 700) * 3); for (let i = 0; i < dust.length; i++) dust[i] = roll();
    this.dust = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(dust, 3)), spark(`uniform float uTime; varying vec3 c; ${LIT} void main() { vec3 s = position * 12. + vec3(sin(uTime * .21 + position.z * 9.), -uTime * .04, cos(uTime * .17 + position.x * 9.)) * .5, w = cameraPosition + mod(s - cameraPosition, 12.) - 6.; c = lit(w) * step(.02, w.y) * step(w.z, 21.) * .22 * position.y; vec4 v = viewMatrix * vec4(w, 1.); gl_Position = projectionMatrix * v; gl_PointSize = clamp(11. / -v.z, 1., 4.); }`,
      'varying vec3 c; void main() { gl_FragColor = vec4(c * smoothstep(.5, 0., length(gl_PointCoord - .5)), 1.); }')); this.dust.frustumCulled = false; this.scene.add(this.dust);
    // Rain: streaks in a box round the eye, never under a roof
    const N = phone ? 2200 : 9000, OUT = 'float outside(vec3 w) { return step(16.4, w.z) * (1. - step(w.z, 21.7) * step(abs(w.x), 5.6) * step(w.y, 4.4)); }';
    const g = card(N); g.setAttribute('seed', seeds(roll, N, 4)); this.rain = show(g, spark(`attribute vec4 seed; uniform float uTime, uStorm; varying vec3 c; varying vec2 u; ${LIT} ${OUT} void main() { u = uv; vec3 box = vec3(22., 11., 22.), fall = vec3(.8 + 3. * uStorm, -11. - 3. * seed.w, 1.2 * uStorm), s = seed.xyz * box + fall * uTime, w = cameraPosition + mod(s - cameraPosition, box) - box * .5;
        vec3 way = normalize(fall), e = cameraPosition - w; float l = length(e); vec3 side = normalize(cross(way, e)); w += way * position.y * (.3 + .35 * seed.w) + side * position.x * max(.0035, l * .0019); c = (lit(w) * .2 + vec3(.008, .011, .017)) * outside(w) * step(seed.w, uStorm * 1.2) * smoothstep(.35, 1.2, l) * smoothstep(12., 8., l) * step(0., w.y); gl_Position = c.b > 0. ? projectionMatrix * viewMatrix * vec4(w, 1.) : vec4(2., 2., 2., 1.); }`,
      'varying vec3 c; varying vec2 u; void main() { gl_FragColor = vec4(c * smoothstep(0., .5, .5 - abs(u.x - .5)) * smoothstep(0., .7, u.y) * smoothstep(1., .9, u.y), 1.); }'));
    const S = phone ? 400 : 1800, h = card(S); h.setAttribute('seed', seeds(roll, S, 4)); this.splash = show(h, spark(`attribute vec4 seed; uniform float uTime, uStorm; varying vec3 c; varying vec2 u; varying float k; ${LIT} ${OUT} void main() { u = uv; float n = uTime * 2.6 + seed.w * 9.; k = fract(n); vec2 j = fract(seed.xy + floor(n) * vec2(.754, .569)) * 18.; vec3 w = vec3(cameraPosition.x, 0., cameraPosition.z) + vec3(mod(j.x - cameraPosition.x, 18.) - 9., 0., mod(j.y - cameraPosition.z, 18.) - 9.);
        c = lit(w + vec3(0., .1, 0.)) * .16 * outside(w) * (1. - k) * step(seed.z, uStorm * 1.2); vec4 v = viewMatrix * vec4(w, 1.); float s = .018 + .035 * k; v.xy += vec2(position.x * s * 1.3, (position.y + .5) * s); gl_Position = projectionMatrix * v; }`,
      'varying vec3 c; varying vec2 u; varying float k; void main() { vec2 p = vec2((u.x - .5) * 2., u.y); float a = smoothstep(1., 0., length(p * vec2(1., .9))); gl_FragColor = vec4(c * a, 1.); }'));
    // Leaks: a drop, then a ring where it lands
    const d = card(this.drips.length * 2), info = new Float32Array(this.drips.length * 8), high = (x, z) => x < -12.2 ? 3.6 : x > 12.2 ? 6.4 : RIDGE - 2.7 * Math.abs(x) / 12; this.drips.forEach(([x, z], i) => { for (const k of [0, 1]) info.set([x, z, high(x, z), i * .77 + k * 100], (i * 2 + k) * 4); }); d.setAttribute('leak', new T.InstancedBufferAttribute(info, 4));
    show(d, spark(`attribute vec4 leak; uniform float uTime, uBone; varying vec3 c; varying vec2 u; varying float ring; ${LIT} void main() { u = uv; ring = step(50., leak.w); float id = mod(leak.w, 100.), T = 1.5 + fract(id * 3.7) * 2.2, t = mod(uTime + id * 3.1, T), land = sqrt(leak.z / 4.9); vec3 w = vec3(leak.x, 0., leak.y); float on;
        if (ring < .5) { float y = leak.z - 4.9 * t * t; on = step(0., y); w.y = y; vec3 side = normalize(cross(vec3(0., 1., 0.), cameraPosition - w)); w += side * position.x * .012 + vec3(0., position.y * (.05 + .022 * 9.8 * t), 0.); } else { float a = mod(t - land + T, T); on = step(a, .9) * (1. - a / .9); w += vec3(position.x, .012, position.y) * (.04 + .42 * a); }
        c = (lit(vec3(leak.x, max(.2, w.y), leak.y)) * .9 + vec3(.006, .009, .014) + vec3(1., .95, .84) * .5 * uBone) * on; gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`,
      'varying vec3 c; varying vec2 u; varying float ring; void main() { float d = length(u - .5) * 2.; float a = ring < .5 ? smoothstep(.5, 0., abs(u.x - .5)) * smoothstep(0., .3, u.y) * smoothstep(1., .7, u.y) : (.34 * smoothstep(.2, 0., abs(d - .8)) + .12 * smoothstep(.16, 0., abs(d - .5))); gl_FragColor = vec4(c * a, 1.); }', {}, { side: T.DoubleSide }));
    // Storm light standing in the air under the windows and the holes in the roof
    const shaft = new T.BufferGeometry(), sp = [], su = [], si = [], beam = (x, z, w, y0, y1, way) => { const k = sp.length / 3, l = 6.5; for (const [a, b] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { sp.push(x + way * (.2 + b * l), (a < 0 ? y0 : y1) - b * l * .42, z + b * 1.6); su.push(a < 0 ? 0 : 1, b); } si.push(k, k + 1, k + 2, k, k + 2, k + 3); };
    for (let i = 0; i < 8; i++) { const z = -14 + BAY * (i + .5), low = z > -7 && z < 4 ? 4.15 : 2.6; for (const o of [-.6, 0, .6]) { beam(-12, z + o, 1, low, 6.4, 1); if (z < -11.2 || z > -2) beam(12, z + o, 1, 2.6, 6.4, -1); } }
    shaft.setAttribute('position', new T.Float32BufferAttribute(sp, 3)); shaft.setAttribute('uv', new T.Float32BufferAttribute(su, 2)); shaft.setIndex(si);
    const beams = show(shaft, spark('varying vec2 u; varying vec3 w; void main() { u = uv; w = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', 'uniform sampler2D uNoise; uniform float uTime, uFlash, uGloom, uDawn; varying vec2 u; varying vec3 w; void main() { float n = texture2D(uNoise, w.xy * .1 + uTime * .01).r, a = pow(clamp(1. - u.y, 0., 1.), 1.7) * smoothstep(0., .25, u.x) * smoothstep(1., .75, u.x) * (.4 + n); gl_FragColor = vec4((vec3(.0055, .0088, .016) * uGloom * 2.4 + vec3(.02, .028, .046) * uFlash + vec3(.012) * uDawn) * a, 1.); }', {}, { side: T.DoubleSide }), this.zones.hall.group); beams.name = 'shafts';
  }

  // One small picture of each room for wet and metal things to reflect, taken once with the storm in the windows, no lamps and nobody in it.
  async reflections() {
    const pm = this.pm, of = { office: ['officeWall', 'officeRoof', 'officeFloor'], hall: ['hallWall', 'hallFloor'], plant: ['plantWall', 'plantFloor'], loft: ['loftWall', 'loftFloor'], yard: ['gravel', 'outBrick'] }, was = this.sky.intensity, { storm, gloom, level } = this, guests = this.scene.children.filter(o => o.visible && !this.own.has(o)); this.envs = {}; Object.assign(this, { storm: .6, gloom: .5, level: Object.fromEntries(Object.keys(level).map(k => [k, 0])) }); for (const o of guests) o.visible = false;
    this.boost.value = 5; this.sky.intensity = .35; air.uGloom.value = 1; for (const o of [this.dust, this.rain, this.splash]) o.visible = false; this.fog.density = .0001; this.update(0, new T.PerspectiveCamera()); 
    for (const [k, looks] of Object.entries(of)) {
      for (const z in this.zones) this.zones[z].group.visible = z === k; const r = ROOM[k], m = this.look[looks[0]].userData.u.uMid.value, e = this.envs[k] = pm.fromScene(this.scene, 0, .1, 400, { size: 128, position: k === 'yard' ? V(0, 3, 34) : m }).texture;
      for (const n of looks) this.look[n].envMap = e; await breather();
    }
    for (const n of ['stone', 'steel', 'timber', 'trim', 'rust', 'roof', 'shutter', 'raw']) this.look[n].envMap = this.envs.hall; this.look.field.envMap = this.envs.yard; this.scene.environment = this.envs.hall; pm.dispose();
    this.boost.value = 1; this.sky.intensity = was; for (const o of [this.dust, this.rain, this.splash, ...guests]) o.visible = true; Object.assign(this, { storm, gloom, level });
  }

  // Only for lightning: walls of nothing but window bars, so the light reaches across the floor and only what hangs in the hall stands in its way.
  bars() {
    const p = new Pile(); for (const [ax, at, lo, hi] of [['x', -12.4, -14.4, 16.3], ['x', 12.4, -14.4, 16.3], ['z', -14.4, -12.4, 12.4]]) {
      const B = (a, y, s, h) => ax === 'x' ? p.box(at, y, a, .05, h, s) : p.box(a, y, at, s, h, .05), m = (lo + hi) / 2, l = hi - lo; B(m, .5, l, 1); B(m, 9.1, l, 4.6);
      for (let i = 0; i <= Math.round(l / .94); i++) { const a = lo + i * .94; B(a, 4, i % 4 ? .045 : .62, 7); } for (let y = 1.8; y < 6.8; y += .85) B(m, y, l, .045); }
    const m = this.mask = new T.Mesh(p.geometry(), new T.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: T.DoubleSide })); m.castShadow = true; m.visible = false; m.frustumCulled = false; this.scene.add(m);
    this.solid = []; for (const z of Object.values(this.zones)) z.group.traverse(o => { if (o.isMesh && o.castShadow && o.name !== 'roof') this.solid.push(o); });
  }
  strike(second) { // where the lightning stands, seen from the room you are in
    const { x, z } = this.eye, b = this.boltLight, c = b.shadow.camera, room = this.sunny || this.night > .5 || z > 21.2 ? 'yard' : x > 12 && z < 0 ? 'loft' : 'hall'; /* sun and moon belong to the yard, also while she still stands in the door */
    const [mid, way, half] = { hall: [V(0, 3, 1), second ? V(-.82, -.25, .4) : V(.84, -.25, .46), 21], loft: [V(16.6, 3, -6.5), second ? V(-.9, -.34, .1) : V(-.9, -.8, -.12), 8], yard: [V(0, 2, 36), this.sunny ? this.sun.clone().negate() : this.night > .5 ? MOON.clone().negate() : second ? V(-.8, -.34, -.3) : V(.8, -.32, -.5), 23] }[room];
    way.normalize(); b.target.position.copy(mid); b.position.copy(mid).addScaledVector(way, -46); Object.assign(c, { left: -half, right: half, top: half * .8, bottom: -half * .8, near: 1, far: 92 }); c.updateProjectionMatrix(); b.updateMatrixWorld(); b.target.updateMatrixWorld(); b.shadow.needsUpdate = true;
    if (room === 'hall') { this.mask.visible = true; for (const o of this.solid) o.castShadow = false; }
  }

  update(dt, camera) {
    const t = air.uTime.value += dt, eye = camera.getWorldPosition(this.eye), dir = camera.getWorldDirection(this.dir), L = this.level, { storm, dawn, gloom, doors } = this; air.uEye.value.copy(eye); air.uStorm.value = storm; air.uDawn.value = dawn; air.uGloom.value = gloom;
    const room = this.room = roomAt(eye.x, eye.z) ?? (eye.z > 16.3 ? 'yard' : 'hall'), out = room === 'yard' || room === 'dock' || room === 'front' && eye.z > 21.15, Z = this.zones;
    // Rooms you cannot see are not drawn
    Z.yard.group.visible = out || doors.dock > .005 || doors.front > .005; this.vanBody.visible = this.parked && Z.yard.group.visible; Z.office.group.visible = room !== 'plant' && room !== 'loft'; Z.hall.group.visible = !out || doors.dock > .005 || doors.front > .005; Z.plant.group.visible = room === 'plant' || doors.plant > .005 && !out; Z.loft.group.visible = !out && eye.x > -13;
    this.rain.visible = this.splash.visible = storm > .02 && (out || doors.dock > .005 || doors.front > .005); this.dome.position.copy(eye);
    // Lightning: once from the west, once from the east, so the shadows jump
    if (this.mask.visible && !this.boltLight.shadow.needsUpdate) { this.mask.visible = false; for (const o of this.solid) o.castShadow = true; }
    let f = 0; if (this.bolt < 1.2) { const s = this.bolt; if (this.struck < 1) { this.struck = 1; this.strike(false); } if (s > .13 && this.struck < 2) { this.struck = 2; this.strike(true); } f = this.boltK * (s < .1 ? 1 : s < .15 ? .08 : s < .22 ? .8 : s < .27 ? .5 : .9 * Math.exp(-(s - .27) * 11)); this.bolt += dt; }
    air.uFlash.value = f; this.boltLight.intensity = f * 24;
    if (dawn > .5 !== !!this.sunny) { this.sunny = dawn > .5; this.boltLight.color.set(this.sunny ? 0xffa45c : 0xb9cdff); this.strike(false); } if (this.sunny) this.boltLight.intensity = this.heat; // the same lamp does for the sun
    const night = this.clear.value = this.night; if (night > .5 !== !!this.mooned) { this.mooned = night > .5; this.boltLight.color.set(this.mooned ? 0x9fb8ea : 0xb9cdff); this.strike(false); } if (this.mooned) this.boltLight.intensity = 1.5 * night; // and for the moon
    // Lamps: a weak supply flickers, a storm swings them
    const wave = (b, k) => k <= 0 ? 0 : k >= 1 ? .94 + .06 * Math.sin(t * 9 + b * 5) * Math.sin(t * 3.1 + b) : k * Math.max(0, Math.sin(t * 23 + b * 7) * .5 + Math.sin(t * 7.3 + b * 3) * .5 + .35 + k * .5) ; air.uOffice.value = wave(3, L.office);
    if (this.needle) { const b = this.bulbs.find(b => b.kind === 'bulb'); b.x = this.needle.x; b.z = this.needle.z; b.drop = b.y - this.needle.y - .8; }
    for (const b of this.bulbs) { b.level = wave(b.beat, L[b.on]); if (b.drop) { const a = storm * .1, q = Math.sin(t * 1.25 + b.beat) * a + .008, p = Math.cos(t * 1.07 + b.beat * 2) * a * .7; b.lean[0] = p; b.lean[1] = q; b.at.set(b.x + Math.sin(q) * b.drop, b.y - Math.cos(q) * Math.cos(p) * b.drop, b.z - Math.sin(p) * b.drop); } }
    const O = this.o ??= new T.Object3D(), C = this.c ??= new T.Color();
    for (const x of this.fixtures) { x.list.forEach((b, i) => { O.position.set(b.x, b.y, b.z); O.rotation.set(b.lean[0], b.yaw ?? 0, b.lean[1]); const hang = x.kind === 'hang' ? 1.2 : 0; O.scale.set(1, b.drop - hang, 1); O.updateMatrix(); x.cable?.setMatrixAt(i, O.matrix); O.scale.set(1, 1, 1); if (x.kind === 'hang' || x.kind === 'bulb') O.translateY(hang - b.drop); O.updateMatrix(); for (const m of x.solid) m.setMatrixAt(i, O.matrix); C.copy(b.tint).multiplyScalar(b.level * 3).addScalar(.012); for (const m of x.glow) { m.setMatrixAt(i, O.matrix); m.setColorAt(i, C); } }); for (const m of x.all) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } }
    this.hanging.forEach((b, i) => { O.position.copy(b.at); O.rotation.set(b.lean[0], 0, b.lean[1]); O.scale.setScalar(b.kind === 'bulb' ? .55 : 1); O.updateMatrix(); this.cones.setMatrixAt(i, O.matrix); const k = b.level * (b.kind === 'bulb' ? .5 : 1); this.coneOn.setXYZ(i, b.tint.r * k, b.tint.g * k, b.tint.b * k); }); this.cones.instanceMatrix.needsUpdate = this.coneOn.needsUpdate = true;
    // The four real lights go to the nearest lamps and fade out before they are taken away
    const near = this.near ??= [...this.bulbs], px = eye.x + dir.x * 3, pz = eye.z + dir.z * 3; for (const b of near) b.d = b.level > .001 && this.reaches(b, room) ? Math.hypot(b.x - px, b.z - pz) : 1e3; near.sort((a, b) => a.d - b.d); const edge = near[4].d;
    this.pool.forEach((p, i) => { if (this.blink > .003) { const b = this.blinks[i], m = this.blinks[0], o = this.blinks[3]; /* a hand's breadth out from the van, or its own tin outshines the yard */ p.position.copy(b); p.position.x += Math.sign(b.x * 2 - m.x - o.x) * .34; p.position.z += Math.sign(b.z * 2 - m.z - o.z) * .4; p.color.setRGB(1, .30, .03); p.distance = 15; p.intensity = this.blink * 6; air.uLampAt.value[i].copy(p.position); air.uLampOn.value[i].copy(p.color).multiplyScalar(this.blink * .5); return; } /* they are brighter than any lamp out here */ const b = near[i], k = b.d > 900 ? 0 : clamp((edge - b.d) / 2.5, 0, 1); p.position.copy(b.at); if (b.drop) p.position.y -= .12; if (b.kind === 'cage') { const out = b.power > 40 ? 1.5 : .22; /* a strong one right at the wall burns a white hole into it */ p.position.x += Math.sin(b.yaw) * out; p.position.z += Math.cos(b.yaw) * out; } p.color.copy(b.tint); p.distance = b.reach; p.intensity = b.power * b.level * k; air.uLampAt.value[i].copy(p.position); air.uLampOn.value[i].copy(b.tint).multiplyScalar(p.intensity * .12); });
    this.spots.forEach((s, i) => { const p = s.b?.at ?? s.at, k = s.b ? s.b.level * (s.b.kind === 'hang' ? .5 : .55) : s.blink ? this.blink * .8 : L.van * 1.3 * soft(-dir.z * -1 + .4, -.2, .6); this.haloAt.setXYZW(i, p.x, p.y, p.z, s.size); if (s.b) this.haloOn.setXYZ(i, s.b.tint.r * k, s.b.tint.g * k, s.b.tint.b * k); else if (s.blink) this.haloOn.setXYZ(i, k, k * .36, k * .03); else this.haloOn.setXYZ(i, k, k * .8, k * .52); }); this.haloAt.needsUpdate = this.haloOn.needsUpdate = true;
    this.head.intensity = L.van * 80 + this.blink * 46; this.head.color.set(this.blink > L.van ? 0xff6a10 : 0xffd9a0); air.uVan.value = L.van; this.lens.visible = this.lens2.visible = L.van > 0 && this.vanBody.visible; this.lens.material.color.setRGB(9 * L.van + .01, 7.4 * L.van + .01, 5 * L.van + .01);
    // What is left when nothing shines: storm light from the windows, a little more where there are none
    const mill = L.mill >= 1 ? 1 : L.mill * .4, blind = room === 'plant' ? 1.4 : room === 'office' ? 1.1 : out ? 1.7 : 1, sky = this.sky; sky.color.setRGB(.2 + mill * .16 + dawn * .5, .3 + mill * .06 + dawn * .42, .55 - mill * .1 + dawn * .2); sky.groundColor.setRGB(.05 + mill * .2, .05 + mill * .1, .06 + mill * .03); if (room === 'office') { sky.color.lerp(C.setRGB(.8, .55, .3), .5 * L.office); }
    sky.intensity = (gloom * 1.15 + mill * .16 + air.uTorchOn.value * (BOUNCE[room] ?? .12) + L.office * (room === 'office' ? .5 : 0)) * blind + f * .5 + dawn * 1.5; const env = gloom * 3.4 + f * 5 + dawn * 6 + mill * .25; this.scene.environmentIntensity = env; for (const m of skins) m.envMapIntensity = env; this.look.field.envMapIntensity = env * .5;
    const F = HAZE[room] ?? .045, ease = 1 - Math.exp(-dt * 3); this.haze = lerp(this.haze ?? F, F * (1 - .5 * night) + dawn * .012, this.haze === undefined ? 1 : ease); if (this.fog.density > .001 || dt) this.thick.value = this.fog.density = this.haze; this.fog.color.setRGB(.0035 + gloom * .005 + mill * .007 + f * .014 + dawn * .155, .005 + gloom * .0085 + mill * .004 + f * .019 + dawn * .185, .008 + gloom * .016 + mill * .002 + f * .032 + dawn * .23);
    this.torch.shadow.autoUpdate = this.torch.intensity > .02; air.uTorch.value.copy(this.torch.position); air.uTorchDir.value.copy(this.torch.target.position).sub(this.torch.position).normalize(); air.uTorchOn.value = this.torch.intensity / 70;
    if (!this.settled) { this.settled = true; this.strike(false); }
  }
  /** Draws everything once, seen or not, so that no shader is built in the middle of a scare. A few things at a time, so the page never freezes. draw = your own way of drawing a frame. */
  async warm(draw, step) {
    const was = [], all = []; this.scene.traverse(o => { was.push([o, o.visible, o.frustumCulled]); o.frustumCulled = false; o.visible = !(o.isMesh || o.isPoints || o.isLine); if (!o.visible) all.push(o); });
    for (let i = 0; i < all.length; i += 8) { const some = all.slice(i, i + 8); for (const o of some) o.visible = true; this.strike(false); draw(); for (const o of some) o.visible = false; step((i + 8) / all.length); await breather(); }
    for (const [o, v, c] of was) { o.visible = v; o.frustumCulled = c; }
  }
  // Lamps shine through walls, so only the rooms you can look into get a real light
  reaches(b, room) { const a = b.room, D = this.doors; if (a === room) return true; if (a === 'hall') return room !== 'yard' && room !== 'dock' || D.dock > .01; if (a === 'yard') return room === 'yard' || room === 'front' || room === 'dock'; if (a === 'office') return room === 'hall' && this.eye.z > 5 || room === 'front'; return D[a] > .01 && room === 'hall' && Math.hypot(b.x - this.eye.x, b.z - this.eye.z) < 16 || room === a; }
}
