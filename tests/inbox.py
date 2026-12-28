"""Simulated browser test, never publishes a request."""
from playwright.sync_api import sync_playwright
import os,time
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv("CHROME","/usr/bin/chromium"),args=["--no-sandbox"])
 g=b.new_page(viewport=dict(width=375,height=840),service_workers='block')
 g.set_default_timeout(30000)
 g.on("pageerror",lambda e:print("ERROR",e))
 g.route("**/auth/v1/settings",lambda route:route.fulfill(json={"external":{"phone":False}},headers={"Access-Control-Allow-Origin":"*"}))
 g.add_init_script("localStorage.requestActor='1'.repeat(64)")
 now=int(time.time()*1000)
 row=dict(key='2'*64,place=1,component=0,units=2,expires=now+3600000,km=4.2,status=None)
 profile=dict(registered=True,area=0,bg=2,channel='chat',matches=[row],history=[],components=[0],radius=25,active=True,expires=now+600000)
 def rpc(route):
  if route.request.post_data_json['b']['op']=='skip':profile['matches']=[]
  route.fulfill(json=profile,headers={'Access-Control-Allow-Origin':'*'})
 g.route('**/rpc/doh_enrol',rpc)
 g.route('**/rpc/doh_urgent',lambda r:r.fulfill(json=dict(owner=False,city=0,area=1,centre=117,group=2,units=2,component=0,expires=now+3600000,pending=0,reviewed=0,donated=0),headers={'Access-Control-Allow-Origin':'*'}))
 g.goto('http://localhost:8098/#register')
 g.wait_for_selector('#inbox a')
 assert '4.2 km' in g.inner_text('#inbox')
 assert g.evaluate('document.body.scrollWidth')<=375
 g.screenshot(path='/tmp/dashboard.png',full_page=True)
 g.click('#inbox a')
 g.wait_for_selector('#uScreen')
 g.go_back()
 g.click('[data-skip]')
 g.wait_for_selector('#inbox>p')
 g.goto('http://localhost:8098/#urgent')
 g.select_option('[name=city]','0')
 g.check('#discover')
 g.select_option('[name=area]','1')
 assert g.locator('[name=centre]').evaluate('el=>el.required')
 assert g.locator('[name=area]').evaluate('el=>el.required')
 print('Inbox passed')
