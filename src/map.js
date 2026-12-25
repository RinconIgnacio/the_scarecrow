// A place in numbers: who can walk where, who can see whom, and the shortest way round. No graphics. Every place makes one of these, tested in tests/.
export const HANG = { bar: 1.78, eye: 1.66, lift: .3 }; // on a crossbar: how high the arms go, where the eyes end up, how far the feet leave the floor
const inside = (r, x, z, m) => x > r.x0 + m && x < r.x1 - m && z > r.z0 + m && z < r.z1 - m;
const gate = (d, x, z, m) => d.along === 'z' ? x > d.x0 + m && x < d.x1 - m && z > d.z0 - m - .05 && z < d.z1 + m + .05 : z > d.z0 + m && z < d.z1 - m && x > d.x0 - m - .05 && x < d.x1 + m + .05;
/** ROOM: { name: { x0, x1, z0, z1, h } }. DOOR: the same, with along: the axis you walk through it. extra: rectangles where rooms run into each other without a wall. open: { door: true }, the story changes it.
 *  BOXES: solid things [centre x, z, size x, z, height]. POSTS: [{ x, z }], a hand thick. crosses(ax, az, bx, bz): how many rows of hanging bodies a line goes through. near: a corner that close to the goal is as good as the goal, metres. low: the names of boxes she can get under on her haunches. */
