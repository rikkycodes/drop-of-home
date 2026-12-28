"""Run against a local flagship test instance."""

import os, secrets
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM"))
    url = os.getenv("URL", "http://localhost:3007")

    def page(width):
        tab = browser.new_page(viewport={"width": width, "height": 900})
        tab.route("https://tile.openstreetmap.org/**", lambda route: route.abort())
        tab.set_default_timeout(30000)
        tab.on("pageerror", lambda e: print("Page error", e))
        tab.goto(url)
        tab.wait_for_selector(".hero")
        assert tab.evaluate("document.body.scrollWidth<=innerWidth")
        return tab

    def click(t, label):
        t.get_by_text(label, exact=True).first.click()

    def signup(t, role):
        click(t, "Sign in")
        click(t, "Create account")
        t.fill("[name=username]", secrets.token_hex(5))
        t.fill("[name=password]", secrets.token_hex(8))
        t.select_option("[name=role]", role)
        t.click("form#register button")
        t.wait_for_selector("text=" + role.title() + " dashboard")

    a = page(1360)
    signup(a, "patient")
    click(a, "Find blood")
    click(a, "Request →")
    click(a, "Confirm demo request")
    click(a, "Cancel")
    a.wait_for_selector("text=Cancelled")
    click(a, "Find blood")
    click(a, "Create donor request")
    click(a, "Confirm demo request")
    a.wait_for_selector("text=Pending")
    d = page(390)
    signup(d, "donor")
    click(d, "Edit donor profile")
    click(d, "Save profile")
    d.wait_for_selector("#volunteer:text-matches('Activity.*1')")
    d.click("#volunteer")
    d.wait_for_selector("dialog >> text=New match")
    click(d, "Mark all read")
    d.wait_for_selector("dialog", state="hidden")
    d.locator("summary", has_text="Why this match").first.click()
    d.wait_for_selector(".factor")
    assert d.evaluate("document.body.scrollWidth<=innerWidth")
    click(d, "Accept request")
    d.wait_for_selector("article .pill:text-is('Accepted')")
    # Wait for the WebSocket refresh without a manual reload.
    a.wait_for_selector("text=Accepted")
    click(a, "Close request")
    a.wait_for_selector("text=Closed")
    click(a, "Inventory")
    a.wait_for_selector(".chart")
    click(a, "Test stock & expiry →")
    a.fill("[name=due]", "2")
    click(a, "Estimate risk")
    a.wait_for_selector("text=Unused expiry risk")
    click(a, "Close")
    click(a, "Model lab")
    a.wait_for_selector("text=0.744")
    click(a, "Explain score")
    a.wait_for_selector("#trialresult .factor")
    for task in ["Demand", "Shortage", "Expiry", "Donor response"]:
        a.locator("button", has_text=task).first.click()
        a.wait_for_selector("#report h3", state="visible")
    assert a.locator("#report h3").inner_text() == "Donor response"
    print("Scenario, SHAP and benchmark tabs passed")
    click(d, "Account")
    click(d, "Sign out")
    d.wait_for_selector(".hero")
    print("Desktop patient + mobile donor workflow passed.")
    x = page(390)
    click(x, "Become a donor")
    assert x.locator("[name=role]").input_value() == "donor"
    click(x, "Close")
    x.locator('input[name=group][value="0"]').check()
    click(x, "+")
    click(x, "Search blood")
    x.wait_for_selector("text=3 units of A+")
    x.select_option("#sort", "stock")
    x.locator(".hospitalPin").first.click()
    x.wait_for_selector(".chosen")
    click(x, "Use diagram")
    x.wait_for_selector(".point")
    x.context.grant_permissions(["geolocation"])
    x.context.set_geolocation({"latitude": 22.578, "longitude": 88.469})
    click(x, "Use my location")
    x.wait_for_selector("text=Nearest area selected", timeout=15000)
    assert x.locator("[name=area]").input_value() == "1"
    x.locator('input[name=radius][value="5"]').check()
    click(x, "Search blood")
    x.wait_for_selector("text=within 5 km of New Town")
    assert 0 < x.locator(".bankcard").count() < 6
    x.select_option("[name=area]", "0")
    click(x, "Search blood")
    x.wait_for_selector("text=within 5 km of Salt Lake")
    print("Search, map selection and donor registration shortcut passed.")
    for role in ("admin", "hospital"):
        if not os.getenv(role.upper() + "_PASS"):
            continue
        staff = page(1360)
        click(staff, "Sign in")
        staff.fill("[name=username]", role)
        staff.fill("[name=password]", os.environ[role.upper() + "_PASS"])
        staff.click("#login button")
        staff.wait_for_selector("text=" + role.title() + " dashboard")
        click(staff, "Inventory")
        old = x.locator(".bankcard .green").all_text_contents()
        click(staff, "+ Add stock")
        staff.fill("input[name=quantity]", "1")
        click(staff, "Add units")
        staff.wait_for_selector("dialog", state="hidden")
        x.wait_for_function(
            "old=>Array.from(document.querySelectorAll('.bankcard .green')).map(el=>el.textContent).join()!==old.join()",
            arg=old,
        )
        staff.click("#volunteer")
        staff.wait_for_selector("dialog >> text=Added 1 units")
        print(role, "inventory update passed.")

    for width in [390, 1360]:
        g = page(width)
        click(g, "Ask AI")
        click(g, "What is apheresis?")
        g.wait_for_selector('#turns a[href$="page=16"]', timeout=50000)
        assert g.evaluate("document.body.scrollWidth<=innerWidth")
        g.reload()
        g.wait_for_selector("#turns a")
        g.fill("#ask input", "I need blood right now")
        g.click("#ask button")
        g.wait_for_selector("text=No answer saved")
        g.click("#forget")
        g.wait_for_selector("text=Conversation cleared.")
        assert g.locator("#turns article").count() == 0
        print("Guide passed", width)
