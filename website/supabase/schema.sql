-- Plainlot database. Apply this schema once to a fresh project.

begin;

create extension if not exists pgcrypto;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to anon, authenticated;

-- ---------- Tables ----------

create table public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create table public.dealers (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null unique references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 80),
  omvic text not null check (char_length(omvic) between 4 and 20),
  city text not null check (char_length(city) between 2 and 60),
  status text not null default 'pending' check (status in ('pending','approved','suspended')),
  created_at timestamptz not null default now()
);

-- Kept apart from dealers so the public can never read it.
create table public.dealer_private (
  dealer_id uuid primary key references public.dealers(id) on delete cascade,
  phone text not null check (char_length(phone) between 7 and 30),
  email text not null check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 200),
  postal_code text check (postal_code is null or postal_code ~ '^[ABCEGHJ-NPRSTVXY][0-9][ABCEGHJ-NPRSTVXY] [0-9][ABCEGHJ-NPRSTVXY][0-9]$'),
  latitude double precision,
  longitude double precision,
  check (
    (postal_code is null and latitude is null and longitude is null)
    or (postal_code is not null and latitude is not null and longitude is not null and latitude between -90 and 90 and longitude between -180 and 180)
  )
);

create table public.cars (
  id uuid primary key default gen_random_uuid(),
  dealer_id uuid not null references public.dealers(id) on delete cascade,
  status text not null default 'draft' check (status in ('draft','live','sold','hidden')),
  vin text check (vin is null or vin ~ '^[A-HJ-NPR-Z0-9]{17}$'),
  year int check (year between 1950 and 2100),
  make text check (char_length(make) <= 40),
  model text check (char_length(model) <= 60),
  trim text check (char_length(trim) <= 60),
  km int check (km between 0 and 2000000),
  body text check (body in ('SUV','Sedan','Hatchback','Truck','Van','Wagon','Coupe','Convertible')),
  drivetrain text check (drivetrain in ('AWD','FWD','RWD','4WD')),
  fuel text check (fuel in ('Gas','Diesel','Hybrid','Plug-in hybrid','Electric')),
  transmission text check (transmission in ('Automatic','Manual')),
  colour text check (char_length(colour) <= 30),
  seats int check (seats between 1 and 15),
  cash_price int check (cash_price between 1 and 5000000),
  finance_price int check (finance_price between 1 and 5000000),
  finance_apr numeric(5,2) check (finance_apr between 0 and 60),
  finance_term int check (finance_term between 6 and 120),
  description text not null default '' check (char_length(description) <= 4000),
  history_url text check (history_url is null or (history_url ~ '^https://' and char_length(history_url) <= 500)),
  tires text check (char_length(tires) <= 160),
  brakes text check (char_length(brakes) <= 160),
  battery text check (char_length(battery) <= 160),
  history text check (char_length(history) <= 300),
  safety_fee int check (safety_fee between 0 and 500000),
  safety_included boolean not null default false,
  tires_status text check (tires_status in ('red','yellow','green')),
  brakes_status text check (brakes_status in ('red','yellow','green')),
  battery_status text check (battery_status in ('red','yellow','green')),
  tires_cost int check (tires_cost between 0 and 500000),
  brakes_cost int check (brakes_cost between 0 and 500000),
  battery_cost int check (battery_cost between 0 and 500000),
  features jsonb not null default '[]' check (jsonb_typeof(features) = 'array' and jsonb_array_length(features) <= 30),
  photos jsonb not null default '[]' check (jsonb_typeof(photos) = 'array' and jsonb_array_length(photos) <= 40),
  published_at timestamptz,
  sold_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index cars_live on public.cars (published_at desc) where status = 'live';
create index cars_dealer_created on public.cars (dealer_id, created_at desc);

create table public.car_photo_gc (
  object_path text primary key check (object_path ~ '^[0-9a-fA-F-]{36}/[0-9a-fA-F-]{36}/[0-9a-fA-F-]{36}\.(webp|jpg)$'),
  dealer_id uuid not null,
  state text not null default 'queued' check (state in ('queued', 'deleting', 'deleted')),
  queued_at timestamptz not null default now(),
  claimed_at timestamptz
);
create index car_photo_gc_pending on public.car_photo_gc (dealer_id, queued_at, object_path)
where state <> 'deleted';
alter table public.car_photo_gc enable row level security;
revoke all on public.car_photo_gc from public, anon, authenticated;

create table public.car_views (
  car_id uuid primary key references public.cars(id) on delete cascade,
  n int not null default 0
);

create table public.price_history (
  id bigint generated always as identity primary key,
  car_id uuid not null references public.cars(id) on delete cascade,
  price int not null,
  at timestamptz not null default now()
);
create index price_history_car on public.price_history (car_id, at);

create table public.requests (
  id uuid primary key default gen_random_uuid(),
  car_id uuid not null references public.cars(id) on delete cascade,
  dealer_id uuid not null references public.dealers(id) on delete cascade,
  name text not null,
  contact text not null,
  day date not null,
  part text not null check (part in ('Morning','Afternoon','Evening')),
  message text not null default '',
  status text not null default 'new' check (status in ('new','confirmed','declined')),
  created_at timestamptz not null default now()
);
create index requests_dealer on public.requests (dealer_id, created_at desc);
create index requests_car_created on public.requests (car_id, created_at desc);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  car_id uuid not null references public.cars(id) on delete cascade,
  advertised int not null,
  quoted int not null,
  note text not null default '',
  contact text not null,
  status text not null default 'open' check (status in ('open','asked','closed')),
  dealer_reply text,
  created_at timestamptz not null default now()
);
create index reports_car_created on public.reports (car_id, created_at desc);
create index reports_status_created on public.reports (status, created_at desc);

