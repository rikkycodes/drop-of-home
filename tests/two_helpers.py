"""Transient fictional call board, separate sessions, no outbound messages or phone calls."""
from playwright.sync_api import sync_playwright
import os
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox'],proxy={'server':os.environ['HTTPS_PROXY'],'bypass':'localhost,127.0.0.1'} if os.getenv('HTTPS_PROXY') else None)
 a=b.new_page(viewport={'width':390,'height':844})
 h=b.new_page()
 for page in (a,h):
  if os.getenv('TEST_CA_BRIDGE'):
   # Test harness uses the system CA bundle if Chromium lacks the workspace CA.
   import urllib.request as u
   def bridge(route):
    req=route.request
    try:
     result=u.urlopen(u.Request(req.url,data=req.post_data_buffer,headers={'apikey':req.headers['apikey'],'Content-Type':'application/json'}),timeout=32)
    except u.HTTPError as exc:result=exc
    route.fulfill(status=result.code,content_type='application/json',headers={'access-control-allow-origin':'*'},body=result.read())
   page.route('https://opzglwmmyieipjzkninc.supabase.co/rest/v1/rpc/doh_relay',bridge)
  page.set_default_timeout(50000)
  page.on('pageerror',lambda e: print('script error',str(e)[:110]))
  page.on('requestfailed',lambda r: print('network',r.failure[:90]))
  page.on('response',lambda r:print('relay',r.request.post_data_json['b']['op'],r.status) if 'doh_relay' in r.url else None)
 a.goto(os.getenv('APP','http://localhost:8098/'),wait_until='domcontentloaded')
 a.click('[data-flow=sample]')
 a.wait_for_selector('[data-flow=claim]')
 try:
  h.goto(a.url,wait_until='domcontentloaded')
  h.wait_for_selector('[data-flow=claim]')
  a.click('[data-flow=claim][data-id="900"]')
  a.wait_for_selector('[data-flow=done]')
  a.click('[data-flow=qr]')
  a.wait_for_selector('#joinQR svg')
  h.click('[data-flow=read]')
  h.get_by_text('A helper is handling this call.').wait_for()
  assert h.locator('[data-flow=end]').count()==0
  h.click('[data-flow=claim][data-id="901"]')
  h.click('[data-flow=done]')
  h.wait_for_selector('[data-flow=ready][data-id="901"]')
  a.click('[data-flow=read]')
  a.wait_for_selector('[data-flow=ready][data-id="901"]')
  print('Shared helper test passed')
 finally:
  a.bring_to_front()
  a.click('[data-flow=end]')
  a.click('[data-confirm]')
  a.wait_for_selector('#look')
  h.click('[data-flow=read]')
  h.get_by_text('List expired or closed').wait_for()
  print('Board removed')
