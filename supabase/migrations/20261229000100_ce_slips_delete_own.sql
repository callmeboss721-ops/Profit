create policy ce_slips_delete on storage.objects for delete to authenticated
  using (bucket_id = 'ce-slips' and (storage.foldername(name))[1] = (select auth.uid())::text);
