import {cities,places} from "./engine.js";
import {t,lang} from "./locale.js";
const qs=[
 ["Are you 18 or older?","Yes"],
 ["Do you feel well today?","Yes"],
 ["Have you checked when you can next donate?","Yes"],
 ["Have you recently had an infection or taken antibiotics?","No"],
 ["Have you recently had surgery or a dental procedure?","No"],
 ["Have you recently had a tattoo, piercing or other needle exposure?","No"],
 ["Do you need to discuss medicines or ongoing treatment?","No"],
 ["Do you need to discuss pregnancy, childbirth or breastfeeding?","No"],
 ["Have you been advised to wait or been deferred from donating?","No"],
 ["Do you need to discuss recent travel or a possible infection exposure?","No"]
];
export function home(root,contacts,api,city){
 const photo=localStorage.dohLite!=="yes"&&navigator.onLine;
 const lines=contacts.filter(r=>r[3]);
 root.innerHTML=`<div class="hub">
 <section class="startHere"><div class="startCopy"><span class="eyeline"><i></i>Blood donation · India</span>
 <h1>Give blood.<br><em>Stay connected.</em></h1>
 <p>Ask nearby donors for help or choose when you can give blood.</p>
 <div class="startChoices"><a class="needNow" href="#urgent">Request blood →</a><a class="enGo" href="#register">${localStorage.hasDonor?"Donor dashboard":"Register as a donor"}</a></div></div>
 ${photo?'<img src="/donor.webp" alt="" fetchpriority="high">':""}</section>
 <section class="urgentStrip"><div><strong>Need blood urgently?</strong><p>Call the hospital first. Share a request with your contacts while you arrange help.</p></div><a class="emergency" href="#directory">Find a blood centre →</a>
 <div id="phoneQR" aria-hidden="true"></div></section>
 <section class="hubFind"><div><small>Blood centre directory</small><h2>Who can I call?</h2></div>
 <form id="quickFind"><input aria-label="City or hospital" placeholder="${t("Enter city or hospital")}" type="search" maxlength="80" required><button class="red">Search centres</button></form>
 <div class="hubCities">${cities.map((c,i)=>`<button data-place="${i}">${c}</button>`).join("")}</div>
 <div id="localLines" aria-live="polite"></div>
 <div class="facts"><span><b>${contacts.length}</b>Directory entries</span><span><b>${lines.length}</b>Published phone numbers</span><span><b>${cities.length}</b>Cities with direct calls</span></div></section>
 <section class="hubRow"><div class="hubEvents">
 <small>Community calendar · Demo</small><h2>Donation camps</h2>
 <p>Explore sample events. Confirm real donation visits with a centre.</p>
 <div id="homeDrives"></div><a href="#camps">Explore demo camps →</a></div>
 ${photo?'<img src="/camp.webp" loading="lazy" alt="">':""}</section>
 <section class="howTo"><small>How it works</small><h2>From a request to a response</h2>
 <div class="threeSteps">${[["#urgent","Request blood","Choose a group, component, city and time frame."],["#directory","Coordinate calls","Split calls with family and keep track of replies."],["#register","Respond as a donor","Open a shared link, check the details and offer to help."]].map(([u,title,copy],i)=>`<a href="${u}"><small>0${i+1} ↗</small><h3>${title}</h3><p>${copy}</p></a>`).join("")}</div></section>
 <section class="hubReady"><div><small>Before you donate</small><h2>Donation readiness</h2><p>Answers stay on this page. A centre makes the final decision.</p></div><div id="readiness" aria-live="polite"></div></section>
 <section class="learnMore"><small>Resources</small><h2>Questions families ask</h2>
 ${[["Can I rely on the stock figures?","Stock in the simulator is fictional. Call a centre to confirm availability and opening hours."],["Will donors get an automatic alert?","You can opt into nearby dashboard matches or share directly on WhatsApp. Opt in to alerts on supported browsers. Delivery is not guaranteed."],["What can a requester see?","Requesters see response counts. Your registration details stay private. Contact the sender directly to coordinate."]].map(([a,b])=>`<details><summary>${a}</summary><p>${b}</p></details>`).join("")}
 <details><summary>What if nobody responds?</summary><p>Call the treating hospital. Check other centres by phone and ask family to split the calls. An offer does not confirm supply.</p><a href="#directory">Find centre numbers →</a></details>
 <details><summary>How do I plan repeat visits?</summary><p>Open your request, select Plan a repeat request and download a private calendar reminder. Review the details with the centre before sharing again.</p></details>
 <details><summary>How do I spot a suspicious request?</summary><p>Check the centre independently. Never share a recovery code, identity document or payment with a stranger.</p></details>
 <a href="#guide">Donation guide →</a></section>
 <section class="orgEntry"><div><small>For organisations</small><h2>Manage a centre or camp?</h2><p>Try the staff workspace with simulated inventory and events.</p></div><div class="flow"><a href="/centre.html">Staff review →</a><a href="#inventory">Open demo workspace →</a></div></section></div>`;
 const hub=root.querySelector(".hub");
 const q=s=>hub.querySelector(s);
 if(window.innerWidth>=850&&navigator.onLine)import("./qr.js").then(({default:qr})=>{
 const el=q("#phoneQR");if(!el)return;
 const code=qr(0,"M");code.addData(location.origin+"/#urgent");code.make();
 el.innerHTML=code.createSvgTag(3,4)+"<span>Scan to request<br>on your phone</span>";
 }).catch(()=>{});
 const search=q("#quickFind");
 search.onsubmit=e=>{
  e.preventDefault();e.stopPropagation();
  const value=search.querySelector("input").value.trim();if(!value)return;
  sessionStorage.directoryFilters=JSON.stringify(["-1","",value,false,false]);location.hash="directory";
 };
 root.querySelectorAll("[data-place]").forEach(btn=>btn.onclick=()=>{
  const c=cities[+btn.dataset.place];
  search.querySelector("input").value=c;
  root.querySelectorAll("[data-place]").forEach(b=>b.setAttribute("aria-pressed",String(b===btn)));
  q("#localLines").innerHTML=`<p>${t("Call to confirm availability")}</p><div>${lines.filter(r=>r[1].includes(c)).map(r=>`<a href="tel:+91${r[3].slice(1)}"><strong>${r[2]}</strong><span>${r[4]}</span><b>${t("Call")} ${r[3]}</b></a>`).join("")}</div>`;
 });
 search.oninput=()=>{q("#localLines").replaceChildren();root.querySelectorAll("[data-place]").forEach(b=>b.setAttribute("aria-pressed","false"))};
 const answers=[];
 function step(i){
 const el=q("#readiness");
 if(i===qs.length){
 el.innerHTML=`<h3>${t(answers.every(Boolean)?"Next step · Centre screening":"Speak to a centre first")}</h3><p>${t("This is not clearance to donate.")}</p><a href="#donate">Plan a visit →</a> ${answers.every(Boolean)?'<a href="#register">Register as a donor</a>':""} <button>Start again</button>`;
 el.querySelector("button").onclick=()=>step(0);return;
 }
 el.innerHTML=`<small>${i+1} / ${qs.length}</small><progress aria-label="Questions answered" max="${qs.length}" value="${i}"></progress><h3>${t(qs[i][0])}</h3><p>${t(["Registration is for adults.","Tell the centre how you feel before your visit.","First donation? Ask the centre what to expect.","Include recent treatment, even if you feel better.","The centre will ask about recovery.","Discuss the date with the centre privately.","Do not change medication to donate.","Discuss personal circumstances privately.","Ask when to return for review.","Tell the centre where and when you travelled."][i])}</p><div class="flow"><button class="red">Yes</button><button>No</button><button>Unsure</button>${i?'<button class="text">Back</button>':""}</div>`;
 el.querySelectorAll("button").forEach((b,j)=>b.onclick=()=>{if(j===3)return step(i-1);answers[i]=j===(qs[i][1]==="Yes"?0:1);step(i+1)});
 }
 step(0);
 const panel=q("#homeDrives");
 api("state?area="+city*6+"&radius=25").then(s=>{
 const items=(s.drives||[]).filter(d=>Math.floor(d.bank/6)===city&&Date.parse(d.starts)>Date.now()).sort((a,b)=>Date.parse(a.starts)-Date.parse(b.starts)).slice(0,3);
 for(const d of items){
 const p=document.createElement("p");p.textContent=places[d.bank][0]+" · "+cities[city]+" · "+new Date(d.starts).toLocaleString(lang+"-IN",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Kolkata"});panel.append(p);
 }
 }).catch(()=>{});
}
