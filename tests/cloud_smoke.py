"""Read-only check of the public site and connected database. No accounts created."""

import os
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    for width in (390, 1360):
        tab = browser.new_page(viewport={"width": width, "height": 900})
        tab.set_default_timeout(60000)
        tab.goto(os.getenv("CLOUD_URL", "https://drop-of-hope-india.netlify.app/"))
        tab.click(".near")
        tab.wait_for_selector("#listing .stack")
        assert tab.evaluate("document.body.scrollWidth<=innerWidth")
        assert tab.locator("#join").inner_text() == "Sign in"
        tab.click('nav [href="#donate"]')
        tab.click('#main [data-act="volunteer"]')
        assert tab.locator("#onboard [name=group]").is_visible()
        tab.locator("button[data-act=dismiss]").click()
        tab.click('nav a[href="#guide"]')
        tab.select_option("#language", "hi")
        tab.get_by_text("एफेरेसिस क्या है?", exact=True).click()
        tab.wait_for_selector('#turns a[href$="page=16"]')
        tab.locator(".utility a").click()
        tab.wait_for_selector(".bankcard")
        assert tab.locator("#join").is_hidden()
        tab.close()
    browser.close()
