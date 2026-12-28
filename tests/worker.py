"""Check offline installation and translations without contacting a donor."""
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME','/usr/bin/chromium'),args=['--no-sandbox'])
 g=b.new_page(viewport={'width':375,'height':800})
 g.goto("http://localhost:8098/")
 g.wait_for_selector(".needNow")
 g.wait_for_function("async()=>!!(await navigator.serviceWorker.getRegistration())?.active",timeout=20000)
 for lang in ['bn','hi']:
  g.evaluate("v=>localStorage.locale=v",lang)
  g.reload()
  g.wait_for_selector('.needNow')
  assert g.inner_text(".needNow")!="Request blood →"
  assert g.evaluate("document.body.scrollWidth")<=375
  g.click(".needNow")
  g.wait_for_selector("#uForm")
  g.click(".logo")
 print("Worker installation and language checks passed")
