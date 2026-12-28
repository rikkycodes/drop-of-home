import {places,distance} from "./engine.js";
const data=await (await fetch("./demo.json")).json();
const stock=Array.from({length:48},(_,i)=>[13,6,18,4,24,7,9,3][i%8]+i*13%11-3);
const requests=[],events=[],history=[];
const sigmoid=x=>1/(1+Math.exp(-x));
// Marginalise missing features using node cover, exact over eight feature subsets.
function margin(name,x,mask=255){
 const [base,trees]=data.models[name];
 return trees.reduce((s,[left,right,features,values,cover])=>{
 function visit(n){
 if(left[n]<0)return values[n];
 const f=features[n],a=left[n],b=right[n];
 if(mask & (1<<f))return visit(Math.fround(x[f])<Math.fround(values[n])?a:b);
 return (visit(a)*cover[a]+visit(b)*cover[b])/(cover[a]+cover[b]);
 }
 return s+visit(0);
 },base);
}
function explain({km,accepted,missed,days}){
 const inputs=[km,(accepted+2)/(accepted+missed+4),days];
 const v=Array.from({length:8},(_,m)=>margin("response",inputs,m));
 const effects=[1,2,4].map(bit=>v.reduce((s,val,i)=>i&bit?s:s+(v[i|bit]-val)*(i===0||i===(7^bit)?1/3:1/6),0));
 return {inputs,effects,base:v[0],score:sigmoid(v[7]),observations:accepted+missed};
}
function risk(name,i,count){
 const w=data.plans[i].weeks;
 return sigmoid(margin(name,[...w,count,count-w.reduce((a,b)=>a+b,0)/w.length]));
}
function guide(question){
 const q=question.toLowerCase().trim().replace(/[?।]+$/,"");
 const skip=message=>({question,mode:"abstain",message,sources:[]});
 if(/@|(?:\d[ .+-]*){7}|emergency|urgent|need blood|bleeding|dizzy|chest pain|unconscious|right now|ambulance/.test(q))return skip("This is a simulation. Contact a hospital directly for urgent needs. Omit personal details.");
 if(/\b(can i|am i|i have|my |eligible|eligibility|should i|i am|ignore|diagnose|medication|pregnant|diabetes|tattoo)\b/.test(q))return skip("For individual advice, please speak to a blood centre.");
 let selected,message,mode="extractive";
 for(const doc of data.docs)for(const [prompt,reply] of Object.values(doc.translations||{})){
 if(q===prompt.replace(/[?।]+$/,"")){selected=doc;message=reply;mode="translated"}
 }
 if(!selected){
 const terms=q.match(/[a-z0-9]+/g)||[];
 const ranked=data.docs.map(d=>[d,d.tags.split(" ").filter(w=>terms.includes(w)).length]).sort((a,b)=>b[1]-a[1]);
 if(!ranked[0][1]||/[ऀ-৿]/.test(q))return skip("No verified match. Choose a suggested question or ask a blood centre.");
 selected=ranked[0][0];message=selected.answer;
 }
 const row={question,message,mode,sources:[selected]};
 history.push(row);if(history.length>6)history.shift();return row;
}
function finish(r,status){
 if(r.status==="Reserved"&&status!=="Closed")stock[r.bank*8+r.group]+=r.units;
 r.status=status;events.unshift({message:status+" request #"+r.id,time:Date.now()});
}
export function simulate(path,b){
 const [route,query]=path.split("?"),params=new URLSearchParams(query);
 if(route==="benchmarks")return data.report;
 if(route==="guide")return b?guide(b.question):{history,metrics:data.metrics,unseen:data.unseen,translations:data.docs.filter(x=>x.translations).map(x=>x.translations)};
 if(route==="guide/clear"){history.length=0;return {}}
 if(route==="explain")return explain(b);
 if(route==="scenario"){
 if(b.due>b.stock)throw Error("Expiring units cannot exceed stock.");
 return {shortage:risk("shortage",b.slot,b.stock),expiry:b.due?risk("expiry",b.slot,b.due):0};
 }
 for(const r of requests)if(["Pending","Reserved"].includes(r.status)&&Date.parse(r.expires)<=Date.now())finish(r,"Expired");
 if(route==="state"){
 const origin=places[+params.get("area")];
 const nearby=places.map(([,y,x],bank)=>({bank,lat:y+.009,lon:x-.006,km:distance(origin,["",y+.009,x-.006])})).filter(x=>x.km<=+params.get("radius")).sort((a,b)=>a.km-b.km);
 const plans=data.plans.map((p,i)=>({...p,count:stock[i],gap:Math.max(0,p.demand-stock[i]),risk:risk("shortage",i,stock[i])}));
 return {stock,nearby,plans,requests,events,user:{role:"patient",username:"Demo visitor"},notices:[]};
 }
 if(route==="requests"){
 if(requests.some(r=>r.group===b.group&&r.area===b.area&&["Reserved","Pending"].includes(r.status)))throw Error("You already have an open request for this group and area.");
 const r={...b,id:requests.length+1,created:new Date().toISOString(),expires:new Date(Date.now()+1800000).toISOString(),status:"Pending"};
 if(b.bank!==null){
 const slot=b.bank*8+b.group;
 if(b.units>stock[slot])throw Error("Insufficient stock.");
 stock[slot]-=b.units;r.status="Reserved";
 }else r.candidates=places.filter(p=>distance(p,places[b.area])<=b.radius).length;
 requests.unshift(r);events.unshift({message:"Opened request #"+r.id,time:Date.now()});return {};
 }
 if(route.startsWith("requests/")){
 const [,id,op]=route.split("/"),r=requests.find(x=>x.id===+id);
 if(!r||!["Reserved","Pending"].includes(r.status))throw Error("This request is no longer active.");
 finish(r,op==="cancel"?"Cancelled":"Closed");return {};
 }
 throw Error("This action requires the full local app.");
}
