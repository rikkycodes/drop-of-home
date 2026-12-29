import {url,key} from "./public-key.js";
import {groups} from "./engine.js";
const q=s=>document.querySelector(s);
let token,ticket,factor;
async function call(path,body){
 const r=await fetch(url+path,{method:"POST",headers:{apikey:key,"Content-Type":"application/json",...(token?{Authorization:"Bearer "+token}:{})},body:JSON.stringify(body),signal:AbortSignal.timeout(12000)});
 if(!r.ok)throw Error();
 return r.json();
}
function handle(form,fn){
 form.onsubmit=async e=>{
  e.preventDefault();if(form.inert)return;
  form.inert=true;q("#feedback").textContent="Checking…";
  try{await fn();q("#feedback").textContent=""}
  catch{q("#feedback").textContent="Could not confirm. Check sign-in, centre assignment and reference. Look up the current status before retrying."}
  finally{form.inert=false}
 };
}
handle(q("#login"),async()=>{
 const [email,password]=q("#login").elements;
 const data=await call("/auth/v1/token?grant_type=password",{email:email.value,password:password.value});
 token=data.access_token;
 q("#login").reset();
 const existing=data.user.factors?.find(f=>f.factor_type==="totp"&&f.status==="verified");
 if(existing)factor=existing.id;
 else{
 const fresh=await call("/auth/v1/factors",{factor_type:"totp",issuer:"Drop of Hope",friendly_name:"Staff "+Date.now()});
 factor=fresh.id;q("#setup").textContent=fresh.totp.secret;
 }
 q("#login").hidden=true;q("#mfa").hidden=false;
 setTimeout(()=>location.reload(),900000);
});
handle(q("#mfa"),async()=>{
 const path="/auth/v1/factors/"+factor;
 const challenge=await call(path+"/challenge",{});
 const verified=await call(path+"/verify",{challenge_id:challenge.id,code:q("#mfa input").value});
 if(!verified.access_token)throw Error();
 token=verified.access_token;q("#setup").textContent="";q("#mfa").reset();q("#mfa").hidden=true;q("#desk").hidden=false;
});
q("#exit").onclick=async()=>{
 q("#desk").hidden=true;
 try{await fetch(url+"/auth/v1/logout?scope=local",{method:"POST",headers:{apikey:key,Authorization:"Bearer "+token},signal:AbortSignal.timeout(5000)})}
 finally{token=null;location.reload()}
};
q("#lookup input").oninput=()=>{ticket=null;q("#record").replaceChildren()};
handle(q("#lookup"),async()=>{
 ticket=q("#lookup input").value.trim();q("#record").replaceChildren();await review("lookup",null,null);
});
async function review(step,review_day,units){
 const id=ticket;
 const result=await call("/rest/v1/rpc/doh_check_visit",{ticket:id,step,review_day,units});
 if(id!==ticket)return;
 const panel=q("#record");
 panel.textContent="Centre "+result.centre+" · "+groups[result.group]+" · "+["Whole blood","Red cells","Plasma","Platelets"][result.component]+" · "+result.status+(result.units?" · "+result.units+" units credited":"");
 const actions={pending:["reviewed","deferred"],reviewed:["donated","deferred"],donated:result.units?[]:["supply"]}[result.status]||[];
 if(!actions.length)return;
 const form=document.createElement("form");form.className="stack";
 form.innerHTML='<label>Record outcome<select required><option value="">Choose</option>'+actions.map(x=>'<option value="'+x+'">'+(x==="supply"?"Confirm units supplied":x)+'</option>').join("")+'</select></label><label hidden>Next review date<input type="date"></label><label hidden>Confirmed units<input type="number" min="1" max="20"></label><label><input type="checkbox" required> I verified this outcome against the centre record.</label><button class="red">Record outcome</button>';
 const [choice,date,count]=form.elements;
 choice.onchange=()=>{
 date.required=["donated","deferred"].includes(choice.value);date.parentNode.hidden=!date.required;
 count.required=choice.value==="supply";count.parentNode.hidden=!count.required;
 };
 handle(form,async()=>{if(confirm("Record this outcome? This action is logged."))await review(choice.value,date.required?date.value:null,count.required?+count.value:null)});
 panel.append(form);
}
