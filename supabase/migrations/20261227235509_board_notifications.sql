-- This single constant is the only row in the Realtime publication for the app.
-- No names, item ids, choices, revisions or session tokens leave the private schema.
create table public.party_signal (
  id boolean primary key check (id)
);
insert into public.party_signal values (true);
alter table public.party_signal enable row level security;
revoke all on public.party_signal from public, anon, authenticated;
grant select on public.party_signal to anon;
grant select, update on public.party_signal to service_role;
create policy "Read the constant refresh signal" on public.party_signal for select to anon using (id);
alter publication supabase_realtime add table public.party_signal;

create function party.notify_board() returns trigger
  language plpgsql security invoker set search_path = '' as $$
begin
  -- The RPC can update several rows. Notify once, only if the transaction commits.
  if current_setting('party.notified', true) is distinct from 'yes' then
    -- Never lose a user's edit if notification delivery is unavailable.
    begin
      update public.party_signal set id = true where id is true;
    exception when others then
      raise warning 'Board notification skipped (SQLSTATE %)', sqlstate;
    end;
    perform set_config('party.notified', 'yes', true);
  end if;
  return null;
end;
$$;
revoke all on function party.notify_board() from public, anon, authenticated;
grant execute on function party.notify_board() to service_role;

create trigger items_changed after insert or update or delete on party.items
  for each row execute function party.notify_board();
create trigger choices_changed after insert or update or delete on party.choices
  for each row execute function party.notify_board();
create trigger participants_changed after insert or update of name or delete on party.people
  for each row execute function party.notify_board();