export function makeMap({ ROOM, DOOR = {}, BOXES = {}, POSTS = [], extra = [], open = {}, crosses = () => 0, near: close = 4.2, low = [] }) {
  const free = (x, z, m = .3) => { for (const k in ROOM) if (inside(ROOM[k], x, z, m)) return true; for (const r of extra) if (inside(r, x, z, m)) return true; for (const k in DOOR) if (open[k] && gate(DOOR[k], x, z, m)) return true; return false; };
  const roomAt = (x, z) => Object.keys(ROOM).find(k => inside(ROOM[k], x, z, -.001)) ?? Object.keys(DOOR).find(k => gate(DOOR[k], x, z, 0)) ?? null;
  function push(x, z, m, down = false) { // out of the furniture, the shortest way
    for (const k in BOXES) {
      if (down && low.includes(k)) continue;
      const [bx, bz, w, d] = BOXES[k], hx = w / 2 + m, hz = d / 2 + m, dx = x - bx, dz = z - bz;
      if (Math.abs(dx) < hx && Math.abs(dz) < hz) { if (hx - Math.abs(dx) < hz - Math.abs(dz)) x = bx + Math.sign(dx || 1) * hx; else z = bz + Math.sign(dz || 1) * hz; }
    }
    for (const p of POSTS) { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz), r = .12 + m; if (d < r && d > 1e-6) { x = p.x + dx / d * r; z = p.z + dz / d * r; } }
    return [x, z];
  }
  /** Where you end up when you try to step from x0, z0 to x, z. */
  function walk(x0, z0, x, z, m = .3, down = false) {
    if (!free(x, z, m)) { if (free(x, z0, m)) z = z0; else if (free(x0, z, m)) x = x0; else { x = x0; z = z0; } }
    const [a, b] = push(x, z, m, down); return free(a, b, m) ? [a, b] : [x0, z0];
  }
  /** What is over her head, if she got under something. */
  const under = (x, z, m = .12) => low.find(k => { const [bx, bz, w, d] = BOXES[k]; return Math.abs(x - bx) < w / 2 + m && Math.abs(z - bz) < d / 2 + m; }) ?? null;
  /** Can you see from a to b? Walls and shut doors stop it, tall furniture too. Hanging bodies do not. */
  function clear(ax, az, bx, bz, tall = 1.5, m = 0) {
    const d = Math.hypot(bx - ax, bz - az), n = Math.max(2, Math.ceil(d / .15)), x0 = Math.min(ax, bx) - m, x1 = Math.max(ax, bx) + m, z0 = Math.min(az, bz) - m, z1 = Math.max(az, bz) + m, near = []; for (const k in BOXES) { const b = BOXES[k]; if (b[4] > tall && b[0] + b[2] / 2 > x0 && b[0] - b[2] / 2 < x1 && b[1] + b[3] / 2 > z0 && b[1] - b[3] / 2 < z1) near.push(b); } // only what stands along the line
    for (let i = 0; i <= n; i++) {
      const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n; if (!free(x, z, m)) return false;
      for (const [cx, cz, w, e] of near) if (Math.abs(x - cx) < w / 2 + m && Math.abs(z - cz) < e / 2 + m) return false;
    }
    return true;
  }

  // Ways round: corners you can walk between, and what it costs
  const NODE = {}, WAYS = {}, node = (k, x, z) => { NODE[k] = [x, z]; WAYS[k] = {}; }, way = (a, b, more = 0) => { WAYS[a][b] = WAYS[b][a] = Math.hypot(NODE[a][0] - NODE[b][0], NODE[a][1] - NODE[b][1]) + more; };
  const path = (a, b, c, d) => clear(a, b, c, d, 0, .28); // wide enough for a body
  /** Shortest list of points from here to there, going round the walls and the rows. */
  function route(x0, z0, x1, z1) {
    const rows = crosses(x0, z0, x1, z1), straight = path(x0, z0, x1, z1) ? Math.hypot(x1 - x0, z1 - z0) + rows * 14 : 1e9; if (straight < 1e9 && !rows) return [[x1, z1]];
    const dist = {}, from = {}, todo = new Set(Object.keys(NODE)), end = {}, near = (x, z, k) => Math.hypot(NODE[k][0] - x, NODE[k][1] - z);
    for (const k in NODE) { const d = near(x0, z0, k); dist[k] = d < 16 && path(x0, z0, ...NODE[k]) ? d + crosses(x0, z0, ...NODE[k]) * 14 : 1e9; const e = near(x1, z1, k); if (e < 16 && path(x1, z1, ...NODE[k])) end[k] = e + crosses(x1, z1, ...NODE[k]) * 14; }
    while (todo.size) {
      let k = null; for (const q of todo) if (k === null || dist[q] < dist[k]) k = q; if (dist[k] >= 1e9) break; todo.delete(k);
      for (const q in WAYS[k]) { const d = dist[k] + WAYS[k][q]; if (d < dist[q] && path(...NODE[k], ...NODE[q])) { dist[q] = d; from[q] = k; } }
    }
    let best = null; for (const k in end) if (dist[k] < 1e9 && (best === null || dist[k] + end[k] < dist[best] + end[best])) best = k; if (!best || straight <= dist[best] + end[best] + 1e-6) return [[x1, z1]]; /* through a row, if the way round is that much longer. Not only from a corner: one step on he would be sent back to it */
    const out = [[x1, z1]]; for (let k = best; k; k = from[k]) out.unshift(NODE[k]); return out;
  }
  /** The next point to walk to: the furthest one on the way that you could walk straight to. */
  function next(x, z, tx, tz) { const r = route(x, z, tx, tz); let i = 0; while (i + 1 < r.length && path(x, z, ...r[i + 1]) && !crosses(x, z, ...r[i + 1])) i++; return r[i]; }
  /** Where the red cross goes for somebody at x, z: on the thing itself if she can see it, else on the next corner on the way to tx, tz. A corner she stands on is behind her. */
  function guide(x, z, [ex, , ez], tx, tz) {
    let way = next(x, z, tx, tz); if (Math.hypot(way[0] - x, way[1] - z) < .9) way = next(...way, tx, tz); return clear(x, z, ex, ez, 1.5) || Math.hypot(way[0] - ex, way[1] - ez) < close ? null : way;
  }
  return { ROOM, DOOR, BOXES, POSTS, NODE, WAYS, open, free, roomAt, push, walk, under, clear, node, way, route, crosses, next, guide };
}
