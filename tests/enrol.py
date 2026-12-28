"""Opt-in test for private enrolment. Creates and deletes fictional preferences."""
import os,subprocess,re
from playwright.sync_api import sync_playwright
assert os.getenv("RUN_ENROL_TEST")=="1"
u,k=re.findall("'([^']+)'",open('connected/public-key.js').read())[:2]
def transport(route):
 req=route.request
 assert req.url==u+'/rest/v1/rpc/doh_enrol'
 res=subprocess.run(['curl','--max-time','12','-sS','-H','apikey:'+k,'-H','Content-Type: application/json','-d',req.post_data,req.url,'-w','%{http_code}'],capture_output=True,text=True,check=True).stdout
 print(req.post_data_json['b']['op'],res[-3:])
 route.fulfill(status=int(res[-3:]),body=res[:-3],content_type='application/json',headers={'Access-Control-Allow-Origin':'*'})
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/chromium'),args=['--no-sandbox'])
 g=b.new_page(viewport={'width':375,'height':820},service_workers='block')
 g.on('pageerror',lambda e:print('ERROR',e))
 g.set_default_timeout(22000)
 g.route('**/rpc/doh_enrol',transport)
 g.goto("http://localhost:8098/")
 g.wait_for_selector('.startHere')
 g.screenshot(path='/tmp/start.png')
 g.set_viewport_size({'width':1440,'height':900})
 g.screenshot(path='/tmp/landing.png')
 g.set_viewport_size({'width':375,'height':820})
 g.click('.startChoices .enGo')
 g.wait_for_selector('#registerDonor')
 g.screenshot(path='/tmp/reg.png',full_page=True)
 assert g.evaluate('document.body.scrollWidth')<=375
 g.click('.enChips label:nth-child(2) span')
 g.select_option('[name=metro]','0')
 g.select_option('[name=area]','1')
 g.select_option('[name=adult]','yes')
 g.select_option('[name=ready]','first')
 g.click('.channels label:first-child span')
 for i in range(8):g.select_option(f"[name=health{i}]","no")
 g.check('[name=active]')
 assert g.is_disabled('aside button')
 g.check('[name=consent]')
 g.set_viewport_size({'width':1380,'height':920})
 g.screenshot(path='/tmp/regdesk.png',full_page=True)
 g.click('aside button')
 g.wait_for_selector('#pauseProfile')
 g.click('#matchPanel summary')
 g.click('#backup')
 g.wait_for_function("document.querySelector('#backupOut').textContent.length===64")
 h=b.new_page(service_workers='block')
 h.route('**/rpc/doh_enrol',transport)
 h.goto('http://localhost:8098/#register')
 h.click('#restore summary')
 h.fill('#restore input',g.inner_text('#backupOut'))
 h.click('#restore button')
 h.wait_for_selector('#pauseProfile')
 h.close()
 g.reload()
 g.click('#pauseProfile')
 g.wait_for_selector('text=Paused')
 g.on('dialog',lambda d:d.accept())
 g.click('#eraseProfile')
 g.wait_for_selector('#registerDonor')
 print('Passed registration, persistence, pause and delete')
