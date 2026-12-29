// Dedicated demo signup. Only the server maps aliases to internal Auth identifiers.
const base=Deno.env.get('SUPABASE_URL')!;
const service=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const admin={apikey:service, Authorization:'Bearer '+service,'Content-Type':'application/json'};
Deno.serve(async req=>{
 const headers={'Vary':'Origin','Access-Control-Allow-Origin':req.headers.get('origin')==='https://drop-of-home.netlify.app'?'https://drop-of-home.netlify.app':'https://drop-of-hope-india.netlify.app','Access-Control-Allow-Headers':'authorization, apikey, content-type, x-client-info','Access-Control-Allow-Methods':'POST, OPTIONS','Content-Type':'application/json','Cache-Control':'no-store'};
 const send=(status:number,message:string)=>new Response(JSON.stringify({message}),{status,headers});
 if(req.method==='OPTIONS')return new Response('ok',{headers});
 if(req.method!=='POST')return send(405,'POST only');
 try{
 const raw=await req.text();
 if(raw.length>900)return send(400,'Form too long.');
 const {username,password,role}=JSON.parse(raw);
 if(typeof username!=='string'||!/^[a-z0-9_]{3,32}$/.test(username)||typeof password!=='string'||password.length<10||new TextEncoder().encode(password).length>72||!['donor','patient'].includes(role))return send(400,'Check username, role and password (10–72 bytes).');
 const budget=await fetch(base+'/rest/v1/rpc/doh_budget',{method:'POST',headers:admin,body:'{}'});
 if(!budget.ok)return send(503,'Registration temporarily unavailable.');
 if(await budget.json()!==true)return send(429,'Demo signup limit reached. Try again next hour.');
 const created=await fetch(base+'/auth/v1/admin/users',{method:'POST',headers:admin,body:JSON.stringify({email:username+'@example.com',password,email_confirm:true,app_metadata:{drop_role:role}})});
 if(!created.ok)return send(409,'Try a different username and a strong demo password.');
 return send(201,'Created');
 }catch{return send(400,'Unable to create this demo account.')}
});
