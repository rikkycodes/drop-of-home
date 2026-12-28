"""Run against connected on port 8098. No WhatsApp or database writes."""
import os,time
from urllib.parse import parse_qs,urlsplit
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME','/usr/bin/chromium'),args=['--no-sandbox'])
 c=b.new_context(permissions=['clipboard-read','clipboard-write'],service_workers='block')
 g=c.new_page()
 g.route('**/rpc/doh_urgent',lambda route:route.fulfill(json=dict(owner=True,city=0,centre=117,group=2,component=0,units=2,expires=int(time.time()*1000)+3600000,pending=0,reviewed=0,donated=0),headers={'Access-Control-Allow-Origin':'*'}))
 g.goto('http://localhost:8098/#offer-'+'1'*64)
 g.wait_for_selector('#copyU')
 text=g.input_value('#uMessage')
 assert parse_qs(urlsplit(g.get_attribute('.wa','href')).query)['text']==[text]
 assert g.get_attribute('#webU','href')=='https://web.whatsapp.com/'
 assert g.url in text
 g.click('#copyU')
 g.wait_for_selector('#copyNote:not(:empty)')
 assert g.evaluate('navigator.clipboard.readText()')==text
 g.evaluate('Object.defineProperty(navigator,"clipboard",{value:undefined})')
 g.click('#copyU')
 assert '⌘C' in g.inner_text('#copyNote')
 assert g.locator('#uMessage').evaluate('(e)=>e.value.slice(e.selectionStart,e.selectionEnd)')==text
 for width in [375,1366]:
  g.set_viewport_size(dict(width=width,height=850))
  assert g.evaluate('document.body.scrollWidth')<=width
 print('Passed draft, link, copy, blocked clipboard, phone and desktop layout')
