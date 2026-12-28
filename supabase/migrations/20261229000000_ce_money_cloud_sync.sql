-- CE Money: one row per app record. Each signed-in user can reach only their own rows and slip images.
create table public.ce_records (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (char_length(kind) between 1 and 40),
  id text not null check (char_length(id) between 1 and 200),
  data jsonb,
  deleted boolean not null default false,
  server_at timestamptz not null default now(),
  primary key (user_id, kind, id)
);

create index ce_records_pull_idx on public.ce_records (user_id, server_at, kind, id);

-- The server sets the time, so a phone with a wrong clock cannot make other devices miss changes.
create function public.ce_records_touch() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.server_at := pg_catalog.now();
  return new;
end $$;

create trigger ce_records_touch before insert or update on public.ce_records
for each row execute function public.ce_records_touch();

alter table public.ce_records enable row level security;
revoke all on public.ce_records from anon;
grant select, insert, update, delete on public.ce_records to authenticated;

create policy ce_records_select on public.ce_records for select to authenticated using ((select auth.uid()) = user_id);
create policy ce_records_insert on public.ce_records for insert to authenticated with check ((select auth.uid()) = user_id);
create policy ce_records_update on public.ce_records for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy ce_records_delete on public.ce_records for delete to authenticated using ((select auth.uid()) = user_id);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('ce-slips', 'ce-slips', false, 10485760, array['image/*', 'application/pdf']);

create policy ce_slips_select on storage.objects for select to authenticated
  using (bucket_id = 'ce-slips' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy ce_slips_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'ce-slips' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy ce_slips_update on storage.objects for update to authenticated
  using (bucket_id = 'ce-slips' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'ce-slips' and (storage.foldername(name))[1] = (select auth.uid())::text);
