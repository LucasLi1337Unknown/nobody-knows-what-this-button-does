-- A guest carries a random 256-bit capability. Store only its digest.
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
alter table station.operators drop constraint operators_uid_fkey;
create table station.guests (token bytea primary key, subject uuid unique default gen_random_uuid(), created_at timestamptz default now());
alter table station.guests enable row level security;
alter function public.operate(text,int,int) set schema station;
revoke all on function station.operate(text,int,int) from public,anon,authenticated;
create or replace function station.operate(op text default 'read', n int default 0, v int default 0)
returns jsonb language plpgsql security definer set search_path='' as $$
#variable_conflict use_column
declare
 u uuid:=coalesce(auth.uid(),nullif(current_setting('station.guest',true),'')::uuid); p station.operators; w station.world; other int; b int; k int;
 msg text:=''; kind text:=op; signal boolean:=false; moment timestamptz:=clock_timestamp();
 tick bigint:=floor(extract(epoch from moment)*1000);
begin
 if u is null or op is null or n is null or v is null then raise exception 'Invalid session'; end if;
 if op not in ('read','beat','press','say','file','solve','cancel') then raise exception 'Bad operation'; end if;
 if not exists(select from station.operators where uid=u) then
  if op<>'beat' then raise exception 'Join the station first';end if;
  insert into station.operators(uid) values(u) on conflict do nothing;
 end if;
 -- Lock the shared switchboard before any operator rows for paired actions.
 if op in ('press','say','file','solve') then
  select * into w from station.world where id=1 for update;
 else select * into w from station.world where id=1; end if;
 select * into p from station.operators where uid=u for update;
 if op='beat' and (p.seen is null or moment-p.seen>interval '8 seconds') then
  update station.operators set seen=moment where uid=u;
 elsif op not in ('beat','read') then
  if moment-p.acted<interval '350 milliseconds' then raise exception 'Let the switch spring back'; end if;
  update station.operators set acted=moment,seen=moment where uid=u;
  if op='say' then
   if n not between 1 and 6 or moment-p.pinged<interval '4 seconds' then raise exception 'Radio cooling down'; end if;
   update station.operators set pinged=moment where uid=u;signal:=true;
  elsif op='file' then
   if not(n=any(p.found)) or v not between 1 and 5 then raise exception 'Test it first'; end if;
   update station.log set author=p.callno,tag=v where btn=n and author is null;
   if not found then raise exception 'Already documented'; end if;
   update station.operators set reports=reports+1 where uid=u;signal:=true;
  elsif op='cancel' then
   update station.operators set challenge='{}',game=0 where uid=u;
  else
   if op='solve' then
    if p.game=0 then raise exception 'No puzzle running'; end if;
    if n<>p.challenge[1] then
     msg:='Signal lost. Try again.';
     update station.operators set game=0,challenge='{}' where uid=u;
    elsif cardinality(p.challenge)>1 then
     update station.operators set challenge=challenge[2:] where uid=u;
    else
     n:=p.game;kind:='press';signal:=true;
     update station.operators set challenge='{}',game=0,wins=wins+1 where uid=u;
    end if;
   else
    if n not between 1 and 200 or p.game<>0 then raise exception 'Invalid switch'; end if;
    b:=(n-1)/10+1;
    if b>10 and not (b=any(p.rooms)) then raise exception 'Station sealed'; end if;
    if n in (8,28,48,68,88,108,128,148,168,188) and w.slots[1]<>3 then
      msg:='Needs rain. Try 003 first.';
    elsif n in (19,39,59,79,99,119,139,159,179,199) and w.slots[1]<>2 then
      msg:='Night circuit. Try 002 first.';
    elsif n in (6,16,46,76,106,136,166,196) then
      update station.operators set game=n,challenge=array(select 1+floor(random()*4)::int from generate_series(1,4+(n/30)%4)) where uid=u;
    elsif n in (10,40,70,100,130,160,190) then
      other:=(w.waiting->>0)::int;
      if (w.waiting->>1)::int=n and other<>p.callno and (w.waiting->>2)::bigint>tick then
       update station.operators set pairs=pairs+1,found=case when n=any(found) then found else array_append(found,n) end where callno in (other,p.callno);
       w.waiting:='{}';signal:=true;kind:='pair';
      else
       w.waiting:=jsonb_build_array(p.callno,n,tick+8000);signal:=true;kind:='wait';msg:='Another operator must press this within 8 seconds.';
      end if;
    else signal:=true;
    end if;
   end if;
   if signal and kind in ('press','pair') then
    b:=(n-1)/10+1;
    w.slots[b]:=case when w.slots[b]=n then 0 else n end;
    insert into station.log(btn,pioneer) values(n,p.callno) on conflict do nothing;
    if not n=any(p.found) then p.found:=array_append(p.found,n);end if;
    p.chain:=array_append(p.chain,n);
    if cardinality(p.chain)>3 then p.chain:=p.chain[2:];end if;
    for k in 11..18 loop
     if cardinality(p.found)>=(k-10)*10 and not k=any(p.rooms) then p.rooms:=array_append(p.rooms,k);msg:='New station unlocked';end if;
    end loop;
    if p.chain=array[3,1,4] and not 19=any(p.rooms) then p.rooms:=array_append(p.rooms,19);msg:='Secret station • The Roundhouse'; end if;
    if p.chain=array[1,1,2] and not 20=any(p.rooms) then p.rooms:=array_append(p.rooms,20);msg:='Secret station • Rabbit Hole'; end if;
    update station.operators set found=p.found,chain=p.chain,rooms=p.rooms where uid=u;
   end if;
  end if;
 end if;
 if signal then
   w.rev:=w.rev+1;
   w.feed:=jsonb_build_array(jsonb_build_array(w.rev,p.callno,kind,n,tick))||w.feed;
   if jsonb_array_length(w.feed)>16 then w.feed:=w.feed-16;end if;
   update station.world set rev=w.rev,feed=w.feed,slots=w.slots,waiting=w.waiting where id=1;
   update public.station_pulse set rev=w.rev where id=1;
 end if;
 select * into p from station.operators where uid=u;
 return jsonb_build_object('now',tick,'msg',msg,'rev',w.rev,'slots',w.slots,'feed',w.feed,'wait',w.waiting,
 'me',to_jsonb(p)-'uid'-'seen'-'acted'-'pinged',
 'online',(select count(*) from station.operators where seen>moment-interval '35 seconds'),
 'log',coalesce((select jsonb_agg(jsonb_build_array(btn,pioneer,stamp,author,tag) order by stamp desc) from station.log),'[]'),
 'top',coalesce((select jsonb_agg(jsonb_build_array(callno,score)) from (select callno,cardinality(found) score from station.operators where cardinality(found)>0 order by score desc,callno limit 15) t),'[]'));
