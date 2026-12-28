"""Combine the static ML bundle with the connected application. Run from project root."""

from pathlib import Path
import shutil, subprocess, re

out = Path("connected")
out.mkdir(exist_ok=True)
shutil.copytree("dist", out, dirs_exist_ok=True)
(out/"sandbox.js").unlink(missing_ok=True)
demo = (out / "demo.js").read_text()
line = next(l for l in demo.splitlines() if "const plans=data.plans" in l)
(out / "demo.js").write_text(
    demo + "\nexport function planner(stock){" + line + "return plans;}\n"
)
subprocess.run(
    [
        "cloud/node_modules/.bin/esbuild",
        "cloud/client.js",
        "--bundle",
        "--format=esm",
        "--minify",
        "--outfile=connected/cloud.js",
        "--external:../dist/demo.js",
    ],
    check=True,
)
p = out / "cloud.js"
p.write_text(p.read_text().replace("../dist/demo.js", "./demo.js"))
import json
ui = Path("cloud/ui")
(out/"public-key.js").write_text(Path("cloud/settings.js").read_text().split(",gateway=")[0]+";")
shutil.copytree(ui, out, dirs_exist_ok=True)
cities=json.loads((ui/"cities.json").read_text())
places=[p for _,areas in cities for p in areas]
engine=Path("web/engine.js").read_text()
engine=engine[:engine.index('export const places')] + 'export const cities='+json.dumps([c for c,_ in cities])+';\nexport const places='+json.dumps(places)+';\n'+engine[engine.index('export const banks'):]
engine+='\nfor (const [area] of places.slice(6)) banks.push(area+" Community Blood Centre");\n'
(out/"engine.js").write_text(engine)
demo=(out/"demo.js").read_text().replace("length:48","length:places.length*8")
# Reuse the six synthetic demand profiles per city, preserving the trained feature domain.
demo=demo.replace("const stock=", """const profiles=data.plans;
data.plans=Array.from({length:places.length*8},(_,i)=>({...profiles[i%48],i,bank:Math.floor(i/8)}));
const stock=""")
demo=demo.replace("const requests=[]","const products=Array.from({length:720},(_,i)=>1+((i%240*7+(1+Math.floor(i/240))*13)%19));const segment=r=>r.component?products:stock;const offset=r=>Math.max(0,(r.component-1)*240)+r.bank*8+r.group;const requests=[]").replace("return {stock,nearby","return {stock,products,nearby").replace("stock[r.bank*8+r.group]+=","segment(r)[offset(r)]+=").replace("const slot=b.bank*8+b.group;","const slot=offset(b);").replace("stock[slot]","segment(b)[slot]")
demo=demo.replace("r.group===b.group&&r.area===b.area", "r.group===b.group&&r.area===b.area&&r.component===b.component&&(r.bank===null||b.bank===null||b.bank===r.bank)").replace(' if(route==="requests"){', '''
 if(route==="split"){
  const copy=[...stock], items=[...products], nr=requests.length, ne=events.length;
  try{for(const part of b.parts)simulate("requests",{...b,...part});}
  catch(e){stock.splice(0,stock.length,...copy);products.splice(0,products.length,...items);requests.splice(0,requests.length-nr);events.splice(0,events.length-ne);throw e}
  return {};
 }
 if(route==="requests"){
 if(requests.filter(r=>["Reserved","Pending"].includes(r.status)).length>=3)throw Error("Close or cancel an open request first.");
''')
(out/"demo.js").write_text(demo)
(out/"sandbox.html").write_text((out/"index.html").read_text().replace('Call to confirm availability','Practice · resets on reload').replace('href="/sandbox.html">Explore demo','href="/">Return to shared demo'))
g=out/"guide.js"
g.write_text(g.read_text().replace("if(unseen)add", "lang.value=document.documentElement.lang;lang.onchange();if(unseen)add"))
url = re.search("url='([^']+)'", Path("cloud/settings.js").read_text())[1]
s = (
    (out / "_headers")
    .read_text()
    .replace(
        "default-src 'self';",
        f"default-src 'self'; base-uri 'none'; form-action 'self'; connect-src 'self' {url} {url.replace('https:', 'wss:')};",
    )
)
(out / "_headers").write_text(s)
with (out / "_headers").open("a") as headers:
    headers.write("  Permissions-Policy: camera=(), microphone=(), payment=(), geolocation=(self)\n")
