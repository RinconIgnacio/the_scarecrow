"""Continuous route runs in Chromium, desktop and emulated touch. Requires Playwright.

Builds a local-only route.html (like playtest.py), then plays N seeded runs per
input mode: collect the parts, return to the truck, hide when hunted. Fails if a
run gets stuck or the page throws. Escapes and captures are reported, not judged:
the scripted route does not estimate a person's success rate.

    python tests/route.py [--runs 4] [--seed 1] [--out route.html]
"""
import argparse
import subprocess
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
parser.add_argument("--runs", type=int, default=4)
parser.add_argument("--seed", type=int, default=1)
parser.add_argument("--out", type=Path, default=Path("route.html"))
args = parser.parse_args()

subprocess.run([sys.executable, root / "bundle.py", args.out], check=True)
html = args.out.read_text(encoding="utf8")
marker = "frame();\n}"
assert html.count(marker) == 1, "Game loop entry point changed"
html = html.replace(marker, (Path(__file__).with_name("route.js").read_text(encoding="utf8")) + "\n}")
args.out.write_text(html, encoding="utf8")

failed = False
with sync_playwright() as pw:
    browser = pw.chromium.launch(args=["--enable-unsafe-swiftshader"])
    for touch in (False, True):
        size = dict(width=390, height=844) if touch else dict(width=960, height=560)
        page = browser.new_page(viewport=size, has_touch=touch, is_mobile=touch)
        page.set_default_timeout(0)
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)[:200]))
        page.goto(f"{args.out.resolve().as_uri()}?runs={args.runs}&seed={args.seed}", wait_until="domcontentloaded")
        page.wait_for_function("document.body.children.length===1&&document.body.firstElementChild.tagName==='PRE'", polling=1000)
        text = page.locator("pre").text_content()
        print(text, flush=True)
        if errors or " route: " not in text or " 0 stuck" not in text:
            failed = True
            print("page errors:", errors[:3])
        page.close()
    browser.close()
sys.exit(1 if failed else 0)
