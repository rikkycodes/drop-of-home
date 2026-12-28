"""Check the UI gate using a local fake factor. Never connects to an account."""
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv("CHROME"),args=["--no-sandbox"])
    page=browser.new_page(service_workers="block")
    def auth(route):
        path=route.request.url.split("/")[-1].split("?")[0]
        fixture={"token":{"user":{"factors":[{"id":"fixture","factor_type":"totp","status":"verified"}]},"access_token":"first"},
                 "challenge":{"id":"fixture"},"verify":{"access_token":"second"},"doh_check_visit":{"centre":0,"group":2,"component":0,"status":"pending"}}
        if path=="doh_check_visit":
            assert route.request.headers["authorization"]=="Bearer second"
        route.fulfill(json=fixture[path],headers={"Access-Control-Allow-Origin":"*"})
    page.route("https://*.supabase.co/**",auth)
    page.goto("http://localhost:8098/centre.html")
    page.fill("input[type=email]","demo@example.invalid")
    page.fill("input[type=password]","fictional")
    page.click("#login button")
    page.wait_for_selector("#mfa")
    assert page.is_hidden("#desk")
    page.fill("#mfa input","123456")
    page.click("#mfa button")
    page.fill("#lookup input","a"*36)
    page.click("#lookup button")
    page.wait_for_selector("#record select")
    print("Staff step-up and bearer replacement passed")
