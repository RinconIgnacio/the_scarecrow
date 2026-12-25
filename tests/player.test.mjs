import test from 'node:test'; import assert from 'node:assert/strict';
const none = () => { }; globalThis.addEventListener = none; globalThis.document = { addEventListener: none, pointerLockElement: null }; globalThis.innerWidth = 800;
const { Player, AIR } = await import('../src/player.js'), L = await import('../src/layout.js'); for (const k in L.open) L.open[k] = true;
const DT = 1 / 60, bar = { n: 3, x: 0, z: 3.5, yaw: 0 }, made = () => Object.assign(new Player({}, { addEventListener: none }), { map: L.map }).put(0, 3.5), run = (p, s, f) => { for (let t = 0; t < s; t += DT) { p.update(DT); f?.(t); } return p; };

test('he hung her there: she can ride for a minute and not run out of breath', () => { let gasp = false; const p = made().hang(bar); run(p, 60, () => { gasp ||= p.gasp; }); assert.ok(p.still && !gasp && p.air > .9, `still ${p.still}, air ${p.air}`); });
test('until he has gone a few steps the keys do nothing, so W held down does not give her away', () => { const p = made().hang(bar); p.may = false; p.keys.add('KeyW'); run(p, 1); assert.ok(p.still && !p.moves); p.may = true; run(p, .5); assert.ok(!p.still); });
test('holding her breath herself does use it up', () => { let gasp = false; const p = made(); p.find = () => bar; p.hold = true; run(p, AIR + 1, () => { gasp ||= p.gasp; }); assert.ok(gasp); });
test('a pause in the middle of holding still does not let go of her, and is no rest either', () => {
  const p = made(); p.find = () => bar; p.hold = true; run(p, 3); const air = p.air; p.let(); run(p, 2); assert.ok(p.still && !p.moves, 'she let go'); assert.ok(p.air < air - .1, 'a pause must not give her breath'); p.keys.add('KeyW'); run(p, .5); assert.ok(!p.still, 'W lets go');
});
test('letting go before the pause stays let go', () => { const p = made(); p.find = () => bar; p.hold = true; run(p, 1); p.hold = false; run(p, .2); p.let(); run(p, .2); assert.ok(!p.still); });
