// Screenshots and checks for the crypt zone, driven through ego lite (the shared agent browser):
//   cd <repo> && python3 -m http.server 8931 --bind 127.0.0.1 &
//   ego-browser nodejs 2>&1 < tests/crypt-shots.js
// Writes PNGs to /Users/andy/src/scarecrow-shots/crypt/ and prints errors, stats and check results.
const out = "/Users/andy/src/scarecrow-shots/crypt/";
const NAME = "crypt zone preview";
const entry = (await listTaskSpaces()).find((s) => s.name === NAME);
const task = !entry ? await createTaskSpace(NAME) : entry.ownership === "user" ? await claimTaskSpace(NAME) : await useTaskSpace(NAME);
const page = task.page("p1");
await page.cdp("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
await page.goto("http://127.0.0.1:8931/tests/crypt-preview.html");
await page.waitForFunction(() => window.ready && window.stats, undefined, { timeout: 30000 });
await page.evaluate(() => window.ready);
const shots = [
 // name, x, y, z, yaw (0 faces -Z), pitch, mode
 ["01-start", 0, 1.62, .9, 0, -.2, {}],
 ["01-start-up", 0, 1.5, .3, 0, 1.25, {}],
 ["02-larder", .4, 1.62, -16.6, .35, -.04, { beam: true }],
 ["02-larder-nv", .4, 1.62, -16.6, .35, -.04, { nv: true, beam: true }],
 ["03-effigies", 19.4, 1.62, -22.3, -1.57, .02, { beam: true }],
 ["03-effigies-nv", 19.4, 1.62, -22.3, -1.57, .02, { nv: true, beam: true }],
 ["03-jacket", 26.1, 1.55, -22.4, -1.57, -.05, { nv: false, beam: true }],
 ["04-junction", 23.25, 1.62, -42.5, 0, 0, { beam: true }],
 ["04-junction-nv", 23.25, 1.62, -42.5, 0, 0, { nv: true, beam: true }],
 ["05-lamp-lit", 44, 1.62, -46, -.48, .05, { nv: false, beam: false, lamp: true }],
 ["05-root-shaft", 43.75, 1.62, -30.5, Math.PI, .2, { beam: false }],
 ["06-cellar", 58.45, 1.62, -22.3, Math.atan2(-2.75, -.6), -.05, { beam: true }],
 ["06-cellar-nv", 58.45, 1.62, -22.3, Math.atan2(-2.75, -.6), -.05, { nv: true, beam: true }],
];
for (const [name, x, y, z, yaw, pitch, mode] of shots) {
 await page.evaluate(([x, y, z, yaw, pitch, mode]) => { setMode(Object.assign({ nv: false, beam: false }, mode)); look(x, y, z, yaw, pitch); frame(.5); frame(.016) }, [x, y, z, yaw, pitch, mode]);
 await page.screenshot({ path: out + name + ".png" });
}
const result = await page.evaluate(() => { const c = checkCrypt(zone); return { errors: __errors, stats: stats(), fail: c.fail, pass: c.pass } });
console.log(JSON.stringify(result, null, 1));
await task.finish({ keep: [] });
