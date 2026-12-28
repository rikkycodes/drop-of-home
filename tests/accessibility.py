"""Automated checks cannot replace testing with assistive technology users."""
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv("CHROME"),args=["--no-sandbox"])
    issues=[]
    for path,ready in [("#home",".needNow"),("#urgent","#uForm"),("#register","#registerDonor"),("centre.html","#login")]:
        page=browser.new_page(viewport={"width":375,"height":812},service_workers="block")
        page.goto("http://localhost:8098/"+path)
        page.wait_for_selector(ready)
        page.add_script_tag(path="cloud/node_modules/axe-core/axe.min.js")
        for width in (375,1280):
            page.set_viewport_size(dict(width=width,height=820))
            page.evaluate("document.fonts.ready")
            rows=page.evaluate("""async()=> (await axe.run(document,{runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21aa"]}})).violations.map(v=>[v.id,v.impact,v.nodes.map(n=>n.target.join(' ')).slice(0,5)])""")
            print(path,width,rows,flush=True)
            issues.extend(v for v in rows if v[1] in ('critical','serious'))
        page.close()
    assert not issues,issues
