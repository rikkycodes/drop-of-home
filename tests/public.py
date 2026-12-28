import os
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width in (390, 1360):
        g = b.new_page(viewport={"width": width, "height": 840})
        g.on("pageerror", lambda e: print("ERR", e, flush=True))
        g.set_default_timeout(30000)
        g.goto(os.getenv("PUBLIC_URL", "http://localhost:17700"))
        g.wait_for_selector(".bankcard")
        assert g.evaluate("document.body.scrollWidth<=innerWidth")
        g.locator('button[data-act^="book:"]').first.click()
        g.locator('button[data-act^="confirm:"]').click()
        g.get_by_text("Cancel", exact=True).first.click()
        g.wait_for_selector("text=Cancelled")
        g.click('nav a[href="#insights"]')
        g.click("#trial button")
        g.wait_for_selector(".attribution")
        print(g.locator(".attribution .big").first.inner_text(), flush=True)
        g.click('nav a[href="#guide"]')
        g.select_option("#language", "bn")
        g.get_by_text("অ্যাফেরেসিস কী?", exact=True).click()
        g.wait_for_selector('#turns a[href$="page=16"]')
        g.click("#theme")
        assert g.evaluate("document.body.scrollWidth<=innerWidth")
        print("Public browser passed", width, flush=True)
