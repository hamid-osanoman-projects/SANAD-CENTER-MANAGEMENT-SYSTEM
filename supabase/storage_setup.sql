-- Storage Bucket Setup

-- 1. Create a new public bucket called 'documents'
insert into storage.buckets (id, name, public)
values ('documents', 'documents', true);

-- 2. Storage Policies

-- Allow authenticated users to upload files to 'documents' bucket
create policy "Authenticated users can upload documents"
on storage.objects for insert
with check (
  bucket_id = 'documents' and
  auth.role() = 'authenticated'
);

-- Allow authenticated users to view files in 'documents' bucket
create policy "Authenticated users can view documents"
on storage.objects for select
using (
  bucket_id = 'documents' and
  auth.role() = 'authenticated'
);

-- Allow users to update/delete their own files (optional, based on requirement)
create policy "Users can update own documents"
on storage.objects for update
using (
  bucket_id = 'documents' and
  auth.uid() = owner
);

create policy "Users can delete own documents"
on storage.objects for delete
using (
  bucket_id = 'documents' and
  auth.uid() = owner
);
