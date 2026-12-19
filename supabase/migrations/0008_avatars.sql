-- Profile pictures. Run once in the Supabase SQL editor.
-- The app shrinks each photo to a small square JPEG on the phone and uploads it through the server,
-- so the bucket needs no upload policies: only the service role writes to it. Anyone can view a picture.
alter table public.profile add column if not exists avatar_url text;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 524288, array['image/jpeg'])
on conflict (id) do nothing;
