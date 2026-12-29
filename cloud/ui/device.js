import {url,key} from "./public-key.js";
const hosted=["drop-of-hope-india.netlify.app","drop-of-home.netlify.app"].includes(location.hostname);
const valid=x=>/^[a-f0-9]{64}$/.test(x||"");
let ready;
async function gateway(route,data={},prior){
 const response=await fetch("/api/device",{method:"POST",headers:{"Content-Type":"application/json","X-DOH":"1"},body:JSON.stringify({route,data,prior}),signal:AbortSignal.timeout(17000)});
 if(!response.ok){
 const reason=(await response.json().catch(()=>({}))).message;
 throw Error(reason||"Device unavailable");
 }
 return response.json();
}
async function connect(){
 await gateway("init",{},localStorage.requestActor);
 if(!(await gateway("check")).ok)throw Error();
 localStorage.deviceReady="yes";
 localStorage.removeItem("requestActor");
}
export function known(){return !!(localStorage.deviceReady||valid(localStorage.requestActor))}
export async function device(route,data,token){
 if(hosted){
 if(!ready)ready=(navigator.locks?navigator.locks.request("doh-device",connect):connect()).catch(err=>{ready=null;throw err});
 await ready;
 return gateway(route,data);
 }
 // Development builds use direct RPCs with fictional fixtures only.
 if(!valid(localStorage.requestActor))localStorage.requestActor=Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,"0")).join("");
 const b={...data,actor:localStorage.requestActor};
 const push=route==="notify";
 const res=await fetch(url+(push?"/functions/v1/donor-notify":"/rest/v1/rpc/doh_"+route),{method:"POST",headers:{apikey:key,"Content-Type":"application/json",...(token?{Authorization:"Bearer "+token}:{})},body:JSON.stringify(push?b:{b}),signal:AbortSignal.timeout(15000)});
 if(!res.ok)throw Error();
 return res.json();
}
export async function forget(){
 if(hosted)await gateway("clear");
 for(const name of ["deviceReady","requestActor","myRequest","hasDonor","donorAlerts","backgroundAlerts","alertedOffers","familyPlans","dohLastWhole"])localStorage.removeItem(name);
 sessionStorage.removeItem("donorSession");
 location.reload();
}
