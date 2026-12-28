"""Run against the web archive served on port 8088 with Playwright Chromium."""
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
 b=p.chromium.launch()
 g=b.new_page(viewport={'width':1440,'height':940})
 g.set_default_timeout(15000)
 g.goto('http://127.0.0.1:8088/sandbox.html')
 g.wait_for_selector('.bankcard')
 for i in range(5):
  g.select_option("#city",str(i))
  g.wait_for_selector(f'option[value="{i*6+5}"]',state='attached')
  assert g.locator(".bankcard").count()==6
 g.set_viewport_size({'width':375,'height':820})
 g.click('nav a[href="#donate"]')
 g.click('[data-act="screen"]')
 for i in range(3):g.select_option('#screen select[name=q'+str(i)+']','0')
 g.click('#screen button')
 print(g.inner_text('#modal'))
 g.click('[data-act="dismiss"]')
 g.click('nav a[href="#camps"]')
 g.locator('[data-act^="bookmark:"]').first.click()
 g.click('[data-act=saved]')
 assert g.locator('.drive').count()==1
 with g.expect_download() as d:g.click('[data-act^="calendar:"]')
 print(d.value.suggested_filename)
 g.click('[href="#inventory"]')
 g.wait_for_selector('.chart')
 print('inventory',g.inner_text('h3.heading'))
 g.click('[data-act="planCamp"]')
 g.fill('#drive input','2030-11-25')
 g.click('#drive button')
 g.wait_for_selector('.drive')
 print('camps',g.locator('.drive').count())
 for lang in ['hi','bn']:
  g.select_option('#locale',lang)
  g.wait_for_selector('.drive')
  for name,sel in [('find','.bankcard'),('donate','.story'),('guide','#ask'),('requests','.heading'),('camps','.drive')]:
   g.click('nav [href="#'+name+'"]')
   g.wait_for_selector(sel)
   assert g.evaluate("document.body.scrollWidth")<=375
 g.select_option('#locale','en')
 g.click('nav [href="#find"]')
 g.fill('#units','20')
 g.click('#search [type=submit]')
 g.wait_for_selector('.heading:has-text("20 units")')
 g.select_option('#locale','bn')
 g.wait_for_selector('#units')
 assert g.input_value('#units')=='20'
 if not g.is_visible("[name=component]"): g.click(".options summary")
 g.select_option('[name=component]','2')
 g.click('#search [type=submit]')
 g.wait_for_selector('.split')
 g.click('nav [href="#directory"]')
 if not g.is_visible("#region"):g.click("#detailsArea summary")
 g.select_option('#region',label="Gujarat")
 g.select_option('#district',label='Surat')
 assert g.inner_text('#total')=='1 / 1'
