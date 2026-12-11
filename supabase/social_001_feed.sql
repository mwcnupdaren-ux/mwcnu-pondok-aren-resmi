-- ============================================================
--  MWCNU Pondok Aren — Linimasa Jama'ah, Foto Profil, dan Token Push
--  Proyek: wvfcifqolohfipvepxss
--
--  Cara pakai:
--    Supabase Dashboard -> SQL Editor -> New query ->
--    paste SELURUH isi file ini -> Run.
--  Idempoten: aman dijalankan ulang.
--
--  Isi migrasi:
--    1. Kolom profiles.foto_url (foto profil anggota)
--    2. Tabel posts, post_likes, post_comments
--    3. Tabel push_tokens (token Firebase per perangkat)
--    4. RLS + hak kolom (klien tidak bisa mengubah penghitung)
--    5. Fungsi feed_list / feed_post / feed_comments / share_post
--    6. Fungsi set_profile_photo (pemilik akun boleh ganti foto)
--    7. Bucket penyimpanan "komunitas" (folder per uid)
--
--  CATATAN KEAMANAN
--  - posts dibaca hanya oleh pengguna yang sudah masuk.
--  - Klien hanya boleh menulis kolom yang diizinkan; share_count dan
--    created_at diatur server.
--  - Foto wajib berada di folder <uid>/ pada bucket komunitas, sehingga
--    anggota tidak dapat menunjuk foto milik akun lain.
--  - Tidak ada service role di dalam file ini.
-- ============================================================

-- ── 1) Foto profil ─────────────────────────────────────────────────────
alter table public.profiles add column if not exists foto_url text;

comment on column public.profiles.foto_url is
  'URL publik foto profil di bucket komunitas (folder pemilik)';

-- ── 2) Linimasa ────────────────────────────────────────────────────────
create table if not exists public.posts (
  id          uuid primary key default gen_random_uuid(),
  author_id   uuid not null references auth.users(id) on delete cascade,
  body        text not null default '',
  image_url   text,
  image_path  text,
  share_count integer not null default 0 check (share_count >= 0),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  deleted_at  timestamptz,
  constraint posts_body_len check (char_length(body) <= 2000),
  constraint posts_body_or_image check (
    deleted_at is not null
    or btrim(body) <> ''
    or image_url is not null
  )
);

create index if not exists posts_created_idx
  on public.posts (created_at desc) where deleted_at is null;
create index if not exists posts_author_idx
  on public.posts (author_id, created_at desc);

create table if not exists public.post_likes (
  post_id    uuid not null references public.posts(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);
create index if not exists post_likes_user_idx on public.post_likes (user_id);

create table if not exists public.post_comments (
  id         uuid primary key default gen_random_uuid(),
  post_id    uuid not null references public.posts(id) on delete cascade,
  author_id  uuid not null references auth.users(id) on delete cascade,
  body       text not null,
  created_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint post_comments_body_len check (char_length(body) between 1 and 600)
);
create index if not exists post_comments_post_idx
  on public.post_comments (post_id, created_at) where deleted_at is null;

-- ── 3) Token notifikasi push ───────────────────────────────────────────
create table if not exists public.push_tokens (
  token      text primary key,
  user_id    uuid not null references auth.users(id) on delete cascade,
  platform   text not null default 'android',
  prefs      jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists push_tokens_user_idx on public.push_tokens (user_id);

-- ── 4) RLS dan hak kolom ───────────────────────────────────────────────
alter table public.posts         enable row level security;
alter table public.post_likes    enable row level security;
alter table public.post_comments enable row level security;
alter table public.push_tokens   enable row level security;

-- 4a) posts ------------------------------------------------------------
drop policy if exists posts_read on public.posts;
create policy posts_read
  on public.posts for select
  to authenticated
  using (deleted_at is null);

