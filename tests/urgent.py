"""Opt-in live RPC test using separate browser identities, no WhatsApp send."""
import os,subprocess,json,re
from datetime import date,timedelta
from playwright.sync_api import sync_playwright
from urllib.parse import unquote
assert os.getenv("RUN_PRIVATE_REQUEST_TEST")=="1"
u,k=re.findall("'([^']+)'",open('connected/public-key.js').read())[:2]
def transport(route):
 req=route.request
 assert req.url==u+'/rest/v1/rpc/doh_urgent'
 res=subprocess.run(['curl','--max-time','15','-sS','-H','apikey:'+k,'-H','Content-Type: application/json','-d',req.post_data,req.url,'-w','%{http_code}'],capture_output=True,text=True,check=True).stdout
 print(req.post_data_json['b']['op'],res[-3:])
 route.fulfill(status=int(res[-3:]),body=res[:-3],content_type='application/json',headers={'Access-Control-Allow-Origin':'*'})
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv("CHROME","/usr/bin/chromium"),args=['--no-sandbox'])
 def new(width):
  c=b.new_context(viewport={'width':width,'height':870},permissions=['geolocation'],geolocation={'latitude':22.58,'longitude':88.42},service_workers='block')
  g=c.new_page()
  g.route('**/rpc/doh_urgent',transport)
  g.set_default_timeout(22000)
  g.on('pageerror',lambda e:print('ERROR',e))
  return g
 a=new(375)
 a.goto("http://localhost:8098/")
 a.click(".needNow")
 a.click('.uGroups label:nth-child(3) span')
 a.select_option('[name=component]','0')
 a.fill('[name=units]','2')
 a.click('#locate')
 a.wait_for_function("document.querySelector('[name=city]').value==='0'")
 a.select_option('[name=centre]','117')
 a.select_option('[name=hours]','2')
 assert a.evaluate('document.body.scrollWidth')<=375
 a.screenshot(path='/tmp/request.png')
 a.click('#uForm button.red')
 a.check('#allow')
 a.click('#makeRequest')
 a.wait_for_selector('#uMessage')
 assert 'B+ · Whole blood · 2 units' in unquote(a.get_attribute('.wa','href'))
 assert a.url in a.input_value('#uMessage')
 assert a.evaluate("localStorage.requestActor") not in a.input_value('#uMessage')
 g=new(1366)
 g.goto(a.url)
 g.select_option('[name=history]','whole')
 g.select_option('[name=interval]','120')
 g.fill('[name=last]',str(date.today()-timedelta(days=30)))
 g.check('[name=checkedByMe]')
 assert g.is_disabled('#uScreen button')
 g.fill('[name=last]',str(date.today()-timedelta(days=130)))
 g.check('[name=remember]')
 g.click('#uScreen button')
 g.wait_for_selector('#withdrawU')
 a.click('#refreshU')
 a.wait_for_function("document.querySelector('.uCounts b').textContent==='1'")
 g.click('#withdrawU')
 g.wait_for_selector('#uDates input')
 assert g.input_value('[name=last]')==str(date.today()-timedelta(days=130))
 a.on('dialog',lambda dialog:dialog.accept())
 a.click('#closeU')
 a.wait_for_selector('text=Request closed or expired')
 g.reload()
 g.wait_for_selector('text=Request closed or expired')
 print('Urgent flow passed')
