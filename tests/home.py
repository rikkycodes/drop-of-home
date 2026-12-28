"""Read-only homepage checks with the connected build served on port 8098."""
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get("CHROME","/usr/bin/chromium"),args=['--no-sandbox'])
 g=b.new_page(viewport={'width':1440,'height':1000},service_workers='block')
 errors=[]
 g.on("pageerror",lambda e:errors.append(str(e)))
 g.goto("http://localhost:8098/")
 g.wait_for_selector("#phoneQR svg")
 g.screenshot(path='/tmp/hdesk.png',full_page=True)
 for width in [1440,900,768,390,350]:
  g.set_viewport_size(dict(width=width,height=844))
  assert g.evaluate("document.body.scrollWidth")<=width,width
  if width==390:g.screenshot(path='/tmp/hmob.png',full_page=True)
 for i,total in enumerate([4,3,2,3,3]):
  g.click(f'[data-place="{i}"]')
  assert g.locator('#localLines a').count()==total
 for i in range(10):g.click('#readiness button.red')
 g.wait_for_selector('#readiness a')
 g.click('#readiness button')
 g.click('#quickFind button')
 g.wait_for_selector('#look')
 assert g.input_value('#look')=='Chennai'
 g.click('.logo')
 g.click('.needNow')
 g.wait_for_selector('#uForm')
 g.click('.logo')
 g.click('.startChoices .enGo')
 g.wait_for_selector('#registerDonor')
 assert not errors,errors
 print('homepage passed')
