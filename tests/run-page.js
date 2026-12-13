// Opens a page built by tests/playtest.py in ego lite and prints the <pre> it leaves behind:
//   cd <repo> && python3 -m http.server 8951 --bind 127.0.0.1 &
//   python3 tests/playtest.py /tmp/x/playtest.html && cp it under the served folder, then
//   { echo 'const env={PAGE:"http://127.0.0.1:8951/.pt/playtest.html",TOUCH:"both"};'; cat tests/run-page.js; } | ego-browser nodejs 2>&1
// ego's Node has no process.env, so the caller prepends the `env` line (PAGE url, TOUCH "1" or "both").
const url = env.PAGE;
const task = await createTaskSpace("scarecrow page run " + Date.now());
try {
 for (const touch of env.TOUCH === "both" ? [false, true] : [env.TOUCH === "1"]) {
  const page = touch ? await task.newPage() : task.page("p1");
  await page.cdp("Emulation.setDeviceMetricsOverride", { width: 1280, height: 720, deviceScaleFactor: 1, mobile: touch });
  await page.cdp("Emulation.setTouchEmulationEnabled", touch ? { enabled: true, maxTouchPoints: 5 } : { enabled: false });
  await page.goto(url);
  // Poll from Node: waitForFunction rides requestAnimationFrame, which a background tab never runs.
  for (let i = 0; i < 300 && !await page.evaluate(() => !!document.querySelector("body > pre")); i++) await new Promise(r => setTimeout(r, 2000));
  console.log((touch ? "[touch] " : "[desktop] ") + await page.evaluate(() => document.querySelector("body > pre").textContent));
 }
} finally { await task.finish({ keep: [] }) }
