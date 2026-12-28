import {url,key} from './public-key.js';
import {t} from './locale.js';
const $=s=>document.querySelector(s);
const secret=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),n=>n.toString(16).padStart(2,"0")).join("");
const sample=['River Demo Centre','Garden Demo Centre','Lake Demo Centre'];
const labels={ready:"To call",claim:"On call",missed:"No answer",retry:"Call back",done:"Finished"};
const ctl=(op,label,id='',cls='')=>`<button type="button" class="${cls}" data-flow="${op}" data-id="${id}">${t(label)}</button>`;
let contacts, toast, timer, room, pending=null, first;
const valid=k=>/^[a-f0-9]{64}$/.test(k);
const route=()=>location.hash.slice(6);
export function isList(){return location.hash.startsWith('#list-')&&valid(route())}
export function panel(){
 return `<aside id="plan" class="board"></aside>`;
}
function selected(){
 return (sessionStorage.dohPicks||'').split(',').filter(x=>/^\d+$/.test(x)).map(Number).filter(id=>contacts[id]?.[3]);
}
export function plan(){
 if(!$('#plan'))return;
 const ids=selected();
 $('#plan').classList.toggle('hasPicks',ids.length>0);
 document.querySelectorAll('[data-flow=pick]').forEach(b=>{
  const on=ids.includes(+b.dataset.id);b.setAttribute('aria-pressed',String(on));b.textContent=t(on?'✓ On list':'+ Call list')
 });
 $('#plan').innerHTML=`<div class="planrow"><div><h3>${t('Calling together?')} ${ids.length?' · '+ids.length+'/8':''}</h3><small>${t('Choose centres and split the calls with someone you trust.')}</small></div><div class="flow">${valid(sessionStorage.lastBoard)?`<a href="#list-${sessionStorage.lastBoard}">${t('Reopen list')}</a>`:''}${ctl('sample','Try a sample')}${ids.length?ctl('start','Create call list','','red'):''}</div></div>`+
 (ids.length?`<div class="flow picks">${ids.map(i=>ctl('pick',contacts[i][2]+' ×',i)).join('')}</div>`:'')
}
export function add(id){return ctl('pick','+ Call list',id)}
function paint(b){
 const link=location.origin+'/#list-'+route();
 const progress=b.rows.filter(r=>r.step==='done').length;
 const title=b.sample?'Practice call list':'Shared call list';
 $('#main').innerHTML=`<section class="work"><a class="go" href="#directory">← ${t('Find centres')}</a><div class="planrow"><h1>${t(title)}</h1><b>${progress} / ${b.rows.length} ${t('Finished')}</b></div>
 <progress value="${progress}" max="${b.rows.length}"></progress>
 <p>${t(b.sample?'Fictional centres. No phone calls are placed.':'Track calls only. This list never confirms blood availability.')}</p>
 <div class="board"><b>${t('Invite a helper')}</b><p>${t('Anyone with the link can update the list. Share privately.')}</p>
 <div class="flow">${ctl('copy','Copy link','','red')}<a target="_blank" rel="noreferrer" href="https://wa.me/?text=${encodeURIComponent((b.sample?'Practice only. ':'')+'Help me coordinate these calls on Drop of Home. No stock is confirmed. '+link)}">WhatsApp ↗</a>${ctl('qr','QR')}${ctl('read','Refresh')}</div><div id="joinQR"></div></div>
 <small id="fresh" role="status"></small>
 ${b.rows.map(r=>{
 const [,,name,num,kind]=b.sample?['','',sample[r.id-900],null,'Demo']:contacts[r.id];
 const mine=r.mine&&r.step==='claim';
 return `<article class="stack"><div class="planrow"><h3>${name}</h3><b class="cap">${t(mine?'Your call':labels[r.step])}</b></div><small>${t(kind)} · ${new Date(r.time).toLocaleTimeString()}</small>
 <div class="flow">${mine?`${num?`<a class="tel" href="tel:+91${num.slice(1)}">${t('Call')} ${num}</a>`:''}${ctl('done','Finished',r.id,'red')}${ctl('retry','Call back',r.id)}${ctl('missed','No answer',r.id)}${ctl('ready','Release',r.id)}`:r.step==='claim'?t('A helper is handling this call.'):r.step==='done'?ctl('ready','Reopen',r.id):ctl('claim','Take this call',r.id,'red')}</div></article>`
 }).join('')}
 <p>${t('Call assignments last 5 minutes. The list expires at')} ${new Date(b.expires).toLocaleTimeString()}.</p>
 ${b.owner?ctl('end','End list for everyone'):''}</section>`
}
async function sync(op,id,quiet=false){
 if(quiet&&(pending||document.hidden))return;
 const before=location.hash,rev=room?.revision;
 while(pending)await pending;
 if(before!==location.hash)return;
 if(!['sample','start','read','end'].includes(op)&&rev!==room?.revision){toast(t('List changed. Review the latest update.'));return}
 pending=request(op,id,quiet);
 try{await pending}finally{pending=null}
}
async function request(op,id,quiet){
 const create=op==='sample'||op==='start',k=create?secret():route();
 if(!valid(k))return;

 try{
  const participant=sessionStorage.dohActor ||=secret();
  const body={op:create?'start':op,key:k,participant,revision:room?.revision,centre:id,ids:create?(op==='sample'?[900,901,902]:selected()):undefined,sample:op==='sample'};
  const res=await fetch(url+'/rest/v1/rpc/doh_relay',{method:'POST',headers:{apikey:key,'Content-Type':'application/json'},body:JSON.stringify({b:body}),signal:AbortSignal.timeout(35000)});
  const data=await res.json();
  if(!res.ok)throw Error(data.code==='P0001'?data.message:'Connection unavailable');
  if(create){
   first={k,data};
   sessionStorage.lastBoard=k;
   if(op==='start')delete sessionStorage.dohPicks;
   location.hash='list-'+k;return;
  }
  if(k!==route())return;
  if(data.ended){delete sessionStorage.lastBoard;location.hash='directory';return}
  if(JSON.stringify(data)!==JSON.stringify(room)){
    const qr=$('#joinQR')?.innerHTML;
    paint(data);
    if(qr)$('#joinQR').innerHTML=qr;
  }
  room=data;
  if($('#fresh'))$('#fresh').textContent=t('Updated')+' '+new Date().toLocaleTimeString()
 }catch(e){
  if(!create&&k!==route())return;
  if(e.message==='List expired or closed'){
   clearInterval(timer);if(sessionStorage.lastBoard===k)delete sessionStorage.lastBoard;
   $('#main').innerHTML='<section class="work"><h2>List expired or closed</h2><a class="go" href="#directory">Find centres →</a></section>';return
  }
  if($('#fresh'))$('#fresh').textContent=t('Offline or changed. Refresh before calling.');
  if(!quiet)toast(e.message);
  if(!quiet&&!create&&op!=='read')setTimeout(()=>{if(route()===k)sync('read',undefined,true)},400);
 }
}
export function openList(){
 clearInterval(timer);room=null;
 $('#main').innerHTML=`<div class="work"><p id="fresh">Opening list…</p>${ctl('read','Refresh')} <a href="#directory">← Find centres</a></div>`;
 if(first?.k===route()){
   room=first.data;first=null;paint(room);
   $('#fresh').textContent=t('Updated')+' '+new Date().toLocaleTimeString();
 }else sync('read');
 timer=setInterval(()=>sync('read',undefined,true),18000);
}
export function initList(data,notify){
 contacts=data;toast=notify;
 window.addEventListener('hashchange',()=>{if(!isList())clearInterval(timer)});
 document.addEventListener('visibilitychange',()=>{if(isList()&&!document.hidden)sync('read',undefined,true)});
 document.addEventListener('click',async e=>{
  const btn=e.target.closest('[data-flow]');if(!btn)return;
  const op=btn.dataset.flow,id=Number(btn.dataset.id);
  if(op==='pick'){
   const ids=new Set(selected());
   if(ids.has(id))ids.delete(id);else if(ids.size<8)ids.add(id);else return toast('Choose up to eight centres.');
   sessionStorage.dohPicks=[...ids].join(',');plan();
   if(ids.has(id))toast(t('Added to call list'));return;
  }
  if(op==='start'&&!confirm(t('Create a 2-hour shared list? Only centre IDs and call progress are shared.')))return;
  if(op==='end' && !btn.hasAttribute('data-confirm')){
   btn.dataset.confirm='yes';btn.textContent=t('Confirm closing for everyone');
   const cancel=document.createElement('button');cancel.textContent=t('Cancel');btn.after(cancel);
   cancel.onclick=()=>{delete btn.dataset.confirm;btn.textContent=t('End list for everyone');cancel.remove()};return;
  }
  if(op==='copy'){
   try{await navigator.clipboard.writeText(location.origin+'/#list-'+route());toast(t('Copied'))}catch{prompt('Copy link',location.origin+'/#list-'+route())}return;
  }
  if(op==='qr'){
   const q=$('#joinQR');if(q.innerHTML){q.innerHTML='';return}
   const qr=(await import('./qr.js')).default(0,'M');qr.addData(location.origin+'/#list-'+route());qr.make();q.innerHTML=qr.createSvgTag(4,4);return;
  }
  const initial=btn.textContent;
  btn.disabled=true;btn.textContent='…';
  try{await sync(op,id)}finally{btn.disabled=false;btn.textContent=initial}
 })
}
