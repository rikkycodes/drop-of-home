begin;
do $$
declare k text:=encode(sha256(convert_to(gen_random_uuid()::text,'UTF8')),'hex');a jsonb;b jsonb; r jsonb; denied boolean:=false;
begin
 a=jsonb_build_object('key',k,'participant',repeat('a',64));b=jsonb_build_object('key',k,'participant',repeat('b',64));
 perform public.doh_relay(a||'{"op":"start","ids":[900,901],"sample":true}');
 perform public.doh_relay(a||'{"op":"claim","centre":900,"revision":0}');
 begin perform public.doh_relay(b||'{"op":"claim","centre":900,"revision":1}'); exception when raise_exception then denied:=true;end;
 if not denied then raise exception 'concurrent claim';end if;
 r=public.doh_relay(b||'{"op":"claim","centre":901,"revision":1}');
 if r#>>'{rows,0,mine}'<>'false' or r#>>'{rows,1,mine}'<>'true' then raise exception 'owner mismatch';end if;
 perform public.doh_relay(a||'{"op":"done","centre":900,"revision":2}');
 denied:=false;
 begin perform public.doh_relay(b||'{"op":"end"}');exception when raise_exception then denied:=true;end;
 if not denied then raise exception 'end access';end if;
 perform public.doh_relay(a||'{"op":"end"}');
 if exists(select from doh.calls where board=sha256(convert_to(k,'UTF8'))) then raise exception 'cleanup';end if;
end $$;
rollback;
