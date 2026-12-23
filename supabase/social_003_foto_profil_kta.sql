-- ============================================================
--  MWCNU Pondok Aren — Pemisahan Foto Profil dan Foto KTA
--  Proyek: wvfcifqolohfipvepxss
--
--  Cara pakai:
--    Supabase Dashboard -> SQL Editor -> New query ->
--    paste SELURUH isi file ini -> Run.
--  Jalankan SETELAH social_001_feed.sql. Idempoten: aman diulang.
--
--  Isi migrasi:
--    1. Kolom profiles.foto_kta_url untuk pas foto formal KTA.
--    2. Pindahkan foto lama: sebelum migrasi ini foto_url dipakai untuk
--       kartu KTA sekaligus avatar. Foto lama dipindahkan ke foto_kta_url
--       dan foto_url dikosongkan agar anggota mengunggah foto profil bebas
--       yang berbeda.
--    3. Batasan database: foto_url dan foto_kta_url tidak boleh sama.
--    4. set_profile_photo: foto profil bebas, menolak bila sama dengan
--       foto KTA.
--    5. set_kta_photo: pas foto formal KTA, menolak bila sama dengan
--       foto profil.
--
--  Kedua RPC hanya menerima URL di folder <uid>/ bucket komunitas,
--  sehingga anggota tidak dapat menunjuk foto milik akun lain.
--  Tidak ada service role di dalam file ini.
-- ============================================================

begin;

-- ── 1) Kolom foto KTA ──────────────────────────────────────────────────
alter table public.profiles add column if not exists foto_kta_url text;

comment on column public.profiles.foto_url is
  'URL publik foto profil anggota (bebas) di bucket komunitas (folder pemilik)';
comment on column public.profiles.foto_kta_url is
  'URL publik pas foto formal KTA 3x4 berlatar putih di bucket komunitas (folder pemilik)';

-- ── 2) Pindahkan foto lama ke kolom foto KTA ───────────────────────────
update public.profiles
   set foto_kta_url = btrim(foto_url),
       foto_url = null
 where foto_kta_url is null
   and foto_url is not null
   and btrim(foto_url) <> '';

-- ── 3) Foto KTA dan foto profil wajib berbeda ──────────────────────────
alter table public.profiles drop constraint if exists profiles_foto_beda;
alter table public.profiles add constraint profiles_foto_beda
  check (
    foto_url is null
    or foto_kta_url is null
    or btrim(foto_url) <> btrim(foto_kta_url)
  );

-- ── 4) Ganti foto profil (bebas) ───────────────────────────────────────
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
  uid    uuid := auth.uid();
  v      text := nullif(btrim(coalesce(p_url, '')), '');
  v_kta  text;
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

  select nullif(btrim(foto_kta_url), '') into v_kta
    from public.profiles
   where id = uid;
  if not found then
    raise exception 'Profil belum tersedia. Lengkapi profil terlebih dahulu.';
  end if;
  if v is not null and v_kta is not null and v = v_kta then
    raise exception 'Foto profil tidak boleh sama dengan foto KTA';
  end if;

  update public.profiles
     set foto_url = v
   where id = uid;
  return v;
end;
$$;

revoke all on function public.set_profile_photo(text) from public, anon;
grant execute on function public.set_profile_photo(text) to authenticated, service_role;

-- ── 5) Ganti foto KTA (pas foto formal 3×4 latar putih) ────────────────
create or replace function public.set_kta_photo(p_url text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  uid      uuid := auth.uid();
  v        text := nullif(btrim(coalesce(p_url, '')), '');
  v_profil text;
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

  select nullif(btrim(foto_url), '') into v_profil
    from public.profiles
   where id = uid;
  if not found then
    raise exception 'Profil belum tersedia. Lengkapi profil terlebih dahulu.';
  end if;
  if v is not null and v_profil is not null and v = v_profil then
    raise exception 'Foto KTA tidak boleh sama dengan foto profil';
  end if;

  update public.profiles
     set foto_kta_url = v
   where id = uid;
  return v;
end;
$$;

revoke all on function public.set_kta_photo(text) from public, anon;
grant execute on function public.set_kta_photo(text) to authenticated, service_role;

commit;
