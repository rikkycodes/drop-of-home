import {home} from "./home.js";
import {urgent} from "./urgent.js";
export const startUrgent=()=>urgent(contacts,products);
import * as relay from "./relay.js";
import index from "./regions.js";
import { places, banks, groups, cities, distance } from "./engine.js";
import { t, lang } from "./locale.js";
export const products = ["Whole blood", "Red cells", "Plasma", "Platelets"];
const $ = (s) => document.querySelector(s);
export const when = (x) =>
  new Date(x).toLocaleString(lang + "-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  }) + " IST";
export const opts = (list, val = 0) =>
  list
    .map(
      (v, i) =>
        `<option value="${i}" ${val === i ? "selected" : ""}>${v}</option>`,
    )
    .join("");
export const button = (act, text, cls = "") =>
  `<button type="button" data-tool="${act}" class="${cls}">${text}</button>`;
let ui;
const contacts = [
  [
    "West Bengal",
    "Kolkata",
    "Tata Medical Center",
    "03366057000",
    "General enquiries",
    "https://tmckolkata.com/in/transfusion-medicine/",
  ],
  [
    "Delhi",
    "New Delhi",
    "AIIMS · Main Hospital",
    "01126593726",
    "Donation enquiries",
    "https://aiims.edu/index.php/en/blood_contact",
  ],
  [
    "Maharashtra",
    "Mumbai",
    "KEM Hospital",
    "02224107507",
    "Blood issue counter",
    "https://www.kem.edu/public/transfusion-medicine",
  ],
  [
    "Karnataka",
    "Bengaluru",
    "St John's National Academy of Health Sciences",
    "08022065000",
    "General enquiries",
    "https://www.stjohns.in/",
  ],
  [
    "Tamil Nadu",
    "Chennai",
    "Lions Blood Bank",
    "04428415959",
    "Blood bank",
    "https://chennai.nic.in/helpline/",
  ],
];
const regional = "https://www.indianredcross.org/ircs/ircsbloodbanks/";
const states = [
  ...new Set([...contacts.map((a) => a[0]), ...index.map((a) => a[0])]),
].sort();
for (const [state, area, n, address] of index)
  contacts.push([
    state,
    area,
    "Indian Red Cross · " + area,
    null,
    "IRCS listing " + n,
    regional + "#:~:text=" + encodeURIComponent(area.split(" · ")[0]),
    address,
  ]);
contacts.push(
 ["West Bengal","Kolkata","Central Blood Bank","03323510620","State directory","https://wb.gov.in/government-directories.aspx"],
 ["West Bengal","Kolkata","Peerless Hospital","03340111222","General enquiries","https://www.peerlesshospital.com/blood-bank.php"]
);
contacts.push(
 ["West Bengal","Kolkata","Ramakrishna Mission Seva Pratishthan","03324753636","General enquiries","https://www.rkmsevapratishthan.org/bloodbank","Kolkata 700026"],
 ["Delhi","New Delhi","Lok Nayak Hospital","01123236000","General enquiries","https://lnjp.delhi.gov.in/lnjp/blood-bank","Delhi 110002"],
 ["Delhi","New Delhi","Lal Bahadur Shastri Hospital","01121200733","Blood bank","https://lbsh.delhi.gov.in/lbsh/citizen-charter"],
 ["Maharashtra","Mumbai","Kokilaben Dhirubhai Ambani Hospital","02242699896","Blood bank · 10 am – 6 pm","https://www.kokilabenhospital.com/contacts/phone_directory.html"],
 ["Karnataka","Bengaluru","NIMHANS","08026995435","Blood bank","https://www.nimhans.ac.in/patient-care/other-services","Neurocentre, Bengaluru 560029"],
 ["Karnataka","Bengaluru","Rashtrotthana Blood Centre","08026608870","Blood bank","https://bloodcentre.rashtrotthana.org/about-blood-centre-2/","Bengaluru 560004"],
 ["Tamil Nadu","Chennai","Chennai Blood Centre","04448504455","Blood bank","https://www.chennaibloodcentre.com/contact-us/","Anna Nagar / Ambattur, Chennai"],
 ["Tamil Nadu","Chennai","Indian Voluntary Blood Bank","04448521980","Blood bank","https://www.indianvbloodbank.com/contact-us/","Royapuram, Chennai 600013"]
);
let limit = 9;
function script(){
 const g=$("#needGroup").value,c=$("#needType").value;
 const need=[g,c].filter(Boolean).join(' ');
 $("#script").textContent=need?(lang==="bn"?"আপনাদের কাছে "+need+" আছে কি? কখন ও কোথায় যোগাযোগ করব?":lang==="hi"?"क्या "+need+" उपलब्ध है? कब और कहाँ संपर्क करूँ?":"Do you have "+need+" available? Which desk should I contact and when is it open?"):t("Ask the centre about stock, hours and the right desk.");
}
function nearest(){
 const el=$("#cityNote");
 const fail=()=>el.textContent=t("Choose a city manually.");
 if(!navigator.geolocation)return fail();
 el.textContent=t("Finding nearest area…");
 navigator.geolocation.getCurrentPosition(({coords})=>{
 if(!el.isConnected)return;
 const best=places.map((p,i)=>[distance(p,["",coords.latitude,coords.longitude]),i]).sort((a,b)=>a[0]-b[0])[0];
 if(best[0]>35)return fail();
 document.querySelector('[data-tool="metro:'+Math.floor(best[1]/6)+'"]').click();
 el.textContent=t("Approximate city only.");
 },fail,{timeout:8000})
}
function districts() {
  const state = states[+$("#region").value];
  const list = contacts
    .filter((a) => !state || a[0] === state)
    .map((a) => a[1]);
  $("#district").innerHTML =
    '<option value="">All</option>' +
    [...new Set(list)]
      .sort()
      .map((a) => `<option value="${a}">${a}</option>`)
      .join("");
}
function relaySample(){return '<button type="button" class="text" data-flow="sample">Try a group call list →</button>'}
const expiry=2*60*60*1000;
let expiryTimer;
function helpCard(){
 const region=cities.findIndex(c=>c.toLowerCase()===$("#look").value.trim().toLowerCase());
 const choose=(label,id,items,index)=>`<label>${t(label)}<select id="${id}"><option value="">—</option>${opts(items,index)}</select></label>`;
 ui.modal("Ask someone to help",`<p>Choose a city and optionally add the blood group and component. Share only with someone you trust.</p>
 ${choose("City","helpCity",cities,region)}
 ${choose("Blood group","helpGroup",groups,groups.indexOf($("#needGroup").value))}
 ${choose("Component","helpProduct",products,products.indexOf($("#needType").value))}
 <p id="previewHelp"></p><small>The link contains your selections. The page expires in two hours. No automatic alerts.</small>
 <input id="helpUrl" aria-label="Link" readonly hidden>
 <div class="flow">${button("copyHelp","Copy link","red")}${navigator.share?button("shareHelp","Share"):""}</div><small id="shareNote" role="status"></small>`);
 function update(){
   const selected=["helpCity","helpGroup","helpProduct"].map(k=>$("#"+k).value);
   const [c,g,p]=selected;
   $("#previewHelp").textContent=[cities[c],groups[g],products[p]].filter(Boolean).join(" · ");
   $("#helpUrl").value=c===""?"":location.origin+location.pathname+"#help-"+selected.map(x=>x===""?"x":x).join("-")+"-"+(Date.now()+expiry);
   $("#helpUrl").hidden=true;
   $("#shareNote").textContent="";
   document.querySelectorAll("[data-tool=copyHelp],[data-tool=shareHelp]").forEach(b=>b.disabled=c==="");
 }
 document.querySelectorAll("#modal select").forEach(el=>el.onchange=update);
 update();
}
function recipient(){
 const m=/^#help-([0-4])-([0-7x])-([0-3x])-(\d{13})$/.exec(location.hash);
 const back='<a class="go" href="#directory">Find blood centres →</a>';
 if(!m||+m[4]<=Date.now()||+m[4]>Date.now()+expiry+60000)
   return `<section class="panel"><h2>This link is invalid or expired.</h2>${back}</section>`;
 const [,c,g,p,end]=m, city=cities[c], need=[groups[g],products[p]].filter(Boolean).join(" ");
 const current=location.hash;
 clearTimeout(expiryTimer);
 expiryTimer=setTimeout(()=>{if(location.hash===current)ui.render()},Math.max(0,+end-Date.now()+100));
 const centres=contacts.filter(r=>r[3]&&r[1].includes(city)).sort((a,b)=>Number(a[4]==="General enquiries")-Number(b[4]==="General enquiries"));
 return `<section class="panel helpView"><strong>${city} · ${need}</strong><h1>Can you call a blood centre?</h1>
 <p>Ask about availability and opening hours. Reply to the person who sent you this link.</p>
 <small>Unverified request. Never send money or personal documents.</small>
 <p>${t("Expires")} · ${when(+end)}</p>${back}
 <div class="drives">${centres.map(r=>`<article class="stack"><h3>${r[2]}</h3><small>${r[4]}</small><a class="tel" href="tel:+91${r[3].slice(1)}">${t("Call")} ${r[3]}</a><label>My call result<select class="helpReply">${replies.map((v,i)=>`<option value="${i}">${t(v)}</option>`).join("")}</select></label>${button("replyHelp","Copy reply")}<small role="status"></small></article>`).join("")}</div></section>`;
}
async function copyText(value,note){
 try{await navigator.clipboard.writeText(value);note.textContent=t("Copied. Paste it into your chat.");}
 catch{note.textContent=value;}
}
export function landing(root,api,city){home(root,contacts,api,city)}
export function directory() {
  if(location.hash.startsWith("#help-"))return recipient();
  return `<div class="row heading"><h1>Blood centres</h1><a href="#urgent">Request blood →</a></div>
<section class="lookup panel"><div class="lookupRow">
<label class="where">Find a blood centre by city or name<input id="look" type="search" enterkeyhint="search" maxlength="80" autocomplete="off" placeholder="${t('Enter city or hospital')}"></label>
${button("goList","Search centres","red")}</div>
<div class="shortcuts">${button('nearest','Use my location')}${cities.map((c,i)=>button('metro:'+i,c)).join('')}${button('clearDir','Reset','text')}</div>
<span id="cityNote" role="status"></span>
<details id="detailsArea"><summary>Browse by state and district</summary><div class="filters"><label>State<select id="region"><option value="-1">All</option>${opts(states, -1)}</select></label><label>District or area<select id="district"></select></label></div></details>
</section>
<div id="contactStart" tabindex="-1" class="row heading"><div><h2>Published contacts</h2><small>Partial directory · No live stock here</small></div><div class="flow">${button("phones","With phone number")}${button("favorites","Saved only")}</div></div>
<details class="callguide"><summary>Prepare a call by blood group and component</summary><div class="lookupRow"><label>Blood group<select id="needGroup"><option value="">Any group</option>${groups.map(g=>`<option value="${g}">${g}</option>`).join('')}</select></label>
<label>Component<select id="needType"><option value="">Any</option>${products.map(g=>`<option value="${g}">${g}</option>`).join('')}</select></label>
</div><p id="script"></p></details>
<div id="nextCall" aria-live="polite"></div><div class="helpLine">${button("helpCard","Ask someone to help")}<small>Share a call request without patient details.</small></div>${relay.panel()}
<div class="row checked"><span id="total" aria-live="polite"></span><a href="https://www.indianredcross.org/ircs/ircsbloodbanks/" target="_blank" rel="noreferrer">IRCS · 27 Dec 2026 ↗</a></div><div class="drives" id="listing"></div><div class="flow endlinks">${button("startLookup","Change location")}</div>`;
}
const replies=["Not called","No answer","Unavailable","Call back","Follow up with centre"];
const answer=i=>Number(sessionStorage["reply-"+i])||0;
function resultField(i){return `<label class="reply">My call result<select data-reply="${i}">${replies.map((r,k)=>`<option value="${k}" ${answer(i)===k?"selected":""}>${t(r)}</option>`).join("")}</select></label>`}
function suggest(ids){
  const box=$("#nextCall");
  box.replaceChildren();
  if(!ids.length){
    if($("#listing article .cap")) box.textContent=t("No phone numbers here. Open a listing for contact details.");
    return;
  }
  if(!$("#look").value.trim() && $("#region").value==="-1" && !$("#district").value && !$("[data-tool=favorites]").classList.contains("selected")){
    box.textContent=t("Choose your city above to narrow these results.");
    return;
  }
  const next=ids.find(i=>!answer(i))??ids.find(i=>answer(i)===3);
  const done=ids.filter(i=>answer(i)).length;
  const row=next==null?null:contacts[next];
  box.innerHTML=`<div><b>${done} / ${ids.length} ${t("calls logged")}</b><small>${t("Private to this tab. Call to confirm stock.")}</small></div>
    ${row?`<a class="tel" href="tel:+91${row[3].slice(1)}">${t(answer(next)?"Call back":"Call next")} · ${row[2]}</a>${resultField(next)}`:button("startLookup","Change location")}
    ${done?button("resetCalls","Clear all call results","text"):""}`;
}
export function donorPlan(){
  const city=cities.includes(sessionStorage.giveCity)?sessionStorage.giveCity:"";
  const list=contacts.map((r,i)=>({r,i})).filter(({r})=>city&&r[3]&&r[1].includes(city))
    .sort((a,b)=>Number(a.r[4]==="General enquiries")-Number(b.r[4]==="General enquiries"));
  const pick=list.find(x=>String(x.i)===sessionStorage.giveDesk);
  return `<div class="shortcuts">${cities.map((c,i)=>`<button type="button" data-tool="giveCity:${i}" aria-pressed="${city===c}">${c}</button>`).join("")}</div>
  ${city?`<div class="donorList"><p>${t("Ask when donors can visit, what to bring and whether you need an appointment.")}</p>
  ${list.map(({r,i})=>`<article><strong>${r[2]}</strong><small>${r[4]} · <a href="${r[5]}" target="_blank" rel="noreferrer">${t("Source ↗")}</a></small>
  <div class="flow"><a class="tel" href="tel:+91${r[3].slice(1)}">${t("Call")} ${r[3]}</a>${button("giveDesk:"+i,pick?.i===i?"Hide reminder options":"Plan a call")}</div>
  ${pick?.i===i?`<p>${t("Download a calendar reminder to call tomorrow. No appointment has been booked.")}</p>${button("remind:"+i,"Add to calendar","red")}`:""}</article>`).join("")}</div>`:""}
  <a class="go" href="#directory">${t("Browse all centres →")}</a>`;
}
function remind(i){
 const row=contacts[i], d=new Date(Date.now()+86400000);
 const day=[d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("");
 const stamp=new Date().toISOString().replace(/[-:]/g,"").split(".")[0]+"Z";
 const lines=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Drop of Hope//Call//EN","BEGIN:VEVENT","UID:call-"+day+"-"+i+"@drop-of-hope-india.netlify.app","DTSTAMP:"+stamp,"DTSTART;VALUE=DATE:"+day,"SUMMARY:Call "+row[3],"DESCRIPTION:"+row[2].replaceAll(",",String.fromCharCode(92)+","),"END:VEVENT","END:VCALENDAR",""];
 const a=document.createElement("a");
 a.href=URL.createObjectURL(new Blob([lines.join("\r\n")],{type:"text/calendar"}));
 a.download="centre-call.ics";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
}
function listings() {
  const phones=$("[data-tool=phones]").classList.contains("selected");
  $("[data-tool=phones]").setAttribute("aria-pressed",String(phones));
  const fav=$("#main [data-tool=favorites]").classList.contains("selected");
  sessionStorage.directoryFilters=JSON.stringify([$("#region").value,$("#district").value,$("#look").value,fav,phones]);
  $("#main [data-tool=favorites]").setAttribute("aria-pressed",String(fav));
  document.querySelectorAll("[data-tool^='metro:']").forEach((b,i)=>b.setAttribute('aria-pressed',String($("#look").value===cities[i])));
  const q = $("#look")
    .value.trim()
    .toLowerCase()
    .replace("কলকাতা","kolkata").replace("कोलकाता","kolkata").replace("दिल्ली","delhi").replace("দিল্লি","delhi").replace("मुंबई","mumbai").replace("মুম্বাই","mumbai").replace("বেঙ্গালুরু","bengaluru").replace("बेंगलुरु","bengaluru").replace("चेन्नई","chennai").replace("চেন্নাই","chennai").replace("bangalore", "bengaluru").replace("calcutta","kolkata").replace("bombay","mumbai").replace("madras","chennai");
  let total = 0;
  const callable=[];
  $("#listing").innerHTML =
    contacts.map((row,i)=>({row,i})).sort((a,b)=>Number(!!b.row[3])-Number(!!a.row[3])||Number(a.row[4]==="General enquiries")-Number(b.row[4]==="General enquiries"))
      .map(({row:[region, city, name, number, kind, url,address], i}) => {
        const saved = !!localStorage["centre-" + i];
        if (
          ($("#region").value != "-1" &&
            states[+$("#region").value] !== region) ||
          ($("#district").value && $("#district").value !== city) ||
          ($("#main [data-tool=favorites]").classList.contains("selected") &&
            !saved) ||
          (phones && !number) || !q.split(/[,\s]+/).every(w=>[region, city, name,address].join(" ").toLowerCase().includes(w))
        )
          return "";
        if(number)callable.push(i);
        if (++total > limit) return "";
        return `<article class="stack"><strong class="cap">${city} · ${region}</strong><h3>${name}</h3><small>${kind}</small>${address?`<p>${address}</p>`:""}${number ? `<a class="tel" href="tel:+91${number.slice(1)}"><span>Call</span> ${number}</a>${resultField(i)}${relay.add(i)}` : ""}<div class="flow"><a target="_blank" rel="noreferrer" href="${url}">${number ? "Source ↗" : "View contact ↗"}</a><a target="_blank" rel="noreferrer" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent((name+" "+(address||"")) + " " + region + " " + city)}">Map ↗</a>${button("star:" + i, saved ? "Unsave" : "Save")}${button("flag:"+i, "Report issue","text")}</div></article>`;
      })
      .join("") ||
    `<article class="stack"><h3>${fav?"No saved matches":"No local listing matches"}</h3><p>Try a city instead of a neighbourhood, or browse by state.</p>${button("startLookup","Change location")}${button('clearDir','Clear filters')}</article>`;
  relay.plan();
  suggest(callable);
  $("#total").textContent = Math.min(total, limit) + " / " + total;
  if (total > limit)
    $("#listing").insertAdjacentHTML(
      "beforeend",
      button("more", "Show more", "red"),
    );
}
export function education() {
  return `<section class="panel school"><div><strong class="cap">LEARN · ABO</strong><h2>Why does the component matter?</h2><p>Red cells and plasma follow different ABO rules. This teaching example omits Rh, antibodies and clinical exceptions. Only a transfusion service can choose a product and confirm compatibility.</p><a class="text" href="https://www.lifeblood.com.au/health-professionals/products/component-compatibility" target="_blank" rel="noopener">Australian Red Cross Lifeblood ↗</a></div><div><label>Example recipient<select id="abo">${opts(["O", "A", "B", "AB"])}</select></label><div id="answer" aria-live="polite"></div></div></section>`;
}
function explain() {
  const i = +$("#abo").value;
  $("#answer").innerHTML =
    `<p>Donor groups in this example</p><div class="row line"><b>Red cells</b><strong>${["O", "A, O", "B, O", "AB, A, B, O"][i]}</strong></div><div class="row line"><b>Plasma</b><strong>${["O, A, B, AB", "A, AB", "B, AB", "AB"][i]}</strong></div>`;
}
export function publicInfo() {
  return `<div class="feature"><h1>About Drop of Hope</h1><p>Drop of Hope helps families share the work of finding and calling blood centres. Built by Samrik Dutta. No blood is supplied and no hospital is affiliated.</p></div>
<div class="duo"><article><h2>How it works</h2><p>Choose published numbers, create a two-hour list and privately invite a helper. Each person can take a call and flag callbacks. The stock simulator is separate.</p><a class="go" href="#directory">Find a real centre →</a></article>
<article><h2>Contact & feedback</h2><p>Report broken links and accessibility issues through the creator’s portfolio. Leave out medical or contact details. No emergency support is provided.</p><a class="go" href="https://samrikdutta.netlify.app/" target="_blank" rel="noopener">Creator portfolio ↗</a></article></div>
<section class="panel help"><h2>Frequently asked questions</h2>
${[
  [
    "Is this real stock?",
    "No. Banks, events, requests and predictions in the simulator are fictional. The directory is separate and links to external sources.",
  ],
  [
    "What does registration save?",
    "We keep optional nickname, group, area, radius, component and contact preferences, opt-in, consent time, review date, recorded donation history and hashed device identifiers for up to 90 days after saving. We do not save GPS coordinates or questionnaire answers. Save a recovery code privately. Anyone using it gains profile access. Staff can review aggregate counts by city. There is no public donor directory. Open your donor dashboard to pause or delete your profile. Background alerts store your browser push endpoint with your profile. Turn off alerts to unsubscribe. Other alerts require this site to stay open. Offers and centre holds are separate.",
  ],
  [
    "Who can see an urgent request?",
    "Anyone with the link can see the request and response counts. Messages can be forwarded. The app stores city, optional centre, group, component, units, expiry, response status and hashed browser identifiers. It stores no patient name or GPS coordinates. Close requests on the original browser. Closed or expired records are scheduled for deletion every 15 minutes. WhatsApp copies remain. A centre-reported wait date may be retained against a browser identifier until that date. Self-reported dates are optional on-device data.",
  ],
  [
    "Who can see a simulator request?",
    "Matching available donor accounts see open donor matches. Approved demo staff can review reservations at their assigned centre. WhatsApp sharing opens a draft with a request link. The link alone cannot accept a match.",
  ],
  [
    "What happens when I ignore a request?",
    "It leaves your matching list. Other eligible demo accounts can still accept.",
  ],
  [
    "How do reminders work?",
    "Save a camp on this device or download a calendar event. Import the file into a calendar to schedule reminders. Check the app for changes.",
  ],
  [
    "Privacy",
    "Shared lists store centre IDs, call status, timestamps and hashed random identifiers. Anyone with the link can edit. Access expires after two hours. Scheduled cleanup runs every 15 minutes. For the simulator use fictional details only and a unique password. Supabase stores demo aliases, profile selections, orders, activity and shared event registrations. Netlify hosts the site. Shared data can persist after sign-out. There is no self-service cloud deletion or password recovery. Request account help via the creator link. Search settings stay in this browser. GPS is used locally to select a neighbourhood. Street maps request tiles from OpenStreetMap. Optional voice input may send audio to your browser provider. Use only a demo area name.",
  ],
  [
    "Terms",
    "Educational use only. No medical advice, appointments, official certificates or guaranteed availability. Do not enter real personal data or send real requests. Do not use demo locations for travel.",
  ],
  [
    "Accessibility",
    "Use Tab to move, Enter to activate and Escape to close dialogs. Search results are available as a list. The language selector translates core flows. Some administrative tools and technical reports remain in English.",
  ],
  [
    "Data and models",
    "The five simulated cities reuse six synthetic demand histories. Times marked as checked are database read times. The web guide searches source summaries. The local Docker edition adds hybrid retrieval. Images are AI-generated illustrations.",
  ],
]
  .map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`)
  .join("")}</section>`;
}
export function introStats(s) {
  return `<section class="journey"><div><strong class="cap">01</strong><h3>Search nearby</h3><p>Compare distance and simulated stock.</p></div><div><strong class="cap">02</strong><h3>Choose a route</h3><p>Reserve units or ask a donor.</p></div><div><strong class="cap">03</strong><h3>Follow your request</h3><p>Check the timeline on your dashboard.</p></div></section>${s.stats ? `<div class="row activity"><b>Shared simulation · Last 7 days</b><span>${s.stats[0]} requests · ${s.stats[1]} closed</span></div>` : ""}`;
}
export function allocation(list,query){
 let left=query.units;
 return list.filter(x=>x.count>0).sort((a,b)=>b.count-a.count || a.km-b.km).map(x=>{
   const units=Math.min(left,x.count);left-=units;return {bank:x.bank,units}
 }).filter(x=>x.units>0)
}
export function splitPlan(list, query) {
  if (list.some((x) => x.count >= query.units)) return "";
  const candidates = list
    .filter((x) => x.count > 0)
    .sort((a, b) => b.count - a.count || a.km - b.km);
  let needed = query.units;
  const parts = [];
  for (const r of candidates) {
    if (!needed) break;
    let n = Math.min(needed, r.count);
    parts.push(
      `<div class="line row"><b>${banks[r.bank]}</b><span>${n} ${t("units")} · ${r.km.toFixed(1)} km</span></div>`,
    );
    needed -= n;
  }
  return `<article class="split"><h3>${needed ? "Shortfall in this area" : "Multi-centre estimate"}</h3><p>${needed ? needed + " units short. Try a wider radius." : "One centre cannot cover this search. This estimate combines simulated stock, with no automatic holds."}</p>${parts.join("")}<div class="flow">${!needed&&parts.length<=3?'<button class="red" data-act="book:split">Review combined request</button>':parts.length>3?'<p>Up to three active holds. Select a smaller quantity below.</p>':""}${query.radius < 50 ? button("expand", "Expand to 50 km") : ""}<a href="#directory">Find a real centre →</a></div></article>`;
}
export function timeline(s, r) {
  const tr = s.traces?.[r.id];
  const steps = tr?.steps?.length
    ? tr.steps
    : [[r.status, r.changed || r.created]];
  return `<details><summary>${products[tr?.component ?? r.component ?? 0]} · ${t("Timeline")}</summary>${steps.map(([label, at]) => `<div class="line row"><b>${label}</b><small>${when(at)}</small></div>`).join("")}</details>`;
}
export function nextSteps(s) {
  const joined = (s.drives || []).filter((d) => d.joined);
  const next = (s.drives || [])
    .filter((d) => !d.joined && d.capacity > d.taken)
    .sort(
      (a, b) =>
        Number(b.bank === s.profile?.area) - Number(a.bank === s.profile?.area),
    )[0];
  return `<section class="panel"><h3>My camps</h3>${joined.map((d) => `<div class="line row"><b>${banks[d.bank]} · ${when(d.starts)}</b>${button("leave:" + d.id, "Cancel registration")}</div>`).join("") || "<p>No upcoming registrations.</p>"}${next ? `<div class="line row"><span>Upcoming in ${cities[Math.floor(next.bank / 6)]} · ${places[next.bank][0]} · ${when(next.starts)}</span><a class="go" href="#camps">Find a camp →</a></div>` : ""}</section>`;
}
export function matrix(s, bank) {
  const stock = [...s.stock, ...s.products];
  return `<article class="matrix"><h3>${banks[bank]}</h3><p>Simulated units by component</p><div class="tableScroll"><table><thead><tr><th>Component</th>${groups.map((g) => `<th>${g}</th>`).join("")}</tr></thead><tbody>${products.map((product, i) => `<tr><th>${product}</th>${groups.map((g, j) => `<td>${stock[i * 240 + bank * 8 + j]}</td>`).join("")}</tr>`).join("")}</tbody></table></div></article>`;
}
export function tools(s) {
  return `<div class="panel flow toolkit">${button("repeat", "Recurring reminder")}${s.user.username === "Demo visitor" ? "" : button("alerts", localStorage.dohAlert === "on" ? "Disable tab alerts" : "Enable tab alerts")}${s.user.role === "donor" ? button("card", "Demo donor card") + button("pause", "Pause matching") + (s.resume ? `<small>Resumes ${when(s.resume)}</small>` : "") : ""}${s.requests.some((r) => r.status === "Closed") ? button("certificate", "Participation certificate") : ""}</div>`;
}
export function staff(s, city, practice) {
  const k = s.staff?.bank;
  if (!s.staff?.approved)
    return `<section class="panel flow"><b>Centre staff</b>${practice ? '<a href="/#inventory">Open shared demo →</a>' : s.staff ? `<span>Access pending · ${banks[k]}</span>` : s.user ? button("apply", "Request staff access") : '<button data-act="account">Sign in</button>'}<small>Project owner approval required. Fictional organisations only.</small></section>`;
  return `<section class="panel staff"><h2>${banks[k]}</h2><div class="flow">${button("publish", "Publish demo camp", "red")}${button("add", "Receive stock")}</div><h3>Reservations for review</h3>${s.queue.map((r) => `<div class="flow line">#${r.id} · ${groups[r.blood]} · ${r.units} ${products[r.component]} · ${when(r.expires)}${button("approve:" + r.id, "Approve")}${button("decline:" + r.id, "Decline")}</div>`).join("") || "<p>No reservations waiting.</p>"}<details><summary>Stock receipts</summary>${s.ledger.map((x) => `<p>+${x.delta} · ${products[x.component]} · ${groups[x.blood]} · ${when(x.logged)}</p>`).join("") || "<p>No receipts yet.</p>"}</details></section>`;
}
function printItem(certificate) {
  const count = ui.state().requests.filter((r) => r.status === "Closed").length;
  ui.modal(
    certificate ? "Participation certificate" : "Demo donor card",
    `<div class="ticket"><strong>DROP OF HOPE · SIMULATION</strong><h2>${certificate ? "Participation in the blood supply simulator" : "Demo donor"}</h2><p>${count} completed demo requests in recent history</p><div id="code"></div><small>No medical or identity validity. QR opens the public simulator only.</small></div>${button("print", "Print or save PDF", "red")}`,
  );
  import("./qr.js").then(({ default: qr }) => {
    const code = qr(0, "M");
    code.addData(location.origin + "/#donate");
    code.make();
    if ($("#code")) $("#code").innerHTML = code.createSvgTag(4, 4);
  });
}
export function initNetwork(optsUI) {
  ui = optsUI;relay.initList(contacts,ui.notify);
  if ("serviceWorker" in navigator)
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  document.addEventListener("change",e=>{
    if(e.target.matches("[data-reply]")){
      const id=e.target.dataset.reply,quick=e.target.closest("#nextCall");
      sessionStorage["reply-"+id]=e.target.value;
      listings();
      (quick?$("#nextCall a, #nextCall button"):document.querySelector('#listing [data-reply="'+id+'"]'))?.focus({preventScroll:true});
    }
  });
  document.addEventListener("keydown",e=>{
    if(e.target.id==="look"&&e.key==="Enter")document.querySelector('[data-tool="goList"]').click();
  });
  document.addEventListener("input", (e) => {
    if(["needGroup","needType"].includes(e.target.id)) script();
    if(e.target.id==="region"||e.target.id==="district")$("#look").value="";
    if(e.target.id==="look" && ($("#region").value!=="-1"||$("#district").value)){$("#region").value="-1";districts();}
    if (e.target.id === "region") districts();
    if (["look", "region", "district"].includes(e.target.id)) {
      limit = 9;
      listings();
    }
    if (e.target.id === "abo") explain();
  });
  document.addEventListener("click", async (e) => {
    const el = e.target.closest("[data-tool]");
    if (!el) return;
    const [act, id] = el.dataset.tool.split(":");
    if(act==="helpCard")return helpCard();
    if(act==="copyHelp"||act==="shareHelp"){
      const url=$("#helpUrl").value;
      if(!url)return;
      if(act==="copyHelp")return copyText(url,$("#shareNote"));
      try{await navigator.share({title:"Drop of Hope",url});}catch(err){if(err.name!=="AbortError")$("#helpUrl").hidden=false;}
      return;
    }
    if(act==="replyHelp"){
      const card=el.closest("article"),answer=card.querySelector("select"),note=card.querySelector("[role=status]");
      if(!+answer.value){answer.focus();note.textContent=t("Choose a call result first.");return}
      return copyText(card.querySelector("h3").textContent+" · "+answer.selectedOptions[0].textContent+" · "+when(Date.now()),note);
    }
    if(act==="giveCity"||act==="giveDesk"){
      if(act==="giveCity")sessionStorage.giveCity=cities[+id];
      else sessionStorage.giveDesk=sessionStorage.giveDesk===id?"":id;
      $("#donorPlan").innerHTML=donorPlan();
      const active=document.querySelector('[data-tool="'+act+':'+id+'"]');
      active?.focus({preventScroll:true});
      active?.scrollIntoView({block:act==="giveCity"?"center":"nearest"});
    }
    if(act==="remind")remind(+id);
    if(act==="resetCalls"){
      contacts.forEach((_,i)=>sessionStorage.removeItem("reply-"+i));
      listings();
    }
    if(act==="startLookup"){$("#look").focus();$(".lookup").scrollIntoView({block:"center"})}
    if(act==="nearest") nearest();
    if(act==="phones"){ $("[data-tool=phones]").classList.toggle("selected");limit=9;listings() }
    if(act==="goList"||act==="metro")requestAnimationFrame(()=>{const el=$("#contactStart");el?.focus({preventScroll:true});el?.scrollIntoView()});
    if(act==="clearDir"){$("[data-tool=phones]").classList.remove("selected");$("#needGroup").value="";$("#needType").value="";script()}
    if(act==="metro" || act==="clearDir"){
      $("#region").value="-1";districts();$("#look").value=act==="metro"?cities[+id]:"";
      $("#main [data-tool=favorites]").classList.remove("selected");limit=9;listings();
    }
    if(act==="flag"){
      ui.modal("Report issue",`<h3>${contacts[id][2]}</h3><p>Send the operator a correction flag. No personal details are included.</p>${["Wrong number","Incorrect location","Listing outdated"].map((reason,i)=>button("report:"+id+"-"+i,reason)).join(" ")}`);
    }
    if(act==="report"){
      const [centre,reason]=id.split("-").map(Number);
      if(location.pathname.includes("sandbox"))return ui.notify("Open the shared demo to report a listing.");
      ui.save("report",{centre,reason});
    }
    if (act === "more") {
      limit += 12;
      listings();
    }
    if (act === "favorites") {
      el.classList.toggle("selected");
      listings();
    }
    if (act === "star") {
      const key = "centre-" + id;
      if (localStorage[key]) localStorage.removeItem(key);
      else localStorage[key] = "1";
      listings();
    }
    if (act === "expand") {
      ui.expand();
    }
    if (act === "lite") {
      localStorage.dohLite = localStorage.dohLite === "yes" ? "no" : "yes";
      location.reload();
    }
    if (act === "voice") {
      const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!Speech)
        return ui.notify("Voice input unavailable. Use the area list.");
      ui.modal(
        "Voice search",
        "Say one demo neighbourhood. Your browser may send audio to its provider. Leave out personal details." +
          button("listen", "Start listening", "red"),
      );
    }
    if (act === "listen") {
      const rec = new (
        window.SpeechRecognition || window.webkitSpeechRecognition
      )();
      rec.lang = lang + "-IN";
      el.textContent = "Listening…";
      rec.onresult = (e) => {
        let text = e.results[0][0].transcript.toLowerCase();
        let index = places.findIndex(([n]) => text.includes(n.toLowerCase()));
        if (index < 0) {
          el.textContent = "Try again";
          return;
        }
        $("dialog").close();
        ui.switchArea(index);
      };
      rec.onerror = () => (el.textContent = "Try again");
      rec.start();
    }
    if (act === "card" || act === "certificate")
      printItem(act === "certificate");
    if (act === "print") window.print();
    if (act === "alerts") {
      if (localStorage.dohAlert === "on") localStorage.dohAlert = "off";
      else if (
        "Notification" in window &&
        (await Notification.requestPermission()) === "granted"
      )
        localStorage.dohAlert = "on";
      else return ui.notify("Notifications unavailable. Use Activity.");
      ui.render();
    }
    if (["approve", "decline", "cancelDrive", "join", "leave","wait","unwait"].includes(act)) {
      if (!ui.state().user) {
        sessionStorage.joinDrive = id;
        return ui.auth();
      }
      if (
        ["decline", "cancelDrive"].includes(act) &&
        !confirm("Cancel this simulated item?")
      )
        return;
      ui.save("community", { op: act, id: +id });
      return;
    }
    const date = `<label>Date<input required type="date" name="day" min="${new Date(Date.now() + 86400000).toISOString().slice(0, 10)}"></label>`;
    const forms = {
      apply: `<label>Demo centre<select name="bank">${opts(banks, ui.city() * 6)}</select></label><small>Request access for this demo account. Only the project owner can approve this role.</small>`,
      publish:
        date +
        '<label>Start time (IST)<input type="time" name="time" min="07:00" max="17:00" value="09:00" required></label><label>Capacity<input type="number" value="20" min="1" max="200" name="capacity" required></label>',
      add: `<label>Component<select name="component">${opts(products)}</select></label><label>Blood group<select name="group">${opts(groups)}</select></label><label>Units<input name="units" type="number" min="1" max="100" required></label>`,
      pause:
        '<label>Pause for days<input name="days" type="number" required min="1" max="90" value="7"></label><small>Matching resumes automatically within one hour of the end of this pause.</small>',
      repeat:
        date +
        '<label>Repeat<select name="freq"><option value="WEEKLY">Weekly</option><option value="MONTHLY">Monthly</option></select></label><small>Import into your calendar to review requests. This creates no orders and sets no donation interval.</small>',
    };
    if (Object.hasOwn(forms, act))
      ui.modal(
        el.textContent,
        `<form class="stack" id="operation" data-op="${act}">${forms[act]}<button class="red">Confirm</button></form>`,
      );
  });
  document.addEventListener(
    "submit",
    (e) => {
      if (e.target.id !== "operation") return;
      e.preventDefault();
      e.stopImmediatePropagation();
      const op = e.target.dataset.op,
        fields = Object.fromEntries(new FormData(e.target));
      if (op === "repeat") {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(
          new Blob(
            [
              [
                "BEGIN:VCALENDAR",
                "VERSION:2.0",
                "PRODID:-//Drop of Hope//Demo//EN",
                "BEGIN:VEVENT",
                "UID:" + crypto.randomUUID() + "@drop-of-hope-india.netlify.app",
                "DTSTAMP:" +
                  new Date().toISOString().replace(/[-:]/g, "").split(".")[0] +
                  "Z",
                "DTSTART:" + fields.day.replaceAll("-", "") + "T040000Z",
                "DURATION:PT10M",
                "RRULE:FREQ=" + fields.freq + ";COUNT=12",
                "SUMMARY:Review Drop of Hope demo requests",
                "END:VEVENT",
                "END:VCALENDAR",
                "",
              ].join("\r\n"),
            ],
            { type: "text/calendar" },
          ),
        );
        a.download = "review.ics";
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 10000);
        $("dialog").close();
        return;
      }
      if (op === "publish")
        fields.starts = fields.day + "T" + fields.time + ":00+05:30";
      ui.save("community", { op, ...fields });
    },
    true,
  );
}
export function hydrate() {
  if ($("#listing")) {
    limit = 9;
    const [region,area,term,fav,phones]=JSON.parse(sessionStorage.directoryFilters||'[-1,"","",false]');
    $("#region").value=region;
    districts();
    $("#district").value=area;
    $("#look").value=term;
    $("[data-tool=phones]").classList.toggle("selected",!!phones);
    $("#detailsArea").open=+region>=0||!!area;
    script();
    $("#main [data-tool=favorites]").classList.toggle("selected",!!fav);
    listings();
  }
  if ($("#abo")) explain();
}
