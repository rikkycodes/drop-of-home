import {device} from "./device.js";
export const dispatch=(op,data={})=>device("notify",{...data,op});
export async function disable(){
 localStorage.donorAlerts="off";
 localStorage.removeItem("backgroundAlerts");
 const sub=await (await navigator.serviceWorker?.getRegistration())?.pushManager?.getSubscription();
 if(!sub)return;
 const endpoint=sub.endpoint;
 const removed=await sub.unsubscribe().catch(()=>false);
 try{await dispatch("unsubscribe",{endpoint})}catch{if(!removed)throw Error()}
}
export function bindAlerts(button,note){
 const enabled=()=>localStorage.donorAlerts==="on"&&window.Notification?.permission==="granted";
 function update(){
 button.textContent=enabled()?"Turn off alerts":"Enable browser alerts";
 note.textContent=enabled()?(localStorage.backgroundAlerts?"Background alerts enabled on this device. Delivery depends on your browser.":"Checking while this site is open. Background alerts unavailable."):"Optional alerts can appear on your lock screen. No request details are shown.";
 }
 update();
 button.onclick=async()=>{
 button.disabled=true;
 try{
 if(enabled()){await disable();update();return}
 if(!window.Notification||!navigator.serviceWorker){note.textContent="Notifications unavailable. Check the inbox here.";return}
 if(await Notification.requestPermission()!=="granted"){note.textContent="Allow notifications in browser settings.";return}
 localStorage.donorAlerts="on";localStorage.removeItem("backgroundAlerts");
 update();
 const {key}=await dispatch("key");
 const reg=await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(reject,6500))]);
 const sub=await reg.pushManager.getSubscription()||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
 await dispatch("subscribe",{endpoint:sub.endpoint});
 localStorage.backgroundAlerts="yes";update();
 }catch{if(!enabled())note.textContent="Check notification permissions in browser settings.";else update()}
 finally{button.disabled=false}
 };
}
