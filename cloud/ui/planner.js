import {cities,groups} from "./engine.js";
const storage="familyPlans";
function read(){
 try{return JSON.parse(localStorage[storage]).filter(x=>x.until>Date.now()&&cities[x.city]&&groups[x.group]).slice(0,5)}catch{return []}
}
export function calendar(date,summary="Review arrangements with your centre"){
 if(!/^\d{4}-\d\d-\d\d$/.test(date))return;
 const stamp=new Date().toISOString().replace(/[-:]/g,"").slice(0,15)+"Z";
 const lines=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Drop of Hope//Care//EN","BEGIN:VEVENT","UID:"+crypto.randomUUID()+"@drop-of-hope-india.netlify.app","DTSTAMP:"+stamp,"DTSTART;VALUE=DATE:"+date.replaceAll("-",""),"SUMMARY:"+summary,"END:VEVENT","END:VCALENDAR",""];
 const a=document.createElement("a");
 a.href=URL.createObjectURL(new Blob([lines.join("\r\n")],{type:"text/calendar"}));a.download="reminder.ics";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
}
export function plans(form){
 const items=read();localStorage[storage]=JSON.stringify(items);
 if(!items.length)return;
 const wrap=document.createElement("details");wrap.className="carePlan";form.before(wrap);
 wrap.innerHTML="<summary>Saved requests on this device ("+items.length+")</summary><p>Check details again with the centre. You choose when to share.</p>";
 for(const item of items){
 const row=document.createElement("div");row.className="flow";
 row.innerHTML="<button>Use saved details</button><button>Remove</button>";
 row.firstChild.textContent=groups[item.group]+" · "+cities[item.city]+" · "+(item.date||"Use details");
 row.firstChild.onclick=()=>{
 const e=form.elements;
 e.city.value=item.city;e.city.onchange();
 for(const name of ["group","component","units","centre"])e[name].value=item[name]??"";
 e.hours.value="";form.querySelector("#discover").checked=false;form.querySelector("#discover").onchange();
 wrap.open=false;e.component.focus();
 };
 row.lastChild.onclick=()=>{items.splice(items.indexOf(item),1);localStorage[storage]=JSON.stringify(items);row.remove();if(!items.length)wrap.remove();else wrap.firstChild.textContent="Saved requests ("+items.length+")"};
 wrap.append(row);
 }
}
export function savePlan(action,r){
 const box=document.createElement("details");box.className="carePlan";
 box.innerHTML='<summary>Plan a repeat request</summary><p>Save group, units, component, city and centre here for up to 90 days. Anyone using this browser can see them. No automatic posting.</p><label>Next check-in (optional)<input type="date"></label><button>Save on this device</button><button disabled>Download calendar reminder</button><small role="status"></small>';
 const input=box.querySelector("input"),[save,add]=box.querySelectorAll("button");
 input.min=new Date(Date.now()+19800000).toISOString().slice(0,10);
 input.oninput=()=>add.disabled=!input.value||!input.validity.valid;
 add.onclick=()=>calendar(input.value);
 save.onclick=()=>{
 if(!input.reportValidity())return;
 const {group,city,component,units,centre}=r;
 const items=read(),note=box.lastChild;
 if(items.length>=5){note.textContent="Remove a saved request first. Limit of five.";return}
 localStorage[storage]=JSON.stringify([{group,city,component,units,centre,date:input.value,until:Date.now()+90*86400000},...items]);
 note.textContent="Saved. Open Request blood to reuse or remove it.";save.disabled=true;
 };
 action.append(box);
}
export function outside(form){
 const city=form.elements.city;
 city.add(new Option("Other city · share manually","outside"));
 const section=document.createElement("div");
 section.hidden=true;
 section.innerHTML='<label>City and hospital<input maxlength="100" placeholder="Hospital, city" autocomplete="off" disabled></label><small>Only share public location details. Outside our five matching cities, you can create a message without a public link, inbox matching or tracking.</small>';
 form.querySelector("#geoStatus").after(section);
 const location=section.querySelector("input");
 const toggle=()=>{
 const custom=city.value==="outside";
 section.hidden=!custom;location.disabled=!custom;location.required=custom;
 const discover=form.querySelector("#discover");
 if(custom){discover.checked=false;discover.onchange()}
 for(const ctrl of [form.elements.centre,discover]){
 ctrl.disabled=custom;ctrl.closest("label").hidden=custom;
 }
 };

 return {toggle,location};
}
