create schema party;
revoke all on schema party from public, anon, authenticated;
grant usage on schema party to service_role;

create table party.people (
  id uuid primary key default gen_random_uuid(),
  google_sub text unique not null,
  name text not null check (length(name) between 1 and 36),
  joined_at timestamptz not null default now()
);
create table party.sessions (
  digest text primary key check (length(digest) = 64),
  person uuid references party.people on delete cascade not null,
  expires timestamptz not null default now() + interval '7 days'
);
create index on party.sessions(person);
create table party.items (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 70),
  category text not null check (length(category) between 1 and 28),
  quantity text not null default '' check (length(quantity) <= 40),
  creator uuid references party.people on delete set null,
  buyer uuid references party.people on delete set null,
  added timestamptz not null default now()
);
create unique index on party.items (lower(name));
create index on party.items(creator);
create index on party.items(buyer);
create table party.choices (
  item uuid references party.items on delete cascade,
  person uuid references party.people on delete cascade,
  wants boolean not null default false,
  brings boolean not null default false,
  packed boolean not null default false check (not packed or brings),
  primary key (item,person)
);
create index on party.choices(person);
alter table party.people enable row level security;
alter table party.sessions enable row level security;
alter table party.items enable row level security;
alter table party.choices enable row level security;
revoke all on all tables in schema party from public, anon, authenticated;
grant select,insert,update,delete on all tables in schema party to service_role;

-- Only the edge function can issue sessions, after verifying the Google ID token.
create function public.party_login(subject text, display_name text, token_hash text)
returns void language plpgsql security invoker set search_path = '' as $$
declare uid uuid;
begin
  delete from party.sessions where expires <= now();
  insert into party.people (google_sub,name) values (subject,display_name)
    on conflict (google_sub) do update set google_sub=excluded.google_sub returning id into uid;
  insert into party.sessions (digest,person) values (token_hash,uid);
end;
$$;
revoke all on function public.party_login from public,anon,authenticated;
grant execute on function public.party_login to service_role;

create function public.party_board(token_hash text, cmd jsonb)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  uid uuid;
  op text := cmd->>'op';
  target uuid;
  owner_id uuid;
  label text := btrim(regexp_replace(cmd->>'name','[[:space:]]+',' ','g'));
  cat text := btrim(regexp_replace(cmd->>'category','[[:space:]]+',' ','g'));
  qty text := btrim(regexp_replace(coalesce(cmd->>'quantity',''),'[[:space:]]+',' ','g'));
  flag boolean := cmd->'value' = 'true'::jsonb;
begin
  select person into uid from party.sessions where digest=token_hash and expires > now();
  if uid is null then return '{"error":"expired"}'; end if;

  if op = 'logout' then
    delete from party.sessions where digest=token_hash;
    return '{}';
  elsif op = 'profile' then
    update party.people set name=label where id=uid;
  elsif op = 'add' then
    if (select count(*) from party.items where creator=uid) >= 150 then return '{"error":"limit"}'; end if;
    insert into party.items (name,category,quantity,creator) values(label,cat,qty,uid) returning id into target;
    insert into party.choices (item,person,wants,brings) values(target,uid,
      coalesce(cmd->'wants'='true'::jsonb,false),coalesce(cmd->'brings'='true'::jsonb,false));
  elsif op in ('edit','delete','wants','brings','packed','buy') then
    target := (cmd->>'id')::uuid;
    select creator into owner_id from party.items where id=target for update;
    if not found then return '{"error":"missing"}'; end if;
    if op in ('edit','delete') and owner_id is distinct from uid then return '{"error":"owner"}'; end if;
    if op='edit' then
      update party.items set name=label,category=cat,quantity=qty where id=target;
    elsif op='delete' then
      delete from party.items where id=target;
    elsif op='buy' then
      if flag and (not exists (select from party.choices where item=target and wants)
        or exists (select from party.choices where item=target and brings)) then
          return '{"error":"changed"}';
      end if;
      update party.items set buyer=case when flag then coalesce(buyer,uid) end where id=target;
    elsif op='packed' then
      update party.choices set packed=flag where item=target and person=uid and brings;
      if not found then return '{"error":"changed"}'; end if;
    else
      insert into party.choices (item,person,wants,brings)
        values(target,uid,op='wants' and flag,op='brings' and flag)
        on conflict (item,person) do update set
          wants = case when op='wants' then flag else party.choices.wants end,
          brings = case when op='brings' then flag else party.choices.brings end,
          packed = party.choices.packed and not (op='brings' and not flag);
      delete from party.choices where item=target and person=uid and not wants and not brings;
    end if;
  elsif op is distinct from 'read' then return '{"error":"invalid"}';
  end if;

  return jsonb_build_object('me', uid,
    'people', (select jsonb_agg(jsonb_build_object('id',id,'name',name) order by joined_at,id) from party.people),
    'items', coalesce((select jsonb_agg(jsonb_build_object(
      'id',i.id,'name',i.name,'category',i.category,'quantity',i.quantity,'creator',i.creator,'buyer',i.buyer,
      'wants', (select array(select person from party.choices where item=i.id and wants order by person)),
      'brings', (select array(select person from party.choices where item=i.id and brings order by person)),
      'packed', exists(select from party.choices where item=i.id and person=uid and packed)
    ) order by i.added desc, i.id) from party.items i),'[]'::jsonb));
exception
  when unique_violation then return '{"error":"duplicate"}';
  when check_violation or invalid_text_representation or not_null_violation then return '{"error":"invalid"}';
end;
$$;
revoke all on function public.party_board from public,anon,authenticated;
grant execute on function public.party_board to service_role;

-- Unclaimed ideas. They enter the shopping list only when someone wants them.
insert into party.items(name,category,added)
select name,category,now()-pos*interval '1 second' from (values
 (1,'Pizzas','Jantar'),(2,'Tábua de queijos','Petiscos'),(3,'Espumante','Bebidas'),
 (4,'Jogos de tabuleiro','Diversão'),(5,'Colunas de som','Material'),
 (6,'Bolo de chocolate','Sobremesas'),(7,'Gelo','Bebidas'),(8,'Batatas fritas','Petiscos'),
 (9,'Água','Bebidas'),(10,'Passas','Petiscos'),(11,'Copos','Material'),(12,'Cartas','Diversão')
) as suggestions(pos,name,category);
