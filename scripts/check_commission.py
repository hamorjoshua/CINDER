"""Optional browser acceptance test. Build dist, then run with Python Playwright and Chromium."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
import shutil
from tempfile import TemporaryDirectory
from threading import Thread

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check(browser, url, width, height, reduced):
    page = browser.new_page(viewport=dict(width=width, height=height), has_touch=True,
                            reduced_motion="reduce" if reduced else "no-preference")
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))

    def check_width():
        assert not errors, errors
        wide = page.evaluate("""() => Array.from(document.querySelectorAll(
          'main, .stats, #bottom, dialog[open], dialog[open] article, .project, .folio, .district'
        )).filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.className || e.tagName)""")
        assert not wide, (width, wide)

    def click(*actions):
        for action in actions:
            scope = page.locator("dialog[open]")
            scope = scope if scope.count() else page
            scope.locator(f'button[data-a="{action}"]').first.click()
            check_width()

    def save():
        return page.evaluate("""() => {
          const key='cinder:play:v1'
          return JSON.parse(localStorage[key+':'+localStorage[key+':active']])
        }""")

    def reload():
        before = save()
        page.reload(wait_until="networkidle")
        page.wait_for_selector(".plot")
        assert save() == before
        check_width()

    page.goto(url, wait_until="networkidle")
    page.wait_for_selector(".plot")
    page.wait_for_function("navigator.serviceWorker?.controller != null")
    click("!new", "!sample", "!sample-start", "?terms", "contract:dividend",
          "plot:D5", "build:warehouse")
    assert page.locator(".town .impacted").count() == 2
    assert page.locator('[data-plot="D5"] .insured').count() == 1
    assert page.locator('[data-plot="D5"] .plan-mark').count() == 1
    click("?winter")
    guide = page.locator("dialog .building-guide")
    guide.locator("summary").click()
    assert guide.locator(".selected-design").count() == 5
    assert guide.locator('[role="img"]').count() == 29
    check_width()
    click("!close", "build:cistern")
    assert page.locator('[data-plot="D5"] .insured').count() == 0
    assert page.locator(".stats strong").all_inner_texts()[-2:] == ["13", "14 / 16"]
    page.context.set_offline(True)
    reload()
    # Request every sheet from the installed service worker, including those
    # not needed by the current page. Decoding catches corrupt image files.
    assets = [f"art/{p.name}" for p in sorted((ROOT / "public/art").glob("*.webp"))]
    page.evaluate("""async files => Promise.all(files.map(async file => {
        if (!await caches.match(new URL(file, location.href))) throw Error('Uncached '+file)
        const img = new Image()
        img.src = file
        await img.decode()
    }))""", assets)
    click("?compare")
    assert page.locator(".side-by-side h3").all_inner_texts() == ["Warehouse", "Cistern"]
    click("!close", "!undo")
    assert save()["state"]["plans"] == {"D5": "warehouse"}
    before = save()
    click("?continuations", "!played:warehouse")
    assert save()["state"]["cash"] == 48
    reload()
    click("?folio")
    assert page.locator(".folio-maps button").count() == 50
    if page.locator(".folio-tabs").is_visible():
        page.locator(".folio-tabs button").first.click()
    page.locator(".folio-maps .print-site:visible").nth(23).click()
    click("?district:D5")
    assert page.locator(".print-series .inset-map").count() == 5
    assert page.locator(".neighborhood .site-funds b").all_inner_texts() == ["£12", "£0", "£6", "£3"]
    # Exercise the print command without opening an OS dialog or altering the campaign.
    record = save()
    page.evaluate("() => { window.print = () => window.printed = true }")
    click("!print")
    assert page.evaluate("window.printed") and save() == record
    click("!see:10", "!resume:winter")
    assert save() == before
    click("?continuations", "!water-call")
    reload()
    assert save()["state"]["moves"] == [["H", "D5"], ["$", "C1"]]
    click("commit", "tool:$", "plot:D4", "commit")
    assert save()["state"]["cash"] == -3
    click("?continuations", "!water-call", "tool:$", "plot:D5", "commit")
    assert save()["state"]["cash"] == 10
    click("!resume:winter")
    assert save() == before
    click("!sign", "contract:commission", "!begin")
    assert save()["state"]["contract"] == "commission"
    assert page.locator(".stats strong").all_inner_texts()[-2:] == ["14 / 16", "14"]
    assert page.locator(".completed").evaluate(
        "e=>getComputedStyle(e,'::before').animationName") == ("none" if reduced else "completion")
    click("reveal")
    assert not page.locator(".completed").count()
    click("!new", "!cities", "!example:commission", "?closing")
    assert "Contract fulfilled" in page.locator("dialog").inner_text()
    assert page.locator(".stats strong").all_inner_texts()[-2:] == ["20 / 16", "22"]
    click("!close", "!example:dividend")
    assert save()["state"]["cash"] == 63
    click("!new", "!lots", "!take:B3:commission", "build:cistern")
    reload()
    assert save()["state"]["plans"]["B3"] == "cistern"
    other = save()
    click("!new", "!dispatch", "!dispatch-start", "tool:$", "plot:B4")
    reload()
    click("tool:$", "plot:D3", "commit", "commit", "commit")
    assert save()["state"]["cash"] == 0
    after = save()
    click("!responses")
    assert "£37 claims" in page.locator("dialog").inner_text()
    assert page.locator("dialog .water-result").count() == 3 and save() == after
    click("!dispatch-start", "tool:$", "plot:C5", "tool:$", "plot:D3", "commit", "commit", "commit")
    assert save()["state"]["cash"] == 13
    click("!new", "!resume:cities")
    assert save() == other
    # Four public works put 17 plots in use. The city's 13 buildings
    # still leave the Commission three short.
    click("!new", "!sample", "!sample-start", "?terms", "contract:commission",
          "plot:D5", "build:cistern", "plot:A1", "build:square",
          "plot:B1", "build:square", "plot:A3", "build:square")
    assert page.locator(".stats strong").all_inner_texts()[-3:] == ["10", "13 / 16", "17"]
    click("!sign", "!begin")
    assert "3 buildings to go" in page.locator(".contract-strip").inner_text()
    page.close()
    print(f"{width}x{height} · {len(assets)} sheets · offline winter, return, signing and city record passed")


def main():
    with TemporaryDirectory() as directory, sync_playwright() as pw:
        shutil.copytree(ROOT / "dist", Path(directory) / "CINDER")
        with ThreadingHTTPServer(("127.0.0.1", 0), partial(Handler, directory=directory)) as server:
            Thread(target=server.serve_forever, daemon=True).start()
            try:
                browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM") or shutil.which("chromium"))
                for w, h, reduce in [(320, 568, True), (390, 844, False), (1366, 850, False)]:
                    check(browser, f"http://127.0.0.1:{server.server_port}/CINDER/", w, h, reduce)
                browser.close()
            finally:
                server.shutdown()


if __name__ == "__main__":
    main()
