do $$
declare a jsonb:=jsonb_build_object('actor',repeat('b',64),'op','save','bg',2,'area',1,'channel','chat','active',true,'consent',true,'radius',25,'components','[0]'::jsonb);
b jsonb:=jsonb_build_object('actor',repeat('a',64),'key',repeat('f',64),'op','create','group',2,'area',0,'discover',true,'units',2,'city',0,'hours',2,'component',0);
d jsonb;res jsonb;k text;refid uuid;
begin
 perform public.doh_urgent(b);
 res:=public.doh_enrol(a);assert jsonb_array_length(res->'matches')=1;
 assert public.doh_dispatch(a||'{"op":"subscribe","endpoint":"test"}')='true'::jsonb;
 assert public.doh_dispatch(jsonb_build_object('op','send','actor',b->>'actor','code',b->>'key')) @> '["test"]'::jsonb;
 assert public.doh_dispatch(jsonb_build_object('op','send','actor',b->>'actor','code',b->>'key'))='[]'::jsonb;
 assert public.doh_enrol(a||'{"components":[1]}')->'matches'='[]'::jsonb;
 assert public.doh_enrol(a||'{"area":13}')->'matches'='[]'::jsonb;
 assert public.doh_enrol(a||'{"bg":1}')->'matches'='[]'::jsonb;
 assert public.doh_enrol(a||'{"active":false}')->'matches'='[]'::jsonb;
 assert public.doh_enrol(a||'{"after":"2099-01-01"}')->'matches'='[]'::jsonb;
 perform public.doh_enrol(a);
 k:=public.doh_enrol(a||'{"op":"backup"}')->>'secret';
 d:=jsonb_build_object('actor',repeat('d',64),'op','restore','secret',k);
 assert public.doh_enrol(d)->>'registered'='true';
 assert public.doh_enrol(d||b||jsonb_build_object('op','skip','actor',repeat('d',64)))->'matches'='[]'::jsonb;
 refid:=(public.doh_urgent(b||jsonb_build_object('op','offer','actor',repeat('d',64),'screen','confirmed'))->>'ref')::uuid;
 perform doh.record_visit(refid,'reviewed');perform doh.record_visit(refid,'donated',current_date+120);
 assert jsonb_array_length(public.doh_enrol(a||'{"op":"read"}')->'history')=1;
 perform doh.confirm_supply(refid,2);
 assert public.doh_urgent(b||'{"op":"read"}')->>'ended'='true';
 assert not has_function_privilege('anon','doh.confirm_supply(uuid,int)','execute');
end$$;
