"""Run with the connected build served on port 8098."""
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/chromium'),args=['--no-sandbox'])
 g=b.new_page(viewport={'width':1440,'height':1000})
 g.on("pageerror",lambda e:print(e))
 g.set_default_timeout(25000)
 g.goto('http://localhost:8098/#directory',wait_until='domcontentloaded')
 g.wait_for_selector('#look')
 g.screenshot(path='/tmp/big.png')
 g.set_viewport_size({'width':375,'height':850})
 g.click('[data-tool="metro:0"]')
 g.screenshot(path='/tmp/small.png')
 print(g.inner_text('#total'))
 assert g.locator('#listing .tel').count()==4
 g.click('.callguide summary')
 g.select_option("#needGroup","B+")
 g.select_option("#needType","Plasma")
 assert 'B+ Plasma' in g.inner_text('#script')
 g.locator('[data-flow=pick]').first.click()
 assert g.locator('[data-flow=start]').count()==1
 g.locator('[data-flow=pick]').first.click()
 assert g.locator('[data-flow=start]').count()==0
 for city,count in enumerate([4,3,2,3,3]):
  g.click(f'[data-tool="metro:{city}"]')
  assert g.locator('#listing .tel').count()==count
 g.click('[data-tool="metro:0"]')
 g.click('.bottom [href="#camps"]')
 g.click('[data-act="joined"]')
 print(g.inner_text('#drives')[:120])
 g.click('nav [href="#directory"]')
 assert g.input_value('#look')=='Kolkata'
 g.goto('http://localhost:8098/sandbox.html')
 g.click('.options summary')
 g.select_option('[name=component]','2')
 g.fill('#units','20')
 g.click('#search [type=submit]')
 g.wait_for_selector('[data-act="book:split"]')
 g.screenshot(path='/tmp/split.png')
 g.click('[data-act="book:split"]')
 g.click('#reserveBoth')
 g.wait_for_selector('[id^=req-]')
 print(g.locator('[id^=req-]').count())
 assert g.locator('[id^=req-]').count()==2
 for lang in ['en','bn','hi']:
  print(lang)
  if lang!="en":
   with g.expect_navigation(wait_until="domcontentloaded"):g.select_option("#locale",lang)
  g.wait_for_selector('nav a')
  for page in ['directory','find','donate','camps','requests']:
   g.click('nav [href="#'+page+'"]')
   g.wait_for_selector('#main:not([inert])')
   assert g.evaluate('document.body.scrollWidth')<=375,(lang,page)
 print('passed')
