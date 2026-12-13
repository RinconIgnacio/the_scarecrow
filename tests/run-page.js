// One page run in ego lite for tests/probes.py, which serves the page and pipes this file to `ego-browser nodejs`
// behind a line `const env = { SPACE, url, mode, w, h, timeout }` (ego's Node has no process.env).
// Opens url in a new tab of the task space SPACE, waits up to `timeout` seconds for the <pre> the in-page
// script leaves as the only child of <body>, and prints "@@RUN " + JSON: { text } or { error }.
// mode "touch" is a phone (coarse pointer, touch events); the other modes differ only in the page served.
const task = await useTaskSpace(env.SPACE), page = await task.newPage();
const touch = env.mode === "touch", origin = new URL(env.url).origin, end = Date.now() + env.timeout * 1000;
const sleep = ms => new Promise(r => setTimeout(r, ms));
// A page whose script never ends answers nothing, and evaluate has no timeout of its own.
const soon = p => { let t; return Promise.race([p, new Promise((_, no) => { t = setTimeout(() => no(new Error("no answer from the page")), 15000) })]).finally(() => clearTimeout(t)) };
const wipe = () => soon(page.cdp("Storage.clearDataForOrigin", { origin, storageTypes: "local_storage" }));
const out = {};
try {
 await page.cdp("Emulation.setDeviceMetricsOverride", { width: env.w, height: env.h, deviceScaleFactor: 1, mobile: touch });
 await page.cdp("Emulation.setTouchEmulationEnabled", touch ? { enabled: true, maxTouchPoints: 5 } : { enabled: false });
 await wipe();
 // A script that runs to its end while the page loads keeps goto waiting until then.
 await page.goto(env.url, { timeout: end - Date.now() });
 // Poll from Node: waitForFunction rides requestAnimationFrame, which a background tab never runs.
 // evaluate throws while a script reloads its page. Image data is cut: it is megabytes nobody reads.
 const read = () => soon(page.evaluate(() => ({
  text: document.querySelector("body > pre")?.textContent.replace(/(data:image\/\w+;base64,)[\w+\/=]{99,}/g, "$1(cut)"),
  error: window.pageError }))).catch(() => ({}));
 let got = await read();
 // pageError is set by the served page when a script throws; 5 s later with no <pre>, nothing more will come.
 for (let since = 0; got.text == null && Date.now() < end && !(got.error && Date.now() - (since ||= Date.now()) > 5000); got = await read()) await sleep(1000);
 if (got.text == null) out.error = got.error ? "the page threw: " + got.error : "no <pre> after " + env.timeout + " s";
 else out.text = got.text;
} catch (e) { out.error = String(e?.message || e).split("\n")[0] }
finally { await wipe().catch(() => {}); await soon(page.close()).catch(() => {}) }
console.log("@@RUN " + JSON.stringify(out));
