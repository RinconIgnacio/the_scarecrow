"""Check the rendered title at a game URL. Requires Playwright and Chromium."""
import shutil
import sys
from playwright.sync_api import sync_playwright

url = sys.argv[1] if len(sys.argv)>1 else 'http://localhost:3000/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'),
                                 args=['--enable-unsafe-swiftshader'])
    for mode in ('normal','reduced','saved','fallback'):
        page = browser.new_page(viewport={'width':1280,'height':720})
        if mode == 'reduced':
            page.emulate_media(reduced_motion='reduce')
        if mode == 'saved':
            page.add_init_script("localStorage.setItem('the-scarecrow.steady','true')")
        if mode == 'fallback':
            page.add_init_script("""HTMLMediaElement.prototype.play=()=>Promise.reject(Error('blocked'));
                const read=CanvasRenderingContext2D.prototype.getImageData;
                CanvasRenderingContext2D.prototype.getImageData=function(...args){
                    if(this.canvas.id==='title-cover-motion')throw Error('blocked');
                    return read.apply(this,args);
                };""")
        page.goto(url,wait_until='domcontentloaded')
        def wait(state):
            page.wait_for_selector(f'#start[data-cover-motion="{state}"]',state='attached')
        def coat():
            return page.screenshot(clip={'x':785,'y':420,'width':180,'height':165})
        if mode in ('saved','reduced'):
            wait('reduced')
            assert page.locator('#coverVideo').is_hidden()
            page.click('#coverToggle')
        wait('canvas' if mode=='fallback' else 'video')
        before = coat()
        page.wait_for_timeout(650)
        assert before != coat(), 'No change in rendered cloth'
        page.click('#coverToggle')
        wait('reduced')
        assert page.evaluate("document.querySelector('#coverVideo').paused")
        assert page.is_hidden('#title-cover-motion')
        if mode=='saved':
            assert page.is_checked('#steady'), 'Title playback changed camera settings'
        print(mode,'passed',flush=True)
        page.close()
    browser.close()
