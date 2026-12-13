// Screenshots of the round-2 campaign beats through ego lite:
//   python3 tests/playtest.py .pt/shots.html shots.js && serve the repo on 8951, then
//   ego-browser nodejs 2>&1 < tests/beat-shots.js     -> /Users/andy/src/scarecrow-shots/r2/beat-*.png
const out = "/Users/andy/src/scarecrow-shots/r2/";
const task = await createTaskSpace("scarecrow beats " + Date.now());
try {
 const page = task.page("p1");
 await page.cdp("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
 await page.goto("http://127.0.0.1:8951/.pt/shots.html");
 for (let i = 0; i < 60 && !await page.evaluate(() => typeof window.beat === "function"); i++) await new Promise(r => setTimeout(r, 1000));
 await new Promise(r => setTimeout(r, 4000)); // models
 const beats = [
  // name, chapter, goal, [x, z, yaw (0 faces -Z), pitch], setup source
  ["ch1-ruts-sack", "chapel", "reloj", [70.4, -94.6, 0, -.45]],
  ["ch1-chapel-search", "chapel", "bar", [-15.2, -68.6, .7, -.25], "o=>{const p=o.itemFor('banca');o.useGoal('banca')}"],
  ["ch1-pry-grate", "chapel", "pry", [-7.1, -74.6, 1.05, -.6]],
  ["ch1-nico-road", "chapel", "nico", [-4, -66, -2.6, 0]],
  ["ch2-torch", "drain", "torch", [0, .6, 2.6, -.5]],
  ["ch2-key-search", "drain", "key", [19.8, -18.6, -1.57, -.05]],
  ["ch2-gate-open", "drain", "bidon", [23.25, -51.5, 0, -.1], "o=>{for(let i=0;i<120;i++)o.Z.update(1/30,i/30)}"],
  ["ch3-boards", "house", "siege", [-33, 31, -1.2, -.05]],
  ["ch3-photos", "house", "board", [-26.6, 27.4, -1.4, 0]],
  ["ch5-blink", "wings", "blink1", [48, -25, -.76, .02]],
  ["ch5-nico-follow", "wings", "camp", [-46, 69, 0, -.2], "o=>{o.story.nico.position.set(-46.3,0,67.3);o.story.nico.rotation.y=Math.PI}"],
  ["ch6-cigarettes", "station", "cigarros", [8.4, -11, -2.3, -.45]],
  ["ch6-reyes-torch", "station", "linterna", [4.6, -16.2, -1.6, -.35]],
  ["ch7-street-bell", "bell", "church", [6, -2, 2.8, .25]],
 ];
 const log = [];
 for (const [name, id, goal, pose, setup] of beats) {
  const r = await page.evaluate(([id, goal, pose, setup]) => beat(id, goal, pose, setup && eval(setup)), [id, goal, pose, setup || null]);
  await page.evaluate(() => tick(4));
  await page.screenshot({ path: out + "beat-" + name + ".png" });
  log.push(name + " " + JSON.stringify(r));
 }
 log.push("errors " + JSON.stringify(await page.evaluate(() => (window.__errors || []).slice(0, 5))));
 console.log(log.join("\n"));
} finally { await task.finish({ keep: [] }) }
