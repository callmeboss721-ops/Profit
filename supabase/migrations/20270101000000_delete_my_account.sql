-- Lets a signed-in person delete their own account, as both app stores require.
-- ce_records rows go with the account (on delete cascade). Slip images must be removed through the Storage API
-- first, because deleting their rows here would leave the files behind; this refuses to run while any are left.
create function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not signed in' using errcode = '28000';
  end if;
  if exists (
    select 1 from storage.objects
    where bucket_id = 'ce-slips' and (storage.foldername(name))[1] = uid::text
  ) then
    raise exception 'slip images remain' using errcode = '55000';
  end if;
  delete from auth.users where id = uid;
end $$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
