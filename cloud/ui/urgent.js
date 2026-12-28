import {device} from "./device.js";
import {dispatch} from "./alerts.js";
import {plans,savePlan,outside} from "./planner.js";
import {profile} from "./enrol.js";
import {url,key} from "./public-key.js";
import {groups,cities,places,distance} from "./engine.js";
import {t} from "./locale.js";
const Q=s=>document.querySelector(s);
const secret=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,"0")).join("");
const valid=s=>/^[a-f0-9]{64}$/.test(s);
const stamp=s=>new Date(s).toLocaleString("en-IN",{dateStyle:"medium",timeStyle:"short",timeZone:"Asia/Kolkata"})+" IST";
const today=()=>new Date(Date.now()+19800000).toISOString().slice(0,10);
const addDays=(s,n)=>new Date(Date.parse(s)+n*86400000).toISOString().slice(0,10);
const options=items=>items.map((x,i)=>`<option value="${i}">${x}</option>`).join("");
const buttons=items=>items.map((x,i)=>`<label><input type="radio" name="group" required value="${i}"><span>${x}</span></label>`).join("");
const linkBack='<a href="#directory">Find centre numbers →</a>';
let timer;
async function rpc(op,code,data={}){
 return device("urgent",{...data,op,key:code});
}
window.addEventListener("hashchange",()=>clearInterval(timer));
export function urgent(contacts,products){
 clearInterval(timer);
 const main=Q("#main");
 main.innerHTML=`<div class="urgent"><section class="uCard"></section><aside><strong>Need blood now?</strong><p>Call the treating hospital directly. Do not wait for a WhatsApp response.</p>${linkBack}<div id="uNumbers"></div></aside></div>`;
 const box=Q(".uCard");
 function show(html){box.innerHTML=html+'<p role="alert" class="uError"></p>';box.tabIndex=-1;box.focus({preventScroll:true});}
 function issue(message){box.querySelector(".uError").textContent=t(message)}
 function numbers(city){
  const list=contacts.map((r,i)=>({r,i})).filter(({r})=>r[3]&&r[1].includes(cities[city]));
  Q("#uNumbers").innerHTML=list.map(({r})=>`<a href="tel:+91${r[3].slice(1)}">${r[2]}<small>${r[4]} · ${r[3]}</small></a>`).join("");
  return list;
 }
 function summary(r){return `<strong class="uGroup">${groups[r.group]} · ${r.units} ${r.units==1?"unit":"units"} · ${products[r.component]}</strong><p>${where(r)}</p>`}
 function where(r){return [r.centre==null?"":contacts[r.centre][2],cities[r.city]].filter(Boolean).join(", ")}
 function message(r,code){
 return ["Urgent blood request · "+where(r),groups[r.group]+" · "+products[r.component]+" · "+r.units+(r.units==1?" unit":" units"),"Needed by "+stamp(r.expires),"Can you help? Open the link to respond, then reply here. Confirm arrangements directly with the hospital. Never send money.",location.origin+location.pathname+"#offer-"+code].join("\n");
 }
 const code=location.hash.slice(7);
 if(location.hash==="#urgent"){
  show(`<small>1 / 3 · Blood request</small><h1>What does the hospital need?</h1>
  <form class="stack" id="uForm"><fieldset><legend>Blood group</legend><div class="uGroups">${buttons(groups)}</div></fieldset>
  <div class="uTwo uPair"><label>Component<select required name="component"><option value="">Choose</option>${options(products)}</select></label><label>Units needed<input type="number" inputmode="numeric" name="units" min="1" max="20" required></label></div>
  <div class="uTwo"><label>City<select required name="city"><option value="">Choose city</option>${options(cities)}</select></label><button type="button" id="locate">Use my location</button></div>
  <small id="geoStatus" role="status">Location stays on this device. Check the suggested city.</small>
  <label>Hospital or centre<select name="centre"><option value="">Confirm privately</option></select></label>
  <label class="uCheck"><input type="checkbox" id="discover">Invite nearby registered donors</label>
  <div id="matchArea" hidden><label>Area near the hospital<select name="area" disabled></select></label><small>Matching donors can see the request and share its link. Select a centre they can call. No personal details will be sent.</small></div>
  <label>Needed within<select name="hours" required><option value="">Choose</option>${[2,6,12,24].map(h=>`<option value="${h}">${h} hours</option>`).join("")}</select></label>
  <button class="red">Review request →</button></form>
  <div id="review" hidden></div>${valid(localStorage.myRequest)?`<a href="#offer-${localStorage.myRequest}">Open last request →</a>`:""}`);
  const f=Q("#uForm"), city=f.elements.city, dest=f.elements.centre, review=Q("#review");
  plans(f);
  const discover=Q("#discover"), area=f.elements.area;
  function discovery(){
   Q("#matchArea").hidden=!discover.checked;
   area.disabled=!discover.checked;
   area.required=dest.required=discover.checked;
   const start=Number(city.value)*6;
   area.innerHTML='<option value="">Choose area</option>'+(city.value===""?"":places.slice(start,start+6).map((p,i)=>`<option value="${start+i}">${p[0]}</option>`).join(""));
  }
  discover.onchange=()=>{const prev=area.value;discovery();area.value=prev};
  city.onchange=()=>{discovery();dest.innerHTML='<option value="">Confirm privately</option>'+numbers(city.value).map(({r,i})=>`<option value="${i}">${r[2]}</option>`).join("")};
  const manual=outside(f);
  const reset=city.onchange;
  city.onchange=()=>{reset();manual.toggle();box.querySelector("small").textContent=city.value==="outside"?"1 / 2 · Manual sharing":"1 / 3 · "+t("Blood request")};
  Q("#locate").onclick=()=>{
   const status=Q("#geoStatus"),fail=()=>status.textContent=t("Choose a city manually.");
   if(!navigator.geolocation)return fail();
   status.textContent=t("Finding nearest area…");
   navigator.geolocation.getCurrentPosition(({coords})=>{
    if(!f.isConnected||f.hidden)return;
    const [km,i]=places.map((p,i)=>[distance(p,["",coords.latitude,coords.longitude]),i]).sort((a,b)=>a[0]-b[0])[0];
    if(km>35)return fail();
    city.value=Math.floor(i/6);city.onchange();area.value=i;status.textContent=t("Approximate city only.");
   },fail,{timeout:8000});
  };
  f.onsubmit=e=>{
   e.preventDefault();e.stopPropagation();
   const data=Object.fromEntries([...new FormData(f)].map(([k,v])=>[k,v===""?null:+v]));
   if(city.value==="outside"){
    const place=manual.location.value.trim().replace(/\s+/g," ");
    if(!place)return issue("Add a hospital and city.");
    const text=["Blood request · "+place,groups[data.group]+" · "+products[data.component]+" · "+data.units+" unit(s)","Needed by "+stamp(Date.now()+data.hours*3600000),"Please reply here if you can help. Confirm with the hospital directly. Never send money."].join("\n");
    f.hidden=true;review.hidden=false;box.scrollIntoView({block:"start"});
    box.querySelector("h1").textContent="Review your message";box.querySelector("small").textContent="2 / 2 · Manual sharing";
    review.innerHTML='<textarea readonly rows="8" aria-label="Message preview"></textarea><p>No link or tracking. Share only with consent. Forwarded copies cannot be recalled.</p><button id="backManual">Edit</button> <a class="wa" target="_blank" rel="noreferrer">Share on WhatsApp ↗</a> <button id="copyManual">Copy message</button>';
    review.querySelector("textarea").value=text;
    review.querySelector("a").href="https://wa.me/?text="+encodeURIComponent(text);
    Q("#copyManual").onclick=async e=>{const button=e.currentTarget;try{await navigator.clipboard.writeText(text);button.textContent="Copied"}catch{review.querySelector("textarea").select();button.textContent="Use Copy on selected text"}};
    Q("#backManual").onclick=()=>{f.hidden=false;review.hidden=true;box.querySelector("h1").textContent=t("What does the hospital need?");box.querySelector("small").textContent="1 / 2 · Manual sharing"};
    return;
   }
   data.discover=discover.checked;
   f.hidden=true;review.hidden=false;box.scrollIntoView({block:"start"});
   box.querySelector("h1").textContent=t("Check before sharing");
   box.querySelector("small").textContent="2 / 3";
   review.innerHTML=`${summary(data)}${data.discover?`<p>Nearby matching enabled · ${places[data.area][0]}</p>`:""}<p>${data.hours} h</p><p>Anyone with the link can view these details until it closes. WhatsApp messages may be forwarded. Leave out names and medical records.</p>
   <label class="uCheck"><input id="allow" type="checkbox">I have permission to share these details.</label>
   <div class="flow"><button id="editUrgent">Back</button><button id="makeRequest" class="red" disabled>Create share link</button></div>`;
   Q("#editUrgent").onclick=()=>{f.hidden=false;review.hidden=true;box.scrollIntoView({block:"start"});box.querySelector("h1").textContent=t("What does the hospital need?");box.querySelector("small").textContent="1 / 3";issue("")};
   const submit=Q("#makeRequest"), consent=Q("#allow"), id=secret();
   consent.onchange=()=>submit.disabled=!consent.checked;
   submit.onclick=async()=>{
    if(!consent.checked)return;
    submit.disabled=consent.disabled=Q("#editUrgent").disabled=true;
    try{
     const result=await rpc("create",id,data).catch(err=>{if(["Duplicate active request","Please wait a minute"].includes(err.message))throw err;return rpc("read",id)});
     if(!result.owner)throw Error();
     localStorage.myRequest=id;
     if(data.discover)sessionStorage.pendingPush=id;

     if(box.isConnected)location.hash="offer-"+id;
    }catch(err){issue(err.message==="Duplicate active request"?"You already have an identical open request. Open the last request to share it.":err.message==="Please wait a minute"?"Please wait a minute.":"Could not create the link. Check your connection or close an active request. Call the hospital directly.");submit.disabled=consent.disabled=Q("#editUrgent").disabled=false;}
   };
  };
  return;
 }
 function ended(){clearInterval(timer);show('<h1>Request closed or expired</h1>'+linkBack)}
 if(!valid(code))return ended();
 function counts(r){
  return `<div class="uCounts"><span><b>${r.pending}</b>Pending</span><span><b>${r.reviewed}</b>Reviewed</span><span><b>${r.donated}</b>Donated</span></div>`;
 }
 function display(r){
  if(!box.isConnected)return;
  clearInterval(timer);
  if(r.ended)return ended();
  numbers(r.city);
  show(`<small>${stamp(r.expires)}</small><h1>${r.owner?"3 / 3 · Share your request":"Can you help?"}</h1>${summary(r)}
  <div id="uCounts">${counts(r)}</div><p>Offers are unverified until reviewed. Counts do not confirm available units.</p><div id="uAction" class="stack"></div>`);
  const action=Q("#uAction");
  if(r.area!=null){
   const region=document.createElement("p");
   region.textContent="Nearby request · "+places[r.area][0];
   action.before(region);
   if(r.centre!=null){
    const tel=document.createElement("a"), c=contacts[r.centre];
    tel.href="tel:+91"+c[3].slice(1);tel.textContent="Call "+c[2]+" · "+c[3];action.before(tel);
   }
  }
  if(!r.owner){
   const report=document.createElement("details");report.className="carePlan";
   report.innerHTML='<summary>Report a suspicious request</summary><p>Reports go to the project review queue. No personal details are included. Never pay a stranger.</p><select aria-label="Report reason"><option value="payment">Asked for payment</option><option value="wrong">Incorrect details</option><option value="spam">Spam or abuse</option></select><button>Report request</button><small role="status"></small>';
   report.querySelector("button").onclick=async e=>{
    const btn=e.currentTarget;btn.disabled=true;
    try{
     const res=await fetch(url+"/rest/v1/rpc/doh_flag",{method:"POST",headers:{apikey:key,"Content-Type":"application/json"},body:JSON.stringify({code,reason:report.querySelector("select").value}),signal:AbortSignal.timeout(12000)});
     if(!res.ok)throw Error();
     report.lastChild.textContent="Report submitted. This is not an emergency service.";
    }catch{btn.disabled=false;report.lastChild.textContent="Could not send. Try again."}
   };
   action.after(report);
  }
  if(r.owner){
   const text=message(r,code);
   if(r.area!=null&&sessionStorage.pendingPush===code){
    const line=document.createElement("small");line.textContent="Listed for nearby matches. Checking alert service…";action.before(line);
    dispatch("send",{code}).then(()=>{sessionStorage.removeItem("pendingPush");line.textContent="Listed for nearby matches. Alert check complete. Delivery is not guaranteed."}).catch(()=>line.textContent="Listed in donor inboxes. Alerts unavailable. Call the centre or share directly.");
   }
   action.innerHTML=`<label>Message preview<textarea readonly rows="7" id="uMessage"></textarea></label>
   <div class="flow"><a class="wa" rel="noreferrer" target="_blank" href="https://wa.me/?text=${encodeURIComponent(text)}">Share on WhatsApp ↗</a><button id="copyU">Copy message</button></div>
   <small>Choose a chat, then press Send in WhatsApp.</small>
   <div class="uFallback"><strong>Draft stuck on Mac?</strong>
   <p>Copy the message, open a chat in WhatsApp Web, paste with ⌘V and press Return.</p>
   <a id="webU" target="_blank" rel="noreferrer" href="https://web.whatsapp.com/">Open WhatsApp Web ↗</a></div>
   <small id="copyNote" role="status"></small>
   <small>Keep this browser to manage the request.</small>
   <div class="flow"><button id="refreshU">Refresh responses</button><button id="closeU">Close request</button></div>`;
   if(navigator.share){
    const share=document.createElement("button");share.textContent="Share via another app";
    share.onclick=()=>navigator.share({text}).catch(()=>{});Q("#copyU").after(share);
   }
   const preview=Q("#uMessage"), note=Q("#copyNote");
   preview.value=text;savePlan(action,r);
   Q("#copyU").onclick=async()=>{
    try{
     await navigator.clipboard.writeText(text);
     note.textContent=t("Copied. Paste into a WhatsApp chat and press Send.");
    }catch{
     preview.focus();
     preview.setSelectionRange(0,text.length);
     note.textContent=t("Message selected. Press ⌘C on Mac or use Copy, then paste in WhatsApp.");
    }
   };
   Q("#refreshU").onclick=()=>load("read");
   Q("#closeU").onclick=()=>{if(confirm(t("Close this request for everyone?")))load("close")};
  }else if(r.mine==="pending"||r.mine==="reviewed"){
   action.innerHTML=`<h2>${r.mine==="pending"?"Offer recorded · pending review":"Offer reviewed"}</h2><p>Call the centre below to coordinate, or reply in the original chat if you received a link. Confirm before travelling. Only a centre can clear you to donate.</p><small>Review reference · show only to authorised staff</small><code>${r.ref}</code><button id="withdrawU">Withdraw offer</button>`;
   Q("#withdrawU").onclick=()=>load("withdraw");
  }else if(r.hold||["deferred","donated"].includes(r.mine)){
   action.textContent=t("Please check with the centre before offering again.")+" "+(r.hold||"");
  }else {
   screen(action,r);
   profile().then(p=>{
    if(!action.isConnected||!p.active)return;
    const note=document.createElement("small");
    note.className="matchNote";
    note.textContent=t(p.bg===r.group&&Math.floor(p.area/6)===r.city?"Your saved city and blood group match. Screening is still required.":"City or group differs from your profile. Check with the centre before responding.");
    action.prepend(note);
   }).catch(()=>{});
  }
  timer=setInterval(async()=>{
    if(!box.isConnected||!action.isConnected)return;
    if(new Date(r.expires).getTime()<=Date.now())return ended();
    if(document.hidden)return;
    try{
     const update=await rpc("read",code);
     if(!action.isConnected||box.inert)return;
     if(update.ended||r.mine!==update.mine||r.hold!==update.hold)display(update);
     else box.querySelector("#uCounts").innerHTML=counts(update);
    }catch{issue("Refresh failed. Call the hospital to confirm.")}
  },30000);
 }
 function screen(action,r){
  action.innerHTML=`<strong>Confirm with the centre before travelling. Never pay for a match.</strong>
  <form id="uScreen" class="stack"><label>Last donation<select required name="history"><option value="">Choose</option><option value="first">Never donated</option><option value="whole">Whole blood</option><option value="other">Other or unsure</option></select></label>
  <div id="uDates" class="stack" hidden><label>Date of last whole blood donation<input type="date" name="last" max="${today()}"></label>
  <label>Whole blood interval (NBTC, India)<select name="interval"><option value="">Choose</option><option value="90">Male · 90 days</option><option value="120">Female · 120 days</option><option value="ask">Ask the centre</option></select></label></div>
  <label class="uCheck"><input type="checkbox" name="remember">Remember the date on this device</label>
  <small>Self-reported dates stay on this device. They cannot establish eligibility.</small>
  <div id="waitNote" role="status"></div>${r.component>=2?'<label class="uCheck"><input type="checkbox" name="special" required>I checked the component-specific interval with a centre.</label>':""}
  <label class="uCheck"><input required type="checkbox" name="checkedByMe">I am 18 or older and will complete screening at the centre. I consent to recording my offer and any centre review.</label>
  <small>Identity and donation history are not verified online. No automatic hospital notification.</small><button class="red" disabled>Accept and offer to donate</button></form><a href="#donate">Donation guide and centres →</a>`;
  const f=Q("#uScreen"),fields=f.elements, last=fields.last,kind=fields.history,interval=fields.interval;
  let stored=localStorage.dohLastWhole;
  if(stored){
   kind.value="whole";last.value=stored;fields.remember.checked=true;
   const forget=document.createElement("button");forget.textContent=t("Forget saved date");forget.onclick=()=>{localStorage.removeItem("dohLastWhole");screen(action,r)};action.append(forget);
  }
  function inspect(){
   if(stored){kind.value="whole";kind.disabled=true;}else kind.disabled=false;
   const whole=kind.value==="whole",other=kind.value==="other"||interval.value==="ask"&&whole;
   Q("#uDates").hidden=!whole;last.required=interval.required=whole;
   const next=whole&&last.value&&["90","120"].includes(interval.value)?addDays(last.value,+interval.value):"";
   const waiting=next&&next>today();
   const specialist=r.component>=2;
   Q("#waitNote").textContent=waiting?t("Whole blood waiting period until")+" "+next:other||specialist?t("Ask the centre about your donation type and interval before responding."):t("Only a blood centre can decide eligibility.");
   const ok=(!specialist||fields.special.checked)&&!other&&!waiting&&(kind.value==="first"||!!next)&&(!stored||whole&&last.value>=stored);
   if(whole&&last.value&&last.validity.valid&&fields.remember.checked&&(!stored||last.value>=stored))localStorage.dohLastWhole=last.value;
   if(!fields.remember.checked){localStorage.removeItem("dohLastWhole");stored=null;kind.disabled=false;}
   f.querySelector("button").disabled=!ok||!fields.checkedByMe.checked;
   return ok;
  }
  f.oninput=inspect;inspect();
  f.onsubmit=e=>{e.preventDefault();e.stopPropagation();if(inspect()&&f.reportValidity())load("offer")};
 }
 async function load(op){
  if(!box.isConnected||box.inert)return;
  box.inert=true;
  try{display(await rpc(op,code,op==="offer"?{screen:"confirmed"}:{}))}
  catch{issue("Could not update this request. Check your connection and try again.");if(!box.querySelector("button"))box.insertAdjacentHTML("beforeend",'<button>Refresh</button>');if(!box.querySelector("#uAction"))box.querySelector("button").onclick=()=>load("read")}
  finally{box.inert=false}
 }
 show("<h1>Checking request…</h1>");load("read");
}
