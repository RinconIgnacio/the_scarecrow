"""Smoke-test the unmodified local or deployed build in Chromium."""
import argparse
from pathlib import Path
import shutil
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("url", nargs="?", default="http://localhost:3000/")
parser.add_argument("--images", type=Path, help="Save rendered evidence outside the checkout")
args = parser.parse_args()
if args.images:
    args.images.mkdir(parents=True, exist_ok=True)


def launch(browser, touch):
    mode = "touch" if touch else "desktop"
    size = dict(width=390, height=844) if touch else dict(width=960, height=560)
    page = browser.new_page(viewport=size, has_touch=touch, is_mobile=touch)
    page.set_default_timeout(90000)
    errors = []
    models = {"creeper-mobile.glb" if touch else "creeper.glb", "hands.glb", "traveler.glb"}

    def response(r):
        path = urlsplit(r.url).path
        if r.status >= 400:
            errors.append(f"{r.status} {path}")
        elif r.ok:
            models.discard(Path(path).name)

    def photo(name):
        if args.images:
            page.screenshot(path=args.images / f"{mode}-{name}.jpg", quality=92)

    page.on("pageerror", lambda error: errors.append(str(error)[:180]))
    page.on("response", response)
    page.goto(args.url, wait_until="domcontentloaded")
    page.wait_for_function("['video','canvas'].includes(document.getElementById('start').dataset.coverMotion)")
    page.wait_for_selector('#go[aria-busy="false"]:enabled')
    assert not models, f"Missing actor downloads {models}"
    assert page.locator("#go > span:visible").text_content().strip() in ("Jugar", "Play")
    photo("title")
    page.locator("#go").click()
    page.wait_for_selector("body.cine")
    if touch:
        page.locator("#skip").tap()
    else:
        page.keyboard.press("Space")
    page.wait_for_selector("#hud:not([hidden])")
    page.wait_for_function("document.querySelector('#game canvas').width > 0")
    photo("road")
    if touch:
        page.locator("#tbP").tap()
    else:
        page.keyboard.press("Escape")
    page.wait_for_selector("#pause:not(.hide) #fieldMap")
    photo("map")
    assert not errors, errors
    page.close()
    print(mode, "passed actors, title, start, skip, HUD and map", flush=True)


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"),
                                 args=["--enable-unsafe-swiftshader"])
    for touch in (False, True):
        launch(browser, touch)
    browser.close()
