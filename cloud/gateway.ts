// Browser-facing same-origin route. Never use a service key for these requests.
const origin="https://drop-of-hope-india.netlify.app";
const api=Deno.env.get("SUPABASE_URL")!;
const anon=Deno.env.get("SUPABASE_ANON_KEY")!;
const cookie="__Host-doh";
const valid=(v:unknown)=>typeof v==="string"&&/^[0-9a-f]{64}$/.test(v);
Deno.serve(async req=>{
 const headers=new Headers({"Cache-Control":"private, no-store","Content-Type":"application/json","Vary":"Cookie, Origin"});
 const reply=(obj:unknown,status=200)=>new Response(JSON.stringify(obj),{headers,status});
 if(req.method!=="POST"||![origin,"https://drop-of-home.netlify.app"].includes(req.headers.get("origin")||"")||req.headers.get("x-doh")!=="1")return reply({},403);
 try{
 const text=await req.text();
 if(text.length>3500)return reply({},413);
 const {route,data,prior}=JSON.parse(text);
 const existing=req.headers.get("cookie")?.split(/; */).find(x=>x.startsWith(cookie+"="))?.slice(cookie.length+1);
 if(route==="clear"){
 headers.set("Set-Cookie",cookie+"=; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=0");
 return reply({ok:true});
 }
 if(route==="init"){
 const actor=valid(existing)?existing:valid(prior)?prior:Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>x.toString(16).padStart(2,"0")).join("");
 headers.set("Set-Cookie",cookie+"="+actor+"; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=7776000");
 return reply({ok:true});
 }
 if(!valid(existing))return reply({},401);
 if(route==="check")return reply({ok:true});
 if(!["enrol","urgent","notify"].includes(route))return reply({},400);
 const b={...data,actor:existing};
 const push=route==="notify";
 const target=push?"/functions/v1/donor-notify":"/rest/v1/rpc/doh_"+route;
 const response=await fetch(api+target,{method:"POST",headers:{apikey:anon,"Content-Type":"application/json",Authorization:"Bearer "+anon},body:JSON.stringify(push?b:{b}),signal:AbortSignal.timeout(13000)});
 if(!response.ok){
 const error=await response.json().catch(()=>({}));
 return reply({message:["Duplicate active request","Please wait a minute","Session ended"].includes(error.message)?error.message:"Unavailable"},response.status);
 }
 return reply(await response.json());
 }catch{return reply({},503)}
});
