// Screenshots and layout checks for the station zone, driven through ego lite (the shared agent browser):
//   cd <repo> && python3 -m http.server 8932 --bind 127.0.0.1 &
//   ego-browser nodejs 2>&1 < tests/station-shots.js
// Writes PNGs to /Users/andy/src/scarecrow-shots/station/ and prints errors, triangles and check results.
const out = "/Users/andy/src/scarecrow-shots/station/";
const NAME = "station zone preview";
const entry = (await listTaskSpaces()).find((s) => s.name === NAME);
const task = !entry ? await createTaskSpace(NAME) : entry.ownership === "user" ? await claimTaskSpace(NAME) : await useTaskSpace(NAME);
const page = task.page("p1");
await page.cdp("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
await page.goto("http://127.0.0.1:8932/tests/station-preview.html" + (globalThis.TOUCH ? "?touch" : ""));
await page.waitForFunction(() => window.zone && window.modelsPending() === 0, undefined, { timeout: 60000 });
const shots = [
 // name, x, y, z, yaw (0 faces -Z), pitch, power on, flashlight
 ["street-church", 3, 1.62, -6, 2.6, .28, true],
 ["street-station", 8, 1.62, 4.5, .95, .02, true],
 ["office", 1.4, 1.62, -9.4, 1.25, -.08, true],
 ["cells", -2.8, 1.62, -16.4, 1.95, -.1, true],
 ["prisoner", -6.2, 1.5, -16.4, 0, -.12, true],
 ["records", 4.7, 1.62, -13.9, -2.45, -.1, true],
 ["interview", -.3, 1.62, -18.2, .15, -.18, true],
 ["generator-shed", 0, 1.62, -30.2, 0, -.3, true, true],
 ["alley", 13.5, 1.62, -27.5, 1.2, -.05, true, true],
 ["power-off", 1.4, 1.62, -9.4, 1.25, -.08, false],
 ["power-off-exit", 9.8, 1.62, -16.4, 0, -.05, false],
];
for (const [name, x, y, z, yaw, pitch, power, torch] of shots) {
 await page.evaluate(([x, y, z, yaw, pitch, power, torch]) => { zone.setPower(power); flash(torch); view(x, y, z, yaw, pitch) }, [x, y, z, yaw, pitch, power, !!torch]);
 await page.waitForTimeout(500);
 await page.screenshot({ path: out + name + ".png" });
}
const result = await page.evaluate(() => {
 const c = checkStation(zone);
 return { errors: __errors, builtHidden, triangles: triangles(), lights: zone.lights.length, ok: c.ok, fails: c.fails, reachedCells: c.reachedCells,
  api: { bell: !!zone.bell?.isObject3D, prisoner: !!zone.prisoner?.isObject3D, cruiser: !!zone.cruiser?.isObject3D, setPower: typeof zone.setPower, roofs: zone.roofs.length },
  // The check must bite: wall off the interview doorway and expect the interview goals to fail.
  doorTest: (() => { zone.cols.push({ x0: -2, x1: 0, z0: -17.7, z1: -17.3 }); const f = checkStation(zone).fails; zone.cols.pop(); return f })(),
  rows: c.rows.map(r => r.map(v => typeof v === "number" ? +v.toFixed(2) : v).join(" ")) };
});
console.log(JSON.stringify(result, null, 1));
await task.finish({ keep: [] });