drop policy if exists posts_insert on public.posts;
create policy posts_insert
  on public.posts for insert
  to authenticated
  with check (
    author_id = auth.uid()
    and deleted_at is null
    and (image_path is null or image_path like auth.uid()::text || '/%')
    and (image_url is null or image_url like '%/komunitas/' || auth.uid()::text || '/%')
  );

drop policy if exists posts_update on public.posts;
create policy posts_update
  on public.posts for update
  to authenticated
  using (
    author_id = auth.uid()
    or public.is_admin()
    or public.staff_role() in ('pengurus','editor')
  )
  with check (
    author_id = auth.uid()
    or public.is_admin()
    or public.staff_role() in ('pengurus','editor')
  );

drop policy if exists posts_delete on public.posts;
create policy posts_delete
  on public.posts for delete
  to authenticated
  using (
    author_id = auth.uid()
    or public.is_admin()
    or public.staff_role() in ('pengurus','editor')
  );

revoke all on public.posts from anon, authenticated;
grant select on public.posts to authenticated;
grant insert (author_id, body, image_url, image_path) on public.posts to authenticated;
grant update (body, image_url, image_path, deleted_at) on public.posts to authenticated;
grant delete on public.posts to authenticated;

-- 4b) post_likes -------------------------------------------------------
drop policy if exists likes_insert on public.post_likes;
create policy likes_insert
  on public.post_likes for insert
  to authenticated
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.posts p
      where p.id = post_id and p.deleted_at is null
    )
  );

drop policy if exists likes_delete on public.post_likes;
create policy likes_delete
  on public.post_likes for delete
  to authenticated
  using (user_id = auth.uid());

revoke all on public.post_likes from anon, authenticated;
grant insert, delete on public.post_likes to authenticated;

-- 4c) post_comments ----------------------------------------------------
drop policy if exists comments_read on public.post_comments;
create policy comments_read
  on public.post_comments for select
  to authenticated
  using (
    deleted_at is null
    and exists (
      select 1 from public.posts p
      where p.id = post_id and p.deleted_at is null
    )
  );

drop policy if exists comments_insert on public.post_comments;
create policy comments_insert
  on public.post_comments for insert
  to authenticated
  with check (
    author_id = auth.uid()
    and deleted_at is null
    and exists (
      select 1 from public.posts p
      where p.id = post_id and p.deleted_at is null
    )
  );

drop policy if exists comments_update on public.post_comments;
create policy comments_update
  on public.post_comments for update
  to authenticated
  using (author_id = auth.uid())
  with check (author_id = auth.uid());

revoke all on public.post_comments from anon, authenticated;
grant select on public.post_comments to authenticated;
grant insert (post_id, author_id, body) on public.post_comments to authenticated;
grant update (deleted_at) on public.post_comments to authenticated;

-- 4d) push_tokens ------------------------------------------------------
drop policy if exists tokens_own on public.push_tokens;
create policy tokens_own
  on public.push_tokens for all
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

revoke all on public.push_tokens from anon, authenticated;
grant select, insert, update, delete on public.push_tokens to authenticated;

-- ── 5) Fungsi linimasa ─────────────────────────────────────────────────
-- Penghitung suka/komentar dihitung saat dibaca agar selalu tepat dan
-- tidak bisa dimanipulasi dari aplikasi.
create or replace function public.feed_list(
  p_limit  integer default 15,
  p_before timestamptz default null
)
returns table (
  id            uuid,
  author_id     uuid,
  author_name   text,
  author_photo  text,
  author_ranting text,
  author_status text,
  body          text,
  image_url     text,
  created_at    timestamptz,
  like_count    integer,
  comment_count integer,
  share_count   integer,
  liked         boolean
)
language sql
stable
security definer
set search_path = public
as $$
  select p.id,
         p.author_id,
         coalesce(nullif(btrim(pr.nama), ''), 'Anggota MWCNU') as author_name,
         pr.foto_url as author_photo,
         pr.ranting as author_ranting,
         pr.status as author_status,
         p.body,
         p.image_url,
         p.created_at,
         (select count(*)::integer from public.post_likes l where l.post_id = p.id) as like_count,
         (select count(*)::integer from public.post_comments c
           where c.post_id = p.id and c.deleted_at is null) as comment_count,
         p.share_count,
         exists (select 1 from public.post_likes l
                  where l.post_id = p.id and l.user_id = auth.uid()) as liked
  from public.posts p
  left join public.profiles pr on pr.id = p.author_id
  where p.deleted_at is null
    and (p_before is null or p.created_at < p_before)
  order by p.created_at desc
  limit greatest(1, least(coalesce(p_limit, 15), 40))
