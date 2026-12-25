// A woollen blanket on a bed: threads that can only pull, what lies under it, and claws that can take hold of it. Numbers are metres in the bed's own room: x across, y up from the mattress, z from the pillow to the feet.
import * as T from 'three';

const { abs, exp, hypot, max, min, sqrt } = Math, clamp = (v, a, b) => max(a, min(b, v)), THICK = .014, STEP = 1 / 90, FINE = 2;

export class Blanket {
  /**
   * wide, long: the cloth. from: where its upper edge lies. bed: half its width and its length.
   * under: what lies beneath, as [ax, ay, az, bx, by, bz, r]. dents: where somebody sits or stands on the bed, as { x, z, r, k } with k the depth
   */
  constructor(paint, { wide = 1.66, long = 1.72, from = .42, bed = [.55, 2], under = [], cols = 27, rows = 28 } = {}) {
    const n = cols * rows; Object.assign(this, { wide, long, from, bed, under, cols, rows, n, dents: [], grips: new Map(), pins: new Map(), drawn: 0, awake: 0, left: 0 }); // pins: grips that stay where they are and wake nobody
    this.p = new Float32Array(n * 3); this.q = new Float32Array(n * 3); this.made = new Float32Array(n * 3);
    // Threads: along, across, both diagonals, and every second point against sharp folds
    const L = this.threads = [], a = wide / (cols - 1), b = long / (rows - 1), tie = (i, j, di, dj, soft) => { const I = i + di, J = j + dj; if (I >= 0 && I < cols && J < rows) L.push([j * cols + i, J * cols + I, hypot(di * a, dj * b), soft]); };
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { tie(i, j, 1, 0, 1); tie(i, j, 0, 1, 1); tie(i, j, 1, 1, .5); tie(i, j, -1, 1, .5); tie(i, j, 2, 0, .16); tie(i, j, 0, 2, .16); }
    const w = this.w = (cols - 1) * FINE + 1, h = this.h = (rows - 1) * FINE + 1, g = this.geometry = new T.BufferGeometry(), uv = new Float32Array(w * h * 2), index = [];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { uv[(j * w + i) * 2] = i / (w - 1) * wide; uv[(j * w + i) * 2 + 1] = -j / (h - 1) * long; if (i < w - 1 && j < h - 1) { const o = j * w + i; index.push(o, o + w, o + 1, o + 1, o + w, o + w + 1); } }
    g.setAttribute('position', this.pos = new T.BufferAttribute(new Float32Array(w * h * 3), 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('normal', this.nor = new T.BufferAttribute(new Float32Array(w * h * 3), 3).setUsage(T.DynamicDrawUsage)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(index); g.boundingSphere = new T.Sphere(new T.Vector3(0, 0, 1.2), 2.2);
    this.mesh = new T.Mesh(g, paint); this.mesh.castShadow = this.mesh.receiveShadow = true; this.lay();
  }
  /** Spread over the bed, as she left it. */
  lay() {
    const { p, q, cols, rows, wide, long, from, under, bed: [half, end] } = this;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const o = (j * cols + i) * 3, x = (i / (cols - 1) - .5) * wide, z = from + j / (rows - 1) * long, over = max(abs(x) - half, z - end, 0); let y = THICK; for (const c of under) { const t = clamp((z - c[2]) / (c[5] - c[2] || 1), 0, 1), d = hypot(x - c[0] - (c[3] - c[0]) * t, z - c[2] - (c[5] - c[2]) * t); if (d < c[6]) y = max(y, c[1] + (c[4] - c[1]) * t + sqrt(c[6] ** 2 - d * d) + THICK); } p[o] = clamp(x, -half - .02, half + .02); p[o + 1] = over ? -over : y; p[o + 2] = min(z, end + .02); } q.set(p); // what is too long hangs down already
    this.grips.clear(); this.dents.length = 0; for (let t = 0; t < 70; t++) this.step(t < 50 ? .9 : .7); this.made.set(p); this.awake = 0; this.draw();
  }
  /** Back to how it was made. */
  reset() { this.p.set(this.made); this.q.set(this.made); this.grips.clear(); this.dents.length = 0; this.awake = 0; this.draw(); }
  /** Somebody takes hold of it at (u, v), 0..1 across and along. to moves, and the cloth goes with it. to = null lets go. */
  grip(name, u = .5, v = 0, to = null, r = .05) {
    if (!to) { this.grips.delete(name); this.awake = 2; return; } let g = this.grips.get(name); if (!g) { const { cols, rows, wide, long } = this, hold = []; for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const x = (i / (cols - 1) - u) * wide, z = (j / (rows - 1) - v) * long; if (hypot(x, z) < max(r, .036)) hold.push([(j * cols + i) * 3, x, z]); } g = { hold, to }; this.grips.set(name, g); }
    g.to = to; this.awake = 2;
  }
  /** Like grip, but it holds still: a fist at the hem, an edge that has ridden up. reset() leaves it alone. */
  pin(name, u, v, to, r) { this.grip(name, u, v, to, r); this.pins.set(name, this.grips.get(name)); this.grips.delete(name); }
  /** So many steps at once, for a new way to lie. keep: from now on this is how it was made. */
  settle(n, keep = true) { while (n--) this.step(.9); this.q.set(this.p); if (keep) this.made.set(this.p); this.awake = 0; this.draw(); }
  /** How far the mattress has sunk here. */
  sunk(x, z) { let y = 0; for (const d of this.dents) y -= d.k * exp(-((x - d.x) ** 2 + (z - d.z) ** 2) / (d.r * d.r)); return y; }
  step(keep = .985) {
    const { p, q, n, threads, under, bed: [half, end] } = this, g = 9.8 * STEP * STEP;
    for (let i = 0; i < n; i++) { const o = i * 3; for (let k = 0; k < 3; k++) { const v = p[o + k], d = (v - q[o + k]) * keep; q[o + k] = v; p[o + k] = v + d; } p[o + 1] -= g; }
    for (let r = 0; r < 7; r++) {
      for (const [a, b, len, soft] of threads) { const A = a * 3, B = b * 3, x = p[B] - p[A], y = p[B + 1] - p[A + 1], z = p[B + 2] - p[A + 2], d = sqrt(x * x + y * y + z * z) || 1e-6, m = (d - len) / d * .5 * (d > len ? soft : soft * .22); /* cloth pulls, but it does not push */ p[A] += x * m; p[A + 1] += y * m; p[A + 2] += z * m; p[B] -= x * m; p[B + 1] -= y * m; p[B + 2] -= z * m; }
      for (const l of [this.pins, this.grips]) for (const h of l.values()) for (const [o, x, z] of h.hold) { p[o] = h.to.x + x * .45; p[o + 1] = h.to.y; p[o + 2] = h.to.z + z * .45; }
      if (r % 2 === 0) for (let i = 0; i < n; i++) { const o = i * 3; let rubs = 0;
        for (const c of under) { const ex = c[3] - c[0], ey = c[4] - c[1], ez = c[5] - c[2], px = p[o] - c[0], py = p[o + 1] - c[1], pz = p[o + 2] - c[2], t = clamp((px * ex + py * ey + pz * ez) / (ex * ex + ey * ey + ez * ez || 1), 0, 1), dx = px - ex * t, dy = py - ey * t, dz = pz - ez * t, d = sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, w = c[6] + THICK; if (d < w) { const m = w / d - 1; p[o] += dx * m; p[o + 1] += dy * m; p[o + 2] += dz * m; rubs = .5; } }
        // The mattress with its round edges, and the floor half a metre below
        const x = p[o], z = p[o + 2], ox = abs(x) - half, oz = max(z - end, -z), top = THICK + this.sunk(x, z); if (ox < 0 && oz < 0) { if (p[o + 1] < top && p[o + 1] > top - .16) { const side = max(ox, oz); if (side > -.03 && p[o + 1] < top - .03) { if (ox > oz) p[o] = (x < 0 ? -1 : 1) * (half + THICK); else p[o + 2] = z > 1 ? end + THICK : -THICK; } else p[o + 1] = top; rubs = .55; } else if (p[o + 1] <= top - .16) { if (ox > oz) p[o] = (x < 0 ? -1 : 1) * (half + THICK); else p[o + 2] = z > 1 ? end + THICK : -THICK; } }
        if (p[o + 1] < -.52) { p[o + 1] = -.52; rubs = .8; } if (rubs) { q[o] += (p[o] - q[o]) * rubs; q[o + 2] += (p[o + 2] - q[o + 2]) * rubs; } }
    }
  }
  /** Moves only while somebody moves it. */
  update(dt) { if (this.grips.size || this.dents.some(d => d.k !== d.was)) { this.awake = 2; for (const d of this.dents) d.was = d.k; } if (this.awake <= 0) return; this.awake -= dt; this.left = min(this.left + dt, .05); while (this.left >= STEP) { this.left -= STEP; this.step(); } this.draw(); }
  /** Twice as fine as the threads, and round. */
  draw() {
    const { p, cols, rows, w, h } = this, P = this.pos.array, N = this.nor.array, at = (i, j, k) => p[(clamp(j, 0, rows - 1) * cols + clamp(i, 0, cols - 1)) * 3 + k];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const I = i >> 1, J = j >> 1, o = (j * w + i) * 3, u = i & 1, v = j & 1; for (let k = 0; k < 3; k++) { const row = J_ => u ? (9 * (at(I, J_, k) + at(I + 1, J_, k)) - at(I - 1, J_, k) - at(I + 2, J_, k)) / 16 : at(I, J_, k); P[o + k] = v ? (9 * (row(J) + row(J + 1)) - row(J - 1) - row(J + 2)) / 16 : row(J); } }
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const l = (j * w + max(i - 1, 0)) * 3, r = (j * w + min(i + 1, w - 1)) * 3, a = (max(j - 1, 0) * w + i) * 3, b = (min(j + 1, h - 1) * w + i) * 3, ux = P[r] - P[l], uy = P[r + 1] - P[l + 1], uz = P[r + 2] - P[l + 2], vx = P[b] - P[a], vy = P[b + 1] - P[a + 1], vz = P[b + 2] - P[a + 2], x = vy * uz - vz * uy, y = vz * ux - vx * uz, z = vx * uy - vy * ux, d = hypot(x, y, z) || 1, o = (j * w + i) * 3; N[o] = x / d; N[o + 1] = y / d; N[o + 2] = z / d; }
    this.pos.needsUpdate = this.nor.needsUpdate = true; this.drawn++;
  }
}

/** Somebody on her back, legs a little apart and toes up. */
export const LIES = [[-.08, .10, .40, -.07, .09, .95, .115], [.08, .10, .40, .07, .09, .95, .115], [-.09, .085, .95, -.11, .10, 1.38, .078], [.09, .085, .95, .11, .10, 1.38, .078], [-.11, .09, 1.38, -.12, .065, 1.74, .056], [.11, .09, 1.38, .12, .065, 1.74, .056], [-.12, .06, 1.76, -.16, .19, 1.80, .042], [.12, .06, 1.76, .16, .19, 1.80, .042]];
