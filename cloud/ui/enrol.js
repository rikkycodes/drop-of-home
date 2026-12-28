import {device,known,forget} from "./device.js";
import {disable} from "./alerts.js";
import {settings,extra,readiness,dashboard,recovery,watch} from "./matches.js";
import {cities,places,groups,distance} from "./engine.js";
import {url,key} from "./public-key.js";
import {t} from "./locale.js";
const channels={chat:"WhatsApp",call:"Phone call",sms:"SMS"};
const opt=(items,start=0)=>items.map((v,i)=>`<option value="${i+start}">${v}</option>`).join("");
const chips=(name,values)=>values.map(([k,v])=>`<label><input type="radio" name="${name}" value="${k}" required><span>${v}</span></label>`).join("");
export async function profile(op="read",data={},token){
 if(op==="read"&&!known())return {registered:false};
 return device("enrol",{...data,op},token);
}
watch(profile);
export async function enrol(){
 const wrap=document.createElement("div");
 wrap.className="enrol";
 document.querySelector("#main").replaceChildren(wrap);
 const q=s=>wrap.querySelector(s);
 wrap.innerHTML='<p role="status">Opening donor profile…</p>';
 let data;
 try{data=await profile()}catch{
 wrap.innerHTML='<h2>Could not open your profile</h2><button>Retry</button> <a href="#donate">Call a centre →</a> <button id="forget">Reset this browser</button>';
 q("#forget").onclick=()=>{if(confirm("Remove device access? A saved recovery code is needed to restore your profile."))forget()};
 q("button").onclick=enrol;return}
 if(!wrap.isConnected)return;
 function saved(){
  localStorage.hasDonor="yes";
  const city=cities[Math.floor(data.area/6)];
  sessionStorage.giveCity=city;
  wrap.innerHTML=`<section class="enDone"><small>My donor profile</small><h1>${groups[data.bg]} · ${city}</h1>
  <strong>${data.active?"Available for shared requests":"Paused"}</strong><p>${places[data.area][0]} · ${channels[data.channel]}</p>
  <div id="matchPanel"></div>
  <p>Registration is self-reported. A blood centre must screen you before donation.</p>
  <div class="flow"><a class="enGo" href="#donate">Call a centre →</a><button id="editProfile">Edit profile</button>${data.active?'<button id="pauseProfile">Pause</button>':""}</div>
  <details><summary>Privacy &amp; device access</summary>
  <p>Save a recovery code before leaving this browser. Removing other devices also cancels recovery codes and alerts. Generate a new code afterwards.</p>
  <button id="exportData">Download my donor data</button>
  <button id="otherDevices">Disconnect other devices</button>
  <button id="leave">Forget this browser</button></details>
  <hr><small>Manage this profile on this browser until ${new Date(data.expires).toLocaleDateString("en-IN")}. Clearing site data removes access.</small>
  <button class="text" id="eraseProfile">Delete profile</button><p role="alert"></p></section>`;
  dashboard(wrap,data,profile);
  q("#exportData").onclick=()=>{
   const {matches,...mine}=data;
   const a=document.createElement("a");a.download="private-donor-profile.json";
   a.href=URL.createObjectURL(new Blob([JSON.stringify(mine,null,2)],{type:"application/json"}));a.click();
   setTimeout(()=>URL.revokeObjectURL(a.href),5000);
  };
  q("#otherDevices").onclick=async()=>{
   if(!confirm("Disconnect other devices and cancel all recovery codes and alerts?"))return;
   await disable().catch(()=>{});await change("revoke");
  };
  q("#leave").onclick=async()=>{
   if(!confirm("Remove access, private plans and request controls from this browser? You will need your recovery code."))return;
   await disable().catch(()=>{});await forget();
  };
  q("#editProfile").onclick=form;
  async function change(op){
   wrap.inert=true;
   try{data=await profile(op);if(data.registered)saved();else{disable().catch(()=>{});localStorage.removeItem("hasDonor");localStorage.removeItem("donorAlerts");localStorage.removeItem("alertedOffers");form()}}
   catch{q("[role=alert]").textContent=t("Could not save. Please try again.")}
   finally{wrap.inert=false}
  }
  if(data.active)q("#pauseProfile").onclick=()=>change("pause");
  q("#eraseProfile").onclick=()=>{if(confirm(t("Delete donor preferences? Existing offers and centre waiting periods are separate.")))change("delete")};
 }
 function form(){
  wrap.innerHTML=`<a href="#home">← Home</a><h1>${data.registered?"Edit donor profile":"Register as a donor"}</h1>
  <p>Your details stay private. Matching uses your group, area, distance and component preferences.</p>
  ${data.registered?"":'<div id="restore"></div>'}<form id="registerDonor"><div class="enSteps">
  <fieldset><legend>1 · Your blood group</legend><div class="enChips">${chips("bg",Object.entries(groups))}</div></fieldset>
  <fieldset><legend>2 · Where can you donate?</legend>
  <button type="button" id="locateDonor">Use my location</button><small id="whereNote" role="status">Only the selected area is saved.</small>
  <div class="enPair"><label>City<select name="metro" required><option value="">Choose city</option>${opt(cities)}</select></label>
  <label>Area<select name="area" required disabled><option value="">Choose city first</option></select></label></div></fieldset>
  <fieldset><legend>3 · Readiness</legend>
  <label>Are you 18 or older?<select name="adult" required><option value="">Choose</option><option value="yes">Yes</option><option value="no">No</option></select></label>
  <label>Have you checked your donation interval with a centre?<select name="ready" required><option value="">Choose</option><option value="yes">Yes</option><option value="first">Never donated</option><option value="wait">Not yet or unsure</option></select></label>
  <small id="reason" role="status"></small><a href="#guide" target="_blank" rel="noreferrer">Donation guide →</a></fieldset>
  ${settings(data)}<fieldset><legend>4 · How would you like to reply?</legend><div class="enChips channels">${chips("channel",Object.entries(channels))}</div>
  <small>This preference stays private. You contact the requester yourself.</small>
  <label class="enCheck"><input type="checkbox" name="active">Show matching requests in my dashboard</label>
  <label class="enCheck"><input type="checkbox" name="consent" required>Save my preferences, optional nickname, wait date and confirmed donation history with my profile for 90 days. I can pause or delete it.</label></fieldset></div>
  <aside><strong>Registration progress</strong><progress max="4" value="0"></progress><ol>${["Blood group","Area and components","Readiness","Contact preference and consent"].map(v=>`<li>${v}</li>`).join("")}</ol>
  <small>Use a private browser profile. Save a recovery code after registering. Matching starts only after you complete readiness and opt in.</small>
  <button class="red" type="submit">${data.registered?"Save changes":"Register as a donor"}</button><p role="alert"></p>
  <a href="#donate">Plan a visit without registering →</a></aside></form>`;
  if(!data.registered)recovery(wrap,profile,d=>{data=d;saved()});
  const f=q("form"),e=f.elements,submit=q('[type="submit"]');
  function city(){
    const start=+e.metro.value*6;
    e.area.disabled=e.metro.value==="";
    e.area.innerHTML='<option value="">Choose area</option>'+opt(places.slice(start,start+6).map(p=>p[0]),start);
  }
  if(data.registered){
    e.nickname.value=data.alias||"";
    e.bg.value=String(data.bg);e.metro.value=Math.floor(data.area/6);city();e.area.value=data.area;e.channel.value=data.channel;e.active.checked=false;
  }
  const draft="donorSession", fields=["bg","metro","area","radius","channel"];
  const keep=document.createElement("label");
  keep.className="enCheck";keep.innerHTML='<input type="checkbox">Keep group, location and preferences in this tab for 30 minutes. Health answers are never saved.';
  if(!data.registered){
   f.before(keep);
   try{
    const temp=JSON.parse(sessionStorage[draft]);
    if(temp.until>Date.now()){
     keep.firstChild.checked=true;
     for(const k of fields){e[k].value=temp[k];if(k==="metro")city()}
     for(const part of e.part)part.checked=temp.parts.includes(part.value);
    }else sessionStorage.removeItem(draft);
   }catch{}
   keep.onchange=check;
  }
  function check(){
    if(!data.registered){
     if(keep.firstChild.checked)sessionStorage[draft]=JSON.stringify({...Object.fromEntries(fields.map(k=>[k,e[k].value])),parts:new FormData(f).getAll("part"),until:Date.now()+1800000});
     else sessionStorage.removeItem(draft);
    }
    const adult=e.adult.value==="yes",wait=!readiness(f).ok;
    e.active.disabled=wait||!adult;
    if(e.active.disabled&&e.adult.value)e.active.checked=false;
    q("#reason").textContent=t(e.adult.value==="no"?"Registration is for adults only.":"A centre must screen you before donation.");
    const steps=[e.bg.value!=="",e.metro.value!==""&&e.area.value!==""&&!!q("[name=part]:checked"),adult&&!!e.ready.value&&[...f.querySelectorAll("[name^=health]")].every(el=>el.value)&&(e.ready.value!=="yes"||e.gap.value==="ask"||!!(e.previous.value&&e.gap.value)),!!e.channel.value&&e.consent.checked];
    wrap.querySelectorAll("aside li").forEach((el,i)=>el.classList.toggle("complete",steps[i]));
    q("progress").value=steps.filter(Boolean).length;
    q("progress").setAttribute("aria-label",t("Registration progress"));
    q("aside strong").textContent=t("Registration progress")+" · "+q("progress").value+"/4";
    submit.disabled=!steps.every(Boolean);
    const next=steps.indexOf(false);
    q("aside [role=alert]").textContent=next<0?(e.active.checked?"Ready to register for matches":"Matching will be paused."):"Next · "+["Choose a blood group","Select a city, area and component","Complete the readiness questions","Choose how to reply and review consent"][next];
  }
  e.metro.onchange=()=>{city();check()};
  f.oninput=check;check();
  q("#locateDonor").onclick=()=>{
   const note=q("#whereNote"),fail=()=>note.textContent=t("Choose a city manually.");
   if(!navigator.geolocation)return fail();
   note.textContent=t("Finding nearest area…");
   navigator.geolocation.getCurrentPosition(({coords})=>{
    if(!f.isConnected)return;
    const [km,i]=places.map((p,i)=>[distance(p,["",coords.latitude,coords.longitude]),i]).sort((a,b)=>a[0]-b[0])[0];
    if(km>35)return fail();
    e.metro.value=Math.floor(i/6);city();e.area.value=i;note.textContent=t("Check the suggested area.");check();
   },fail,{timeout:8000});
  };
  f.onsubmit=async ev=>{
   ev.preventDefault();ev.stopPropagation();check();if(submit.disabled||f.inert)return;
   f.inert=true;
   try{
    data=await profile("save",{...extra(f),bg:+e.bg.value,area:+e.area.value,channel:e.channel.value,active:e.active.checked&&!e.active.disabled,consent:e.consent.checked});
    sessionStorage.removeItem(draft);if(wrap.isConnected){saved();window.scrollTo(0,0)}
   }catch{q("[role=alert]").textContent=t("Could not save. Please try again.")}
   finally{f.inert=false}
  };
 }
 if(data.registered)saved();else form();
}
