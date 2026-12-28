import {calendar} from "./planner.js";
import {bindAlerts} from "./alerts.js";
import {places,groups,distance} from "./engine.js";
import {url,key} from "./public-key.js";
const components=["Whole blood","Red cells","Plasma","Platelets"];
const questions=[
 "Are you feeling unwell today?",
 "Have you recently had an infection or taken antibiotics?",
 "Have you recently had surgery or a dental procedure?",
 "Have you recently had a tattoo, piercing or other needle exposure?",
 "Do you need to discuss medicines or ongoing treatment?",
 "Do you need to discuss pregnancy, childbirth or breastfeeding?",
 "Have you been advised to wait or been deferred from donating?",
 "Do you need to discuss recent travel or a possible infection exposure?"
];
const today=()=>new Date(Date.now()+19800000).toISOString().slice(0,10);
export function settings(d){
 return `<fieldset class="matchSettings"><legend>Match preferences</legend>
 <label>First name or nickname (optional)<input name="nickname" maxlength="35" autocomplete="off"></label>
 <label>Travel radius<select name="radius">${[5,10,25,50].map(n=>`<option value="${n}" ${n===(d.radius||25)?"selected":""}>${n} km</option>`).join("")}</select></label>
 <small>Approximate distance between selected areas, not driving distance.</small>
 <strong>Requests to show</strong>${components.map((v,i)=>`<label class="enCheck"><input type="checkbox" name="part" value="${i}" ${(d.components?.length?d.components:[0]).includes(i)?"checked":""}>${v}</label>`).join("")}
 <small>Exact group only. The centre decides suitability for each component.</small>
 <label>Do not match before (optional)<input name="after" type="date" min="${today()}" value="${d.hold>=today()?d.hold:""}"></label></fieldset>
 <fieldset class="matchSettings" id="safetyCheck"><legend>Readiness for matching</legend>
 <small>Answers stay on this screen. A yes or uncertain answer pauses matching until you consult a centre. This is not medical clearance.</small>
 ${questions.map((q,i)=>`<label>${q}<select name="health${i}"><option value="">Choose</option><option value="ask">Yes or unsure</option><option value="no">No</option></select></label>`).join("")}
 <div id="intervalFields"><label>Last whole blood donation<input type="date" name="previous" max="${today()}"></label>
 <label>Whole blood interval<select name="gap"><option value="">Choose</option><option value="90">Male · 90 days</option><option value="120">Female · 120 days</option><option value="ask">Other donation type or unsure</option></select></label></div>
 <small id="readyNote" role="status"></small></fieldset>`;
}
export function readiness(f){
 const e=f.elements, first=e.ready.value==="first";
 f.querySelector("#intervalFields").hidden=first;
 e.previous.disabled=e.gap.disabled=first;
 const complete=questions.every((_,i)=>e["health"+i].value==="no");
 const dated=!first&&e.previous.value&&e.gap.value&&e.gap.value!=="ask";
 const day=dated?new Date(Date.parse(e.previous.value)+Number(e.gap.value)*86400000).toISOString().slice(0,10):"";
 const after=[e.after.value,day].sort().pop();
 const waiting=after>today();
 const ok=complete&&(first||dated)&&!waiting&&e.ready.value!=="wait"&&e.adult.value==="yes";
 const flagged=questions.some((_,i)=>e["health"+i].value==="ask")||!first&&e.gap.value==="ask";
 f.querySelector("#readyNote").textContent=waiting?"Waiting period until "+after:flagged?"Discuss your answers with a centre before enabling matches.":ok?"Centre screening is still required.":"Complete the check to enable matching. You can also register paused.";
 return {ok,after:waiting?after:null};
}
export function extra(f){
 const e=f.elements;
 return {radius:+e.radius.value,components:[...f.querySelectorAll("[name=part]:checked")].map(el=>+el.value),after:readiness(f).after,alias:e.nickname.value.trim()};
}
export function recovery(wrap,profile,done){
 const area=wrap.querySelector("#restore");
 area.innerHTML=`<details><summary>Already registered? Restore on this device</summary><p>Enter the one-time recovery code you saved from your donor dashboard. Never share it.</p><input aria-label="Recovery code" type="password" autocomplete="off" maxlength="64"><button type="button">Restore profile</button><small role="alert"></small></details>`;
 area.querySelector("button").onclick=async e=>{
 const btn=e.currentTarget;btn.disabled=true;
 try{const d=await profile("restore",{secret:area.querySelector("input").value.trim()});if(!d.registered)throw Error();done(d)}
 catch{area.querySelector("small").textContent="Recovery failed. Check your connection and use an unused code."}
 finally{btn.disabled=false}
 };
}
const notesEnabled=()=>localStorage.donorAlerts==="on"&&window.Notification?.permission==="granted";
let refresh,active=false,position;
window.addEventListener("hashchange",()=>position=null);
export function watch(profile){
 if(refresh)return;
 async function poll(){
 if(active||((!notesEnabled()||localStorage.backgroundAlerts)&&!document.querySelector("#inbox")))return;
 active=true;
 try{
 const d=await profile();
 const target=document.querySelector("#inbox");
 if(target&&d.registered)cards(target,d,profile);
 if(!notesEnabled()||localStorage.backgroundAlerts||!d.active)return;
 const ids=d.matches.filter(m=>!m.status).map(m=>m.key.slice(-16));
 const seen=JSON.parse(localStorage.alertedOffers||"[]");
 if(ids.some(id=>!seen.includes(id))){
 const registration=await navigator.serviceWorker.getRegistration();
 if(registration?.active)await registration.showNotification("Drop of Home",{body:"New request in your donor dashboard",tag:"donorInbox",data:{donor:true}});
 else new Notification("Drop of Home",{body:"New request in your donor dashboard"});
 }
 localStorage.alertedOffers=JSON.stringify(ids);
 }catch{const n=document.querySelector("#inboxNote");if(n)n.textContent="Unable to refresh. Check your connection."}
 finally{active=false}
 }
 refresh=setInterval(poll,45000);
 window.addEventListener("focus",poll);
 poll();
}
function cards(el,d,profile){
 const current=d.matches.filter(m=>new Date(m.expires).getTime()>Date.now()).map(m=>position?{...m,km:distance(position,places[m.place]).toFixed(1)}:m).sort((a,b)=>a.km-b.km);
 el.innerHTML=current.map(m=>`<article><small>${m.status?"Offer · "+m.status:"New match"} · ~${m.km} km</small><h3>${groups[d.bg]} · ${components[m.component]} · ${m.units} unit(s)</h3><p>${places[m.place][0]} · Until ${new Date(m.expires).toLocaleString("en-IN",{timeZone:"Asia/Kolkata"})} IST</p><div class="flow"><a class="enGo" href="#offer-${m.key}">${m.status?"Manage offer":"Review & accept →"}</a>${m.status?"":`<button data-skip="${m.key}">Decline</button>`}</div></article>`).join("")||`<p>${d.active?"No open matches for your preferences right now.":"Matching paused. Edit your profile to resume."}</p>`;
 const note=el.parentElement.querySelector("#inboxNote");
 note.textContent="Updated "+new Date().toLocaleTimeString();
 el.querySelectorAll("[data-skip]").forEach(b=>b.onclick=async()=>{
 b.disabled=true;
 try{const next=await profile("skip",{key:b.dataset.skip});if(el.isConnected)cards(el,next,profile)}
 catch{note.textContent="Could not decline. Try again.";b.disabled=false}
 });
}
export function dashboard(wrap,d,profile){
 const el=wrap.querySelector("#matchPanel");
 el.innerHTML=`<strong id="hello"></strong><p>${d.radius?d.radius+" km · "+d.components.map(i=>components[i]).join(", "):"Edit your profile to opt in to nearby requests."}</p>
 ${d.hold?`<p>On hold until ${d.hold}</p>`:""}
 <h2>Nearby requests</h2><small>These requests are unverified. Contact the listed centre directly before travelling. Never pay for a match.</small>
 <button id="sortNearby">Sort by my location</button><small id="geoHint" role="status">Distances use your saved area. Only matching requests are shown.</small><div id="inbox"></div><small id="inboxNote"></small>
 <div class="flow"><button id="refreshMatches">Refresh</button><button id="alerts"></button></div>
 <small id="alertNote" role="status"></small>
 <h2>Donation history</h2>${d.history.map(v=>`<p>${v.day} · Centre confirmation recorded · Review from ${v.next}</p>`).join("")||"<p>No confirmed donations recorded here. Offers are not donations.</p>"}
 ${d.hold?'<button id="remind">Download review reminder</button>':""}
 <h2>Profile access</h2>
 <div id="phoneStatus"></div>
 <details><summary>Use my profile on another device</summary><p>Save a one-time code now. It grants access to your donor profile, offers and recorded history. A new code cancels the previous code. Use only on a trusted device. Existing devices stay connected.</p><button id="backup">Generate recovery code</button><output id="backupOut"></output><button id="downloadCode" hidden>Download private recovery code</button></details>`;
 const q=s=>el.querySelector(s);
 position=null;
 q("#sortNearby").onclick=()=>{
  const hint=q("#geoHint"),fail=()=>hint.textContent="Location unavailable. Using your saved area.";
  if(!navigator.geolocation)return fail();
  hint.textContent="Finding your location…";
  navigator.geolocation.getCurrentPosition(async({coords})=>{
   if(!el.isConnected)return;
   position=["",coords.latitude,coords.longitude];
   hint.textContent="From here to each area centre, straight line. Your coordinates stay on this page. Matching radius still uses your saved area.";
   try{cards(q("#inbox"),await profile(),profile)}catch{hint.textContent="Could not refresh. Try again."}
  },fail,{timeout:8000});
 };
 q("#hello").textContent=d.alias||"";
 if(q("#remind"))q("#remind").onclick=()=>calendar(d.hold);
 cards(q("#inbox"),d,profile);
 q("#refreshMatches").onclick=async()=>{try{cards(q("#inbox"),await profile(),profile)}catch{q("#inboxNote").textContent="Could not refresh."}};
 bindAlerts(q("#alerts"),q("#alertNote"));
 q("#backup").onclick=async()=>{
 try{
 const secret=(await profile("backup")).secret;
 q("#backupOut").textContent=secret;
 const download=q("#downloadCode");
 download.hidden=false;
 download.onclick=()=>{
 const link=document.createElement("a");
 link.href=URL.createObjectURL(new Blob([secret],{type:"text/plain"}));link.download="Drop-of-Home-private-recovery.txt";link.click();
 setTimeout(()=>URL.revokeObjectURL(link.href),3000);
 };
 }
 catch{q("#downloadCode").hidden=true;q("#backupOut").textContent="Could not generate a code."}
 };
 mobile(q("#phoneStatus"),d,profile);
}
async function mobile(box,d,profile){
 box.textContent=d.phoneVerified?"Phone ownership verified · identity not independently checked":"Mobile unverified · SMS verification is unavailable.";
 if(d.phoneVerified)return;
 try{
 const cfg=await fetch(url+"/auth/v1/settings",{headers:{apikey:key}}).then(r=>r.json());
 if(!cfg.external?.phone||!box.isConnected)return;
 box.innerHTML='<label>Mobile with country code<input type="tel" placeholder="+91…" autocomplete="tel"></label><button>Send SMS code</button><small role="status"></small>';
 const btn=box.querySelector("button"), input=box.querySelector("input"), note=box.querySelector("small");
 let phone;
 btn.onclick=async()=>{
 btn.disabled=true;
 try{
 const send=async(path,body)=>{
 const r=await fetch(url+"/auth/v1/"+path,{method:"POST",headers:{apikey:key,"Content-Type":"application/json"},body:JSON.stringify(body)});
 if(!r.ok)throw Error();return r.json()
 };
 if(!phone){
 const value=input.value.replace(/\s/g,"");
 if(!/^\+[1-9]\d{7,14}$/.test(value))throw Error();
 await send("otp",{phone:value,channel:"sms"});phone=value;input.value="";input.autocomplete="one-time-code";input.placeholder="SMS code";btn.textContent="Verify code";note.textContent="Enter the code sent to your mobile.";
 }else{
 const v=await send("verify",{type:"sms",phone,token:input.value.trim()});
 if(!v.access_token)throw Error();
 const p=await profile("linkPhone",{},v.access_token);
 if(!p.phoneVerified)throw Error();box.textContent="Phone ownership verified · identity not independently checked";
 }
 }catch{note.textContent="Could not verify. Check the number or code and retry."}finally{btn.disabled=false}
 };
 }catch{}
}