$$;

create or replace function public.feed_post(p_id uuid)
returns table (
  id            uuid,
  author_id     uuid,
  author_name   text,
  author_photo  text,
  author_ranting text,
  author_status text,
  body          text,
  image_url     text,
  created_at    timestamptz,
  like_count    integer,
  comment_count integer,
  share_count   integer,
  liked         boolean
)
language sql
stable
security definer
set search_path = public
as $$
  select p.id,
         p.author_id,
         coalesce(nullif(btrim(pr.nama), ''), 'Anggota MWCNU') as author_name,
         pr.foto_url as author_photo,
         pr.ranting as author_ranting,
         pr.status as author_status,
         p.body,
         p.image_url,
         p.created_at,
         (select count(*)::integer from public.post_likes l where l.post_id = p.id) as like_count,
         (select count(*)::integer from public.post_comments c
           where c.post_id = p.id and c.deleted_at is null) as comment_count,
         p.share_count,
         exists (select 1 from public.post_likes l
                  where l.post_id = p.id and l.user_id = auth.uid()) as liked
  from public.posts p
  left join public.profiles pr on pr.id = p.author_id
  where p.id = p_id and p.deleted_at is null
$$;

create or replace function public.feed_comments(p_post uuid)
returns table (
  id           uuid,
  author_id    uuid,
  author_name  text,
  author_photo text,
  body         text,
  created_at   timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select c.id,
         c.author_id,
         coalesce(nullif(btrim(pr.nama), ''), 'Anggota MWCNU') as author_name,
         pr.foto_url as author_photo,
         c.body,
         c.created_at
  from public.post_comments c
  left join public.profiles pr on pr.id = c.author_id
  where c.post_id = p_post
    and c.deleted_at is null
    and exists (select 1 from public.posts p
                where p.id = c.post_id and p.deleted_at is null)
  order by c.created_at asc
  limit 200
$$;

-- Menambah penghitung "dibagikan" dan mengembalikan nilai terbaru.
create or replace function public.share_post(p_post uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  n integer;
begin
  if auth.uid() is null then
    raise exception 'Harus masuk terlebih dahulu' using errcode = '28000';
  end if;
  update public.posts
     set share_count = share_count + 1
   where id = p_post and deleted_at is null
   returning share_count into n;
  if n is null then
    raise exception 'Postingan tidak ditemukan';
  end if;
  return n;
end;
$$;

-- Hapus lunak tidak bisa ditulis langsung lewat PATCH: baris hasil UPDATE harus
-- tetap lolos policy SELECT (deleted_at is null), sehingga deleted_at justru
-- ditolak. Kedua RPC ini memeriksa hak lalu menulis tanpa melewati RLS.
create or replace function public.delete_post(p_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_author uuid;
begin
  if auth.uid() is null then
    raise exception 'Harus masuk terlebih dahulu' using errcode = '28000';
  end if;
  select p.author_id into v_author from public.posts p where p.id = p_id;
  if v_author is null then
    return false;
  end if;
  if not coalesce(
    v_author = auth.uid()
    or public.is_admin()
    or public.staff_role() in ('pengurus', 'editor'),
    false
  ) then
    raise exception 'Tidak berhak menghapus postingan ini' using errcode = '42501';
  end if;
  update public.posts set deleted_at = now() where id = p_id and deleted_at is null;
  return true;
end;
$$;

create or replace function public.delete_comment(p_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_author uuid;
begin
  if auth.uid() is null then
    raise exception 'Harus masuk terlebih dahulu' using errcode = '28000';
  end if;
  select c.author_id into v_author from public.post_comments c where c.id = p_id;
  if v_author is null then
    return false;
  end if;
  if v_author <> auth.uid() then
    raise exception 'Tidak berhak menghapus komentar ini' using errcode = '42501';
  end if;
  update public.post_comments set deleted_at = now() where id = p_id and deleted_at is null;
  return true;
end;
$$;

revoke all on function public.feed_list(integer, timestamptz) from public, anon;
revoke all on function public.feed_post(uuid) from public, anon;
revoke all on function public.feed_comments(uuid) from public, anon;
revoke all on function public.share_post(uuid) from public, anon;
revoke all on function public.delete_post(uuid) from public, anon;
revoke all on function public.delete_comment(uuid) from public, anon;
grant execute on function public.feed_list(integer, timestamptz) to authenticated, service_role;
grant execute on function public.feed_post(uuid) to authenticated, service_role;
grant execute on function public.feed_comments(uuid) to authenticated, service_role;
grant execute on function public.share_post(uuid) to authenticated, service_role;
grant execute on function public.delete_post(uuid) to authenticated, service_role;
grant execute on function public.delete_comment(uuid) to authenticated, service_role;

-- ── 6) Ganti foto profil ───────────────────────────────────────────────
-- Policy "own update" pada profiles hanya berlaku selama anggota belum
-- punya NIA. RPC ini khusus kolom foto, sehingga anggota terverifikasi
-- tetap dapat mengganti foto tanpa membuka kolom sensitif lain.
create or replace function public.set_profile_photo(p_url text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  uid  uuid := auth.uid();
  v    text := nullif(btrim(coalesce(p_url, '')), '');
begin
  if uid is null then
    raise exception 'Harus masuk terlebih dahulu' using errcode = '28000';
  end if;

  if v is not null then
    if v !~* '^https://[^ ]+/storage/v1/object/public/komunitas/' then
      raise exception 'Alamat foto tidak sah';
    end if;
    if strpos(v, '/komunitas/' || uid::text || '/') = 0 then
      raise exception 'Foto bukan milik akun ini';
    end if;
    if char_length(v) > 500 then
      raise exception 'Alamat foto terlalu panjang';
    end if;
  end if;

  update public.profiles
     set foto_url = v
   where id = uid;
  if not found then
    raise exception 'Profil belum tersedia. Lengkapi profil terlebih dahulu.';
  end if;
  return v;
end;
$$;

revoke all on function public.set_profile_photo(text) from public, anon;
grant execute on function public.set_profile_photo(text) to authenticated, service_role;

-- ── 7) Penyimpanan foto komunitas ──────────────────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('komunitas', 'komunitas', true, 3145728,
        array['image/jpeg','image/png','image/webp'])
on conflict (id) do update
  set public = true,
      file_size_limit = 3145728,
      allowed_mime_types = array['image/jpeg','image/png','image/webp'];

drop policy if exists komunitas_insert on storage.objects;
create policy komunitas_insert
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'komunitas'
    and (storage.foldername(name))[1] = auth.uid()::text
    and lower(storage.extension(name)) in ('jpg','jpeg','png','webp')
  );

drop policy if exists komunitas_update on storage.objects;
create policy komunitas_update
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'komunitas'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'komunitas'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists komunitas_delete on storage.objects;
create policy komunitas_delete
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'komunitas'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Tidak perlu policy SELECT: bucket publik dibaca lewat URL publik.
-- Daftar objek lewat API hanya terbuka bagi pemilik foldernya.
drop policy if exists komunitas_read on storage.objects;
create policy komunitas_read
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'komunitas'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ── 8) Pemeriksaan cepat (opsional) ────────────────────────────────────
-- select public.feed_list(5, null);
-- select id, nama, foto_url from public.profiles where foto_url is not null limit 5;
-- select token, user_id, prefs from public.push_tokens limit 5;
