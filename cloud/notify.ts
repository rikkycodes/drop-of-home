import webpush from "npm:web-push@3.6.7";
const site="https://drop-of-hope-india.netlify.app";

const key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
async function db(b:object){
 const r=await fetch(Deno.env.get("SUPABASE_URL")+"/rest/v1/rpc/doh_dispatch",{method:"POST",headers:{apikey:key,Authorization:"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify({b})});
 if(!r.ok)throw Error();
 return r.json();
}
const valid=(s:string)=>typeof s==="string"&&/^https:\/\/(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)\/[A-Za-z0-9_~:%./?=&+-]{20,1800}$/.test(s);
let pair:{publicKey:string,privateKey:string};
Deno.serve(async req=>{
 const headers={"Access-Control-Allow-Origin":req.headers.get("origin")==="https://drop-of-home.netlify.app"?"https://drop-of-home.netlify.app":site,"Vary":"Origin","Access-Control-Allow-Headers":"apikey,content-type","Cache-Control":"no-store"};
 if(req.method==="OPTIONS")return new Response(null,{headers});
 try{
 if(req.method!=="POST"||Number(req.headers.get("content-length"))>3000)throw Error();
 const {op,endpoint,actor,code}=await req.json();
 if(op==="subscribe"||op==="unsubscribe"){
 if(!valid(endpoint)||!await db({op,endpoint,actor}))throw Error();
 }else{
 if(op!=="key"&&op!=="send")throw Error();
 pair??=await db({op:"config",pair:webpush.generateVAPIDKeys()});
 if(op==="key")return Response.json({key:pair.publicKey},{headers});
 const list:string[]=await db({op,actor,code});
 await Promise.all(list.filter(valid).map(async endpoint=>{
 try{
 const request=webpush.generateRequestDetails({endpoint},null,{TTL:300,vapidDetails:{subject:site, ...pair}});
 const res=await fetch(endpoint,{method:"POST",headers:request.headers,redirect:"error",signal:AbortSignal.timeout(5500)});
 await res.body?.cancel();
 if([404,410].includes(res.status))await db({op:"remove",endpoint});
 else if(!res.ok)console.warn("Push service status",res.status);
 }catch{console.warn("Push delivery unavailable")}
 }));
 }
 return Response.json({ok:true},{headers});
 }catch{return Response.json({ok:false},{headers,status:400})}
});
