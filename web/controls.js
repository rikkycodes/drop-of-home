import {banks} from "./engine.js";
export function overview(o){
 if(!o)return "";
 const max=Math.max(1,...o.volume.map(d=>d.total));
 return `<section class="pulse panel"><div><strong class="guideLabel">REQUESTS · LAST 7 DAYS</strong>
 <div class="spark">${o.volume.map(d=>`<div><b>${d.total}</b><i style="height:${Math.max(2,d.total/max*78)}px"></i><small>${d.day}</small></div>`).join("")}</div>
 <small>${o.statuses.map(x=>x.status+" "+x.total).join(" · ")||"No requests yet"} · All time</small></div>
 <div><strong class="guideLabel">STOCK BY CENTRE</strong>${o.centres.map(d=>`<div class="balance"><span>${banks[d.bank]}</span><b>${d.free} free · ${d.held} held</b></div>`).join("")}</div>
 <div><strong class="guideLabel">MATCH DISTANCE DRIFT</strong><h3>${o.psi===null?"Collecting samples":"PSI "+o.psi.toFixed(3)}</h3><p>${o.bins.reduce((a,b)=>a+b,0)} open request and donor pairs. Compare four distance bands with the training distribution after 30 pairs.</p>
 <small>0–4.5 / 4.5–9 / 9–13.5 / 13.5+ km</small><p>${o.bins.join(" · ")} pairs</p></div></section>`;
}
export function controls(api,modal,user){
 const theme=document.querySelector("#theme");
 function paint(mode){
 document.documentElement.dataset.theme=mode;
 theme.textContent=mode==="dark"?"☀":"☾";
 theme.setAttribute("aria-pressed",String(mode==="dark"));
 }
 paint(localStorage.getItem("theme")||"light");
 theme.onclick=()=>{let mode=document.documentElement.dataset.theme==="dark"?"light":"dark";paint(mode);localStorage.setItem("theme",mode)};
 const pwd='<input type="password" name="password" minlength="10" maxlength="128" required>';
 document.addEventListener("click",async e=>{
 const action=e.target.closest("[data-act]")?.dataset.act;
 if(action==="recover")modal("Reset password",`<form id="reset" class="stack"><label>Username<input name="username" required pattern="[a-z0-9_]{3,32}"></label><label>Recovery code<input name="code" autocomplete="off" required pattern="[0-9a-f]{40}"></label><label>New password · 10+ characters${pwd}</label><button class="red">Reset password</button></form><small>Requires the single-use code generated under Account → Security.</small>`);
 if(action==="security"){
 try{const devices=await api("devices");
 modal("Account security",`<strong>Active sessions</strong>${devices.map(d=>`<div>${d.current?"This session":"Other session"} · ${new Date(d.started).toLocaleString()}</div>`).join("")}<button data-act="disconnect">Sign out other sessions</button>
 ${["patient","donor"].includes(user()?.role)?`<form id="recovery" class="stack"><strong>Single-use recovery code</strong><small>Generating a new code invalidates the previous one.</small><label>Current password${pwd}</label><button class="red">Generate code</button></form>`:""}`);
 }catch(err){modal("Security",err.message)}
 }
 if(action==="disconnect"){try{await api("disconnect",{});modal("Security","Other sessions revoked.")}catch(err){modal("Security",err.message)}}
 });
 document.addEventListener("submit",async e=>{
 const f=e.target;if(!["reset","recovery"].includes(f.id))return;
 e.preventDefault();e.stopImmediatePropagation();
 const submit=f.querySelector("button");submit.disabled=true;
 try{const result=await api(f.id,Object.fromEntries(new FormData(f)));
 if(result.code)modal("Save this code",`<p>Store it privately. It is shown only once.</p><code style="overflow-wrap:anywhere">${result.code}</code>`);
 else modal("Password updated","All sessions were revoked. Sign in with your new password.");
 }catch(err){submit.disabled=false;let msg=f.querySelector("small")||f.appendChild(document.createElement("small"));msg.textContent=err.message}
 },true);
}
