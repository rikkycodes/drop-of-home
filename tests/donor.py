"""Isolated browser test with simulated account endpoints on port 8098."""
import os
from playwright.sync_api import sync_playwright
mock = """
import {simulate} from "./demo.js";
export function listen(){}
window.writes=[];
let user=null,profile=null;
export async function api(path,b){
 if(path==="register"){window.writes.push(path);user={role:b.role,username:b.username};return}
 if(path==="profile"){
   window.writes.push(path);
   if(window.writes.length===2)throw Error("Temporary failure");
   window.saved=profile=b;return;
 }
 const data=await simulate(path,b);
 if(path.startsWith("state"))return {...data,user,profile};
 return data;
}
"""
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get("CHROME","/usr/bin/chromium"),args=["--no-sandbox"])
 for width,locale in [(375,'en'),(1366,'en'),(360,'hi'),(375,'bn')]:
  print(width,locale)
  g=b.new_page(viewport={"width":width,"height":830},service_workers="block")
  g.set_default_timeout(18000)
  errors=[]
  g.on("pageerror",lambda err:errors.append(str(err)))
  g.add_init_script(f'localStorage.locale="{locale}"')
  g.route("**/cloud.js", lambda r:r.fulfill(body=mock,content_type="application/javascript"))
  g.goto("http://localhost:8098/")
  g.wait_for_selector('.emergency')
  g.screenshot(path=f'/tmp/first{width}{locale}.png')
  assert g.get_attribute('.emergency','href')=='#urgent'
  g.click(".near")
  assert g.evaluate('document.body.scrollWidth')<=width
  g.fill('#look','কলকাতা')
  g.press('#look','Enter')
  g.click('[data-tool=phones]')
  assert g.locator('#listing a[href^="tel:"]').count()==4
  first=g.get_attribute('#nextCall a','href')
  g.locator('[data-reply]').first.select_option('1')
  assert first!=g.get_attribute('#nextCall a','href')
  g.click('[data-tool=resetCalls]')
  assert first==g.get_attribute('#nextCall a','href')
  g.fill("#look","missing-city-000")
  assert g.locator("#nextCall a").count()==0
  assert g.locator("#listing [data-tool=startLookup]").count()==1
  g.click('nav [href="#donate"]')
  g.wait_for_selector('#donorPlan')
  for i,n in enumerate([4,3,2,3,3]):
   g.click(f'[data-tool="giveCity:{i}"]')
   assert g.locator('.donorList a.tel').count()==n
  g.locator('[data-tool^="giveDesk:"]').first.click()
  with g.expect_download() as d:g.click('[data-tool^="remind:"]')
  assert 'BEGIN:VEVENT' in d.value.path().read_text()
  g.screenshot(path=f'/tmp/donor{width}{locale}.png')
  assert g.evaluate('document.body.scrollWidth')<=width
  g.click('#main [data-act=volunteer]')
  g.select_option('#prefs [name=metro]','3')
  g.select_option('#prefs [name=area]','19')
  g.select_option('#prefs [name=group]','4')
  assert not g.is_checked('[name=available]')
  g.click('#prefs button')
  g.click('#prev')
  assert g.input_value('[name=area]')=='19'
  g.click('#prefs button')
  g.fill('#credentials [name=password]','fictional-1234')
  g.click('#finish')
  g.wait_for_selector('#issue:not(:empty)')
  assert "Temporary failure" in g.inner_text('#issue')
  g.click('#finish')
  g.wait_for_selector('#main [data-act=donor]')
  assert g.evaluate("window.writes")==["register","profile","profile"]
  assert g.evaluate("window.saved")==dict(group=4,area=19,available=False)
  assert not errors,errors
  g.close()
 print('passed')
