"""Test two separate browser contexts without contacting anyone."""
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/chromium'),args=['--no-sandbox'])
 def page():
  ctx=b.new_context(viewport=dict(width=375,height=820),permissions=['clipboard-read','clipboard-write'],service_workers="block")
  g=ctx.new_page()
  g.set_default_timeout(18000)
  g.on('pageerror',lambda e:print(e))
  return g
 a=page()
 a.goto('http://localhost:8098/#directory')
 a.click('[data-tool="metro:0"]')
 a.click('[data-tool=helpCard]')
 a.select_option('#helpGroup','2')
 a.select_option('#helpProduct','2')
 a.click('[data-tool=copyHelp]')
 a.wait_for_function("document.querySelector('#shareNote').textContent.length>0")
 url=a.evaluate("navigator.clipboard.readText()")
 assert '#help-0-2-2-' in url
 c=page()
 c.goto(url)
 c.wait_for_selector('.helpView')
 assert c.locator('.helpView a.tel').count()==4
 assert 'Plasma' in c.inner_text('.helpView')
 assert c.evaluate("document.body.scrollWidth")<=375
 c.locator('.helpReply').first.select_option('1')
 c.locator('[data-tool=replyHelp]').first.click()
 c.wait_for_function("document.querySelector('.helpView article [role=status]').textContent.length>0")
 assert 'No answer' in c.evaluate('navigator.clipboard.readText()')
 c.goto(url.rsplit('-',1)[0]+'-1000000000000')
 c.wait_for_selector('text=This link is invalid or expired.')
 assert not c.locator('a.tel').count()
 print('helper passed')