-- ---------- Helpers ----------

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = auth.uid())
$$;

create function private.my_dealer() returns uuid
language sql stable security definer set search_path = '' as $$
  select id from public.dealers where owner = auth.uid()
$$;

create function private.dealer_approved(d uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.dealers where id = d and status = 'approved')
$$;

-- ---------- Rules that hold no matter what the website sends ----------

create function public.guard_dealer() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null or private.is_admin() then return new; end if;
  if tg_op = 'INSERT' then
    new.status := 'pending';
  else
    if new.owner is distinct from old.owner or new.id is distinct from old.id then raise exception 'That can''t be changed.'; end if;
    new.status := old.status;
    if old.status <> 'pending' and (new.name is distinct from old.name or new.omvic is distinct from old.omvic) then
      raise exception 'Your business name and registration number are locked after approval. Contact us to change them.';
    end if;
  end if;
  return new;
end $$;
create trigger guard_dealer before insert or update on public.dealers for each row execute function public.guard_dealer();

create function public.guard_car() returns trigger
language plpgsql security definer set search_path = '' as $$
declare person boolean := auth.uid() is not null and not private.is_admin();
begin
  new.updated_at := now();
  if tg_op = 'UPDATE' and person then
    if new.dealer_id is distinct from old.dealer_id then raise exception 'That can''t be changed.'; end if;
    if old.status = 'hidden' and new.status <> 'hidden' then raise exception 'This listing was hidden after a price report. Reply to the report first.'; end if;
    new.published_at := old.published_at;
    new.sold_at := old.sold_at;
  end if;
  if person and new.status = 'hidden' and (tg_op = 'INSERT' or old.status <> 'hidden') then raise exception 'That can''t be changed.'; end if;
  if tg_op = 'INSERT' and person then new.published_at := null; new.sold_at := null; end if;

  if new.finance_price is null then
    new.finance_apr := null; new.finance_term := null;
  end if;

  if new.status = 'live' then
    if not private.dealer_approved(new.dealer_id) then raise exception 'Your dealership has to be approved before a car can go live.'; end if;
    if new.cash_price is null then raise exception 'Add a cash price. A car can''t go live without one.'; end if;
    if new.year is null or coalesce(new.make,'') = '' or coalesce(new.model,'') = '' or new.km is null or new.body is null or new.drivetrain is null or new.fuel is null then
      raise exception 'Fill in the year, make, model, kilometres, body, drivetrain and fuel.';
    end if;
    if jsonb_array_length(new.photos) = 0 then raise exception 'Add at least one photo.'; end if;
    if new.finance_price is not null and new.finance_price >= new.cash_price then raise exception 'The finance price has to be lower than the cash price. Otherwise leave it empty.'; end if;
    if new.description ~* '(finance (customers|clients|buyers|price|only)|financing only|cash (price|buyers?|customers?)[^.]{0,20}(extra|more|higher)|cash extra|admin(istration)? fee|(plus|\+) *(all )?(dealer |other )?fees)' then
      raise exception 'Take price conditions out of the description. They belong in the price boxes.';
    end if;
    if new.published_at is null then new.published_at := now(); end if;
  end if;
  if new.status = 'sold' and new.sold_at is null then new.sold_at := now(); end if;
  if new.status in ('live','draft') then new.sold_at := null; end if;
  return new;
