// Pacing lower bound per chapter. Runs inside the game's block, like checks.js:
//   python3 tests/playtest.py pacing.html pacing.js   (then serve it and open it, or use tests/run-page.js)
// For each chapter it loads the chapter like the game does (applyChapter), then walks the goals in
// order: the shortest path on the zone's own nav grid between consecutive goal spots at walking
// speed (3.2 m/s), the best order for collect goals, plus wait/survive/hold timers and cutscene lengths.
// shortcut: the nav grid is inflated by the creature's radius (.46 m), so crawl gaps only the
// player fits through are not counted; that makes some farm legs a little long, never short.
{
const lines=[];const log=t=>lines.push(t);
try{
const pacing=(()=>{
  const WALK = 3.2;
  const scene = n => (STORY.scenes[n] || []).reduce((t, s) => t + s.dur, 0);
  // Dijkstra on the half-metre nav grid, 8-connected; one full distance field per source cell.
  const fields = new Map(), nb = [1, -1, navSize, -navSize, navSize + 1, navSize - 1, -navSize + 1, -navSize - 1];
  function field(s) {
   if (fields.has(s)) return fields.get(s);
   const dist = new Float32Array(navCount).fill(Infinity), hd = new Float32Array(navCount * 4), hn = new Int32Array(navCount * 4);
   let size = 0;
   const push = (d, n) => { let i = size++; while (i) { const p = (i - 1) >> 1; if (hd[p] <= d) break; hd[i] = hd[p]; hn[i] = hn[p]; i = p } hd[i] = d; hn[i] = n };
   dist[s] = 0; push(0, s);
   while (size) {
    const d = hd[0], n = hn[0], ld = hd[--size], ln = hn[size]; let i = 0;
    for (;;) { let c = 2 * i + 1; if (c >= size) break; if (c + 1 < size && hd[c + 1] < hd[c]) c++; if (hd[c] >= ld) break; hd[i] = hd[c]; hn[i] = hn[c]; i = c }
    hd[i] = ld; hn[i] = ln;
    if (d > dist[n]) continue;
    for (let k = 0; k < 8; k++) {
     const m = n + nb[k]; if (walls[m]) continue;
     if (k > 3 && (walls[n + (k < 6 ? navSize : -navSize)] || walls[n + (k % 2 ? -1 : 1)])) continue;
     const nd = d + (k > 3 ? .7071 : .5); if (nd < dist[m]) { dist[m] = nd; push(nd, m) }
    }
   }
   fields.set(s, dist); return dist;
  }
  const path = (a, b) => field(walkableCell(a))[walkableCell(b)];
  const perms = a => a.length < 2 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p]));
  const rows = [];
  for (let i = 0; i < CAMPAIGN.length; i++) {
   CH = i; reset(true); applyChapter(); fields.clear();
   const c = chap(); let at = V3([spawnPoint(c).x, 0, spawnPoint(c).z]), walk = 0, timers = 0;
   const legs = [], missing = [];
   const spot = id => { const o = inter.find(o => id === "candado" ? o.kind === "padkey" : o.id === id); if (!o) missing.push(id); return o && V3([o.pos.x, 0, o.pos.z]) };
   const go = (to, label) => { if (!to) return; const d = path(at, to); legs.push(label + " " + (isFinite(d) ? d.toFixed(0) : "UNREACHABLE")); walk += isFinite(d) ? d : 0; at = to };
   for (const g of c.goals) {
    if (g.kind === "reach") { const p = g.at ? { x: g.at[0], z: g.at[1] } : Z.points[g.point]; go(V3([p.x, 0, p.z]), g.id) }
    else if (g.kind === "wait" || g.kind === "survive") timers += g.seconds;
    else if (g.kind === "collect") {
     const pts = g.ids.map(spot).filter(Boolean); let best = Infinity, order = null;
     for (const p of perms(pts.map((_, k) => k))) { let d = 0, from = at; for (const k of p) { d += path(from, pts[k]); from = pts[k] } if (d < best) { best = d; order = p } }
     for (const k of order || []) go(pts[k], g.id + ":" + g.ids[k]);
     timers += (g.hold || 0) * pts.length;
    } else if (g.kind === "exit") {
     const o = inter.find(o => o.kind === "exit" && (!g.item || o.id === g.item)); go(o && V3([o.pos.x, 0, o.pos.z]), g.id);
     if (g.spawn) at = V3([Z.spawns[g.spawn].x, 0, Z.spawns[g.spawn].z]);
    } else { go(spot(g.item || g.id), g.id); timers += g.hold || 0; if (g.kind === "use" && Z.use?.(g.id)) { rebuildZoneNav(); fields.clear() } }
   }
   const scenes = [].concat(c.intro || [], c.outro || [], c.harvest ? ["finale"] : [], c.goals.flatMap(g => g.scene || []), c.next ? [] : journey ? ["openRight","home"] : ["epilogue"]);
   const cut = scenes.reduce((t, n) => t + scene(n), 0);
   rows.push({ id: c.id, chapter: c.chapter, walkM: Math.round(walk), walkS: Math.round(walk / WALK), timers, cut: Math.round(cut), total: Math.round(walk / WALK + timers + cut), missing, legs });
  }
  return rows;
})();
 let sum = 0;
 for (const r of pacing) {
  sum += r.total;
  log(`Ch${r.chapter} ${r.id.padEnd(8)} walk ${String(r.walkM).padStart(5)} m = ${String(r.walkS).padStart(4)} s  timers ${String(r.timers).padStart(4)} s  cutscenes ${String(r.cut).padStart(3)} s  => ${(r.total / 60).toFixed(1)} min${r.missing.length ? "  MISSING " + r.missing.join(",") : ""}`);
  if (true) log("   " + r.legs.join(" | "));
 }
 log(`Total lower bound ${(sum / 60).toFixed(1)} min (x1.6 for real players = ${(sum * 1.6 / 60).toFixed(0)} min)`);
}catch(e){log(e.stack)}
const pre=document.createElement('pre');pre.textContent=lines.join('\n');document.body.replaceChildren(pre);
}