end $$;

create function public.operate(op text default 'read',n int default 0,v int default 0, ticket text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare guest uuid; h bytea;
begin
 if auth.uid() is null or op='claim' then
  if ticket is null or ticket !~ '^[0-9a-f]{64}$' then raise exception 'Missing guest pass';end if;
  h:=extensions.digest(ticket,'sha256');
  select subject into guest from station.guests where token=h for update;
  if guest is null and op='beat' and auth.uid() is null then
   perform pg_advisory_xact_lock(90218);
   if (select count(*) from station.guests where created_at>now()-interval '1 minute')>=120 then raise exception 'Busy. Retry in a minute.';end if;
   insert into station.guests(token) values(h) returning subject into guest;
  end if;
  if guest is null then raise exception 'Unknown guest pass';end if;
  if op='claim' then
   if auth.uid() is null or exists(select from station.operators where uid=auth.uid()) then raise exception 'Account already has a save';end if;
   update station.operators set uid=auth.uid() where uid=guest;
   delete from station.guests where token=h;
   op:='beat';
  else perform set_config('station.guest',guest::text,true);end if;
 end if;
 return station.operate(op,n,v);
end $$;
create index creation_limit on station.guests(created_at);
revoke all on function public.operate(text,int,int,text) from public;
grant execute on function public.operate(text,int,int,text) to anon,authenticated;
grant select on public.station_pulse to anon;
create policy guest_revisions on public.station_pulse for select to anon using(true);