end $$;
create trigger guard_car before insert or update on public.cars for each row execute function public.guard_car();

create function public.track_car_photo_gc()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_old_photos jsonb := '[]'::jsonb;
  v_new_photos jsonb := '[]'::jsonb;
  v_dealer_id uuid;
  v_car_id uuid;
  v_state text;
  item record;
begin
  if tg_op = 'UPDATE' and old.photos is not distinct from new.photos then
    return new;
  end if;

  if tg_op <> 'INSERT' then
    v_old_photos := coalesce(old.photos, '[]'::jsonb);
    v_dealer_id := old.dealer_id;
    v_car_id := old.id;
  end if;
  if tg_op <> 'DELETE' then
    v_new_photos := coalesce(new.photos, '[]'::jsonb);
    v_dealer_id := new.dealer_id;
    v_car_id := new.id;
  end if;

  for item in
    select distinct photo_path
    from (
      select entry.value ->> 'path' as photo_path
      from pg_catalog.jsonb_array_elements(v_old_photos) as entry(value)
      union all
      select entry.value ->> 'path' as photo_path
      from pg_catalog.jsonb_array_elements(v_new_photos) as entry(value)
    ) paths
    where photo_path is not null
    order by photo_path
  loop
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(item.photo_path, 0));
  end loop;

  if tg_op <> 'DELETE' then
    for item in
      select distinct entry.value ->> 'path' as photo_path
      from pg_catalog.jsonb_array_elements(v_new_photos) as entry(value)
      where entry.value ->> 'path' is not null
    loop
      select q.state into v_state
      from public.car_photo_gc as q
      where q.object_path = item.photo_path;

      if v_state in ('deleting', 'deleted') then
        raise exception 'That photo has already been removed. Upload it again.';
      end if;

      delete from public.car_photo_gc as q
      where q.object_path = item.photo_path and q.state = 'queued';
    end loop;
  end if;

  if tg_op <> 'INSERT' then
    for item in
      select distinct entry.value ->> 'path' as photo_path
      from pg_catalog.jsonb_array_elements(v_old_photos) as entry(value)
      where entry.value ->> 'path' is not null
        and entry.value ->> 'path' ~ '^[0-9a-fA-F-]{36}/[0-9a-fA-F-]{36}/[0-9a-fA-F-]{36}\.(webp|jpg)$'
        and entry.value ->> 'path' like v_dealer_id::text || '/' || v_car_id::text || '/%'
        and not exists (
          select 1
          from pg_catalog.jsonb_array_elements(v_new_photos) as current_photo(value)
          where current_photo.value ->> 'path' = entry.value ->> 'path'
        )
    loop
      insert into public.car_photo_gc (object_path, dealer_id)
      values (item.photo_path, v_dealer_id)
      on conflict (object_path) do nothing;
    end loop;
  end if;

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$function$;

create trigger track_car_photo_gc
before insert or update or delete on public.cars
for each row execute function public.track_car_photo_gc();

