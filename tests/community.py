"""Browser regression checks using only local fixtures."""
import os,time
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv("CHROME","/usr/bin/chromium"),args=["--no-sandbox"])
 g=b.new_page(viewport=dict(width=360,height=840),service_workers="block")
 g.set_default_timeout(10000)
 errors=[]
 g.on("pageerror",lambda e:errors.append(str(e)))
 root="http://localhost:8098/"
 g.goto(root+"#urgent")
 g.click(".uGroups label:first-child span")
 g.select_option('[name=component]','0')
 g.fill('[name=units]','2')
 g.select_option('[name=city]','outside')
 g.fill('[placeholder="Hospital, city"]','Test Centre, Pune')
 g.select_option('[name=hours]','2')
 g.click("#uForm button.red")
 assert "Pune" in g.input_value("#review textarea")
 g.click("#backManual")
 g.select_option('[name=city]','0')
 assert g.is_enabled("#discover")
 g.goto(root+"#register")
 g.check(".enrol>label input")
 g.click(".enChips label:first-child span")
 g.select_option("[name=metro]","0")
 g.select_option("[name=area]","1")
 g.select_option("[name=adult]","yes")
 g.reload()
 g.wait_for_selector("#registerDonor")
 assert g.input_value("[name=area]")=="1" and g.input_value("[name=adult]")==""
 g.route("**/rpc/doh_urgent",lambda r:r.fulfill(json=dict(city=0,owner=True,centre=0,group=2,units=2,component=0,expires=int(time.time()*1000)+7200000,pending=0,reviewed=0,donated=0),headers={"Access-Control-Allow-Origin":"*"}))
 g.goto(root+"#offer-"+"a"*64)
 g.click(".carePlan summary")
 g.click(".carePlan button:first-of-type")
 g.goto(root+"#urgent")
 g.click(".carePlan summary")
 g.click(".carePlan button:first-child")
 assert g.input_value("[name=units]")=="2" and not g.is_checked("#discover")
 g.goto(root+"centre.html")
 assert g.is_visible("#login") and not g.is_visible("#desk")
 assert not errors,errors
 print("Manual request, private drafts, templates and staff entry passed")