create function public.claim_car_photo_gc()
returns table (object_path text)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_dealer_id uuid := private.my_dealer();
  v_state text;
  v_claimed_at timestamptz;
  item record;
begin
  if v_dealer_id is null then
    raise exception 'A dealership account is required.';
  end if;

  for item in
    select q.object_path
    from public.car_photo_gc as q
    where q.dealer_id = v_dealer_id
      and (q.state = 'queued' or (q.state = 'deleting' and q.claimed_at < now() - interval '5 minutes'))
    order by q.queued_at, q.object_path
    limit 40
  loop
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(item.object_path, 0));

    select q.state, q.claimed_at into v_state, v_claimed_at
    from public.car_photo_gc as q
    where q.object_path = item.object_path and q.dealer_id = v_dealer_id
    for update skip locked;
    if not found then
      continue;
    end if;
    if v_state = 'deleting' and v_claimed_at >= now() - interval '5 minutes' then
      continue;
    end if;

    if exists (
      select 1
      from public.cars as c
      cross join lateral pg_catalog.jsonb_array_elements(c.photos) as photo(value)
      where photo.value ->> 'path' = item.object_path
    ) then
      if v_state = 'queued' then
        delete from public.car_photo_gc as q where q.object_path = item.object_path and q.state = 'queued';
      end if;
      continue;
    end if;

    update public.car_photo_gc as q
    set state = 'deleting', claimed_at = now()
    where q.object_path = item.object_path and q.dealer_id = v_dealer_id;
    return query select item.object_path;
  end loop;
end;
$function$;

create function public.finish_car_photo_gc(p_paths text[], p_deleted boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_dealer_id uuid := private.my_dealer();
begin
  if v_dealer_id is null then
    raise exception 'A dealership account is required.';
  end if;
  if coalesce(array_length(p_paths, 1), 0) > 40 then
    raise exception 'Too many photo paths.';
  end if;

  update public.car_photo_gc as q
  set state = case when p_deleted then 'deleted' else 'queued' end,
      claimed_at = null,
      queued_at = case when p_deleted then q.queued_at else now() end
  where q.dealer_id = v_dealer_id
    and q.object_path = any(coalesce(p_paths, array[]::text[]))
    and q.state = 'deleting';
end;
$function$;

create function public.log_price() returns trigger
language plpgsql security definer set search_path = '' as $$
declare last int;
begin
  if new.status = 'live' and new.cash_price is not null then
    select price into last from public.price_history where car_id = new.id order by at desc, id desc limit 1;
    if last is distinct from new.cash_price then
      insert into public.price_history (car_id, price) values (new.id, new.cash_price);
    end if;
  end if;
  return null;
end $$;
create trigger log_price after insert or update on public.cars for each row execute function public.log_price();

-- ---------- What the public website may do ----------

create function public.add_view(car uuid) returns void
language sql security definer set search_path = '' as $$
  insert into public.car_views (car_id, n)
  select id, 1 from public.cars where id = car and status = 'live'
  on conflict (car_id) do update set n = public.car_views.n + 1
$$;

create function public.request_visit(car uuid, name text, contact text, day date, part text, message text default '') returns uuid
language plpgsql security definer set search_path = '' as $$
declare c public.cars; rid uuid; today date := (now() at time zone 'America/Toronto')::date;
begin
  select * into c from public.cars where id = car and status = 'live';
  if c.id is null or not private.dealer_approved(c.dealer_id) then raise exception 'This car is no longer listed.'; end if;
  name := btrim(coalesce(name,'')); contact := btrim(coalesce(contact,'')); message := btrim(coalesce(message,''));
  if char_length(name) not between 1 and 80 then raise exception 'Add your name.'; end if;
  if char_length(contact) > 120 or not (contact ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(regexp_replace(contact,'\D','','g')) between 10 and 15) then
    raise exception 'Add a phone number or an email so the dealer can confirm.'; end if;
  if day is null or day < today or day > today + 30 then raise exception 'Pick a day in the next 30 days.'; end if;
  if part is null or part not in ('Morning','Afternoon','Evening') then raise exception 'Pick a time of day.'; end if;
  if char_length(message) > 500 then raise exception 'Keep the message under 500 characters.'; end if;
  perform pg_catalog.pg_advisory_xact_lock(1307745598, pg_catalog.hashtext(pg_catalog.lower(contact)));
  perform pg_catalog.pg_advisory_xact_lock(1307745599, pg_catalog.hashtext(car::text));
  if (select count(*) from public.requests r where lower(r.contact) = lower(request_visit.contact) and r.created_at > now() - interval '1 day') >= 5
    or (select count(*) from public.requests r where r.car_id = car and r.created_at > now() - interval '1 hour') >= 20 then
    raise exception 'Too many requests. Please try again later.'; end if;
  insert into public.requests (car_id, dealer_id, name, contact, day, part, message)
    values (car, c.dealer_id, name, contact, day, part, message) returning id into rid;
  return rid;
end $$;

create function public.report_price(car uuid, quoted int, contact text, note text default '') returns void
language plpgsql security definer set search_path = '' as $$
declare c public.cars;
begin
  select * into c from public.cars where id = car and status = 'live';
  if c.id is null then raise exception 'This car is no longer listed.'; end if;
  contact := btrim(coalesce(contact,'')); note := btrim(coalesce(note,''));
  if quoted is null or quoted not between 1 and 5000000 then raise exception 'Add the price you were quoted.'; end if;
  if char_length(contact) not between 5 and 120 then raise exception 'Add a phone number or an email so we can follow up.'; end if;
  if char_length(note) > 1000 then raise exception 'Keep the note under 1,000 characters.'; end if;
  perform pg_catalog.pg_advisory_xact_lock(1307745600, pg_catalog.hashtext(pg_catalog.lower(contact)));
  perform pg_catalog.pg_advisory_xact_lock(1307745601, pg_catalog.hashtext(car::text));
  if (select count(*) from public.reports r where lower(r.contact) = lower(report_price.contact) and r.created_at > now() - interval '1 day') >= 5
    or (select count(*) from public.reports r where r.car_id = car and r.created_at > now() - interval '1 hour') >= 10 then
    raise exception 'Too many reports. Please try again later.'; end if;
  insert into public.reports (car_id, advertised, quoted, note, contact) values (car, c.cash_price, quoted, note, contact);
end $$;

-- Dealers see reports about their own cars, without the buyer's contact details.
create function public.my_reports() returns table (id uuid, car_id uuid, advertised int, quoted int, note text, status text, dealer_reply text, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select r.id, r.car_id, r.advertised, r.quoted, r.note, r.status, r.dealer_reply, r.created_at
  from public.reports r join public.cars c on c.id = r.car_id
  where c.dealer_id = private.my_dealer() and r.status = 'asked' order by r.created_at desc
$$;

create function public.reply_report(report uuid, reply text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if char_length(btrim(coalesce(reply,''))) not between 1 and 1000 then raise exception 'Write a short reply.'; end if;
  update public.reports r set dealer_reply = btrim(reply)
    from public.cars c where r.id = report and c.id = r.car_id and c.dealer_id = private.my_dealer() and r.status = 'asked';
  if not found then raise exception 'That report is closed.'; end if;
end $$;

-- ---------- Who can read and change what ----------

alter table public.admins enable row level security;
alter table public.dealers enable row level security;
alter table public.dealer_private enable row level security;
alter table public.cars enable row level security;
alter table public.car_views enable row level security;
alter table public.price_history enable row level security;
alter table public.requests enable row level security;
alter table public.reports enable row level security;

revoke all on public.admins, public.dealers, public.dealer_private, public.cars, public.car_views, public.price_history, public.requests, public.reports, public.car_photo_gc from anon, authenticated;
grant select on public.dealers, public.cars, public.price_history to anon, authenticated;
grant insert, update on public.dealers, public.dealer_private to authenticated;
grant select on public.dealer_private, public.car_views, public.requests, public.reports, public.admins to authenticated;
grant insert, update, delete on public.cars to authenticated;
grant update (status) on public.requests to authenticated;
grant update (status) on public.reports to authenticated;
grant all on public.admins, public.dealers, public.dealer_private, public.cars, public.car_views, public.price_history, public.requests, public.reports to service_role;

create policy "own admin row" on public.admins for select to authenticated using (user_id = (select auth.uid()));

create policy "read dealers" on public.dealers for select using (status = 'approved' or owner = (select auth.uid()) or (select private.is_admin()));
create policy "join as dealer" on public.dealers for insert to authenticated with check (owner = (select auth.uid()));
create policy "edit own dealer" on public.dealers for update to authenticated using (owner = (select auth.uid()) or (select private.is_admin())) with check (owner = (select auth.uid()) or (select private.is_admin()));

create policy "read private" on public.dealer_private for select to authenticated using (dealer_id = (select private.my_dealer()) or (select private.is_admin()));
create policy "add private" on public.dealer_private for insert to authenticated with check (dealer_id = (select private.my_dealer()));
create policy "edit private" on public.dealer_private for update to authenticated using (dealer_id = (select private.my_dealer())) with check (dealer_id = (select private.my_dealer()));

create policy "read cars" on public.cars for select using ((status = 'live' and private.dealer_approved(dealer_id)) or dealer_id = (select private.my_dealer()) or (select private.is_admin()));
create policy "add own cars" on public.cars for insert to authenticated with check (dealer_id = (select private.my_dealer()));
create policy "edit own cars" on public.cars for update to authenticated using (dealer_id = (select private.my_dealer()) or (select private.is_admin())) with check (dealer_id = (select private.my_dealer()) or (select private.is_admin()));
create policy "delete own drafts" on public.cars for delete to authenticated using (dealer_id = (select private.my_dealer()) and status = 'draft' and published_at is null);

create policy "read own views" on public.car_views for select to authenticated using ((select private.is_admin()) or exists (select 1 from public.cars c where c.id = car_id and c.dealer_id = (select private.my_dealer())));
create policy "read price history" on public.price_history for select using (
  exists (
    select 1 from public.cars c
    where c.id = car_id
      and ((c.status = 'live' and private.dealer_approved(c.dealer_id))
        or c.dealer_id = (select private.my_dealer())
        or (select private.is_admin()))
  )
);

create policy "read own requests" on public.requests for select to authenticated using (dealer_id = (select private.my_dealer()) or (select private.is_admin()));
create policy "answer own requests" on public.requests for update to authenticated using (dealer_id = (select private.my_dealer())) with check (dealer_id = (select private.my_dealer()));

create policy "admins read reports" on public.reports for select to authenticated using ((select private.is_admin()));
create policy "admins settle reports" on public.reports for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));

revoke execute on all functions in schema public from public, anon, authenticated;
revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function private.is_admin(), private.my_dealer(), private.dealer_approved(uuid), public.add_view(uuid),
  public.request_visit(uuid, text, text, date, text, text), public.report_price(uuid, int, text, text) to anon, authenticated;
grant execute on function public.my_reports(), public.reply_report(uuid, text),
  public.claim_car_photo_gc(), public.finish_car_photo_gc(text[], boolean) to authenticated;

-- ---------- Photo storage ----------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('car-photos', 'car-photos', true, 5242880, array['image/webp','image/jpeg','image/png'])
on conflict (id) do nothing;

create policy "dealers add photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'car-photos' and (storage.foldername(name))[1] = (select private.my_dealer())::text);
create policy "dealers see own photos" on storage.objects for select to authenticated
  using (bucket_id = 'car-photos' and (storage.foldername(name))[1] = (select private.my_dealer())::text);
create policy "dealers delete photos" on storage.objects for delete to authenticated
  using (bucket_id = 'car-photos' and (storage.foldername(name))[1] = (select private.my_dealer())::text);

commit;
