-- ============================================================================
-- Anggota MWCNU Pondok Aren — Perbaikan KTA (K-5/K-6)
-- 011_member_admin:
--   * K-6: pemilik profil berstatus 'rejected' (tanpa NIA) boleh memperbaiki
--     data dirinya lewat RLS "own update". Status tetap 'rejected' sampai
--     pengurus meninjaunya kembali; guard_profile tetap menolak perubahan
--     status/nia oleh pemilik.
--   * K-5: RPC service_role untuk admin menambah anggota manual (akun login
--     dibuat Edge Function lewat GoTrue Admin API) dan mengubah email login.
--   * Tabel audit baru member_admin_audit: RLS deny-by-default, ACL hanya
--     service_role, append-only, tanpa PII.
--
-- PRASYARAT: supabase-profiles.sql dan consultation_010 sudah diterapkan
--            (memakai public.profiles, public.staff, public.is_admin,
--            public.profile_prnu, dan public.consultation_append_only).
--
-- SIFAT:
--   * Additive & idempotent. Tidak mengubah tabel/fungsi migrasi lama.
--   * Semua RPC baru hanya dapat dieksekusi service_role.
--   * TIDAK deploy Edge Function / tidak mengubah konfigurasi produksi.
-- ============================================================================

begin;

-- --------------------------------------------------------------------------
-- A. K-6: Pemilik profil rejected boleh memperbaiki data diri (tanpa NIA)
--    Hanya kolom data diri yang di-grant sebelumnya; status/nia tetap
--    dilindungi grant kolom + guard_profile().
-- --------------------------------------------------------------------------
drop policy if exists "own update" on public.profiles;
create policy "own update"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id and nia is null and status in ('pending', 'rejected'))
  with check (auth.uid() = id and nia is null and status in ('pending', 'rejected'));

-- --------------------------------------------------------------------------
-- B. Audit admin anggota (tanpa PII; hanya referensi id + metadata aman)
-- --------------------------------------------------------------------------
create table if not exists public.member_admin_audit (
  id       bigserial primary key,
  at       timestamptz not null default now(),
  aktor    text not null check (char_length(btrim(aktor)) between 3 and 254),
  peran    text not null check (char_length(btrim(peran)) between 2 and 40),
  aksi     text not null check (aksi in ('tambah_anggota', 'ubah_email_anggota')),
  data_id  uuid not null,
  detail   jsonb not null default '{}'::jsonb
);

create index if not exists member_admin_audit_at_idx
  on public.member_admin_audit (at desc);
create index if not exists member_admin_audit_data_idx
  on public.member_admin_audit (data_id, at desc);

drop trigger if exists trg_member_admin_audit_append on public.member_admin_audit;
create trigger trg_member_admin_audit_append
  before update or delete on public.member_admin_audit
  for each row execute function public.consultation_append_only();

alter table public.member_admin_audit enable row level security;

revoke all on public.member_admin_audit from public, anon, authenticated;
revoke all on sequence public.member_admin_audit_id_seq from public, anon, authenticated;
grant select, insert on public.member_admin_audit to service_role;
grant usage, select on sequence public.member_admin_audit_id_seq to service_role;

-- --------------------------------------------------------------------------
-- C. Otorisasi peran CMS untuk pengelolaan anggota (admin MWC saja)
--    Peran CMS: super_admin/admin (alias lama admin tetap didukung).
-- --------------------------------------------------------------------------
create or replace function public.member_admin_peran(p_aktor text)
returns text language plpgsql stable security definer set search_path = public as $$
declare
  v_email text := lower(btrim(coalesce(p_aktor, '')));
  v_role text;
begin
  if v_email = '' then
    raise exception 'Aktor wajib diisi';
  end if;
  select s.role into v_role
    from public.staff s
   where s.email = v_email
     and s.role in ('super_admin', 'admin')
   limit 1;
  if v_role is null then
    raise exception 'Aktor bukan admin anggota aktif';
  end if;
  return v_role;
end $$;

-- --------------------------------------------------------------------------
-- D. Tambah anggota manual (akun login sudah dibuat lebih dulu via GoTrue;
--    RPC memverifikasi akun login ada dan emailnya sama).
-- --------------------------------------------------------------------------
create or replace function public.member_admin_tambah(
  p_aktor text,
  p_user_id uuid,
  p_email text,
  p_nama text,
  p_hp text default '',
  p_jk text default '',
  p_wadah text default '',
  p_tempat_lahir text default '',
  p_tanggal_lahir date default null,
  p_alamat text default '',
  p_tingkat text default '',
  p_ranting text default '',
  p_pekerjaan text default ''
) returns json language plpgsql security definer set search_path = public as $$
declare
  v_aktor text := lower(btrim(coalesce(p_aktor, '')));
  v_peran text := public.member_admin_peran(p_aktor);
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_nama text := btrim(coalesce(p_nama, ''));
  v_hp text := btrim(coalesce(p_hp, ''));
  v_jk text := btrim(coalesce(p_jk, ''));
  v_wadah text := btrim(coalesce(p_wadah, ''));
  v_tempat_lahir text := btrim(coalesce(p_tempat_lahir, ''));
  v_alamat text := btrim(coalesce(p_alamat, ''));
  v_tingkat text := upper(btrim(coalesce(p_tingkat, '')));
  v_ranting text := btrim(coalesce(p_ranting, ''));
  v_pekerjaan text := btrim(coalesce(p_pekerjaan, ''));
  v_rt text;
begin
  if v_email = ''
     or char_length(v_email) > 254
     or v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
    raise exception 'Email tidak valid';
  end if;
  if v_nama = '' then
    raise exception 'Nama wajib diisi';
  end if;
  if char_length(v_nama) > 120 then
    raise exception 'Nama maksimal 120 karakter';
  end if;
  if char_length(v_hp) > 30 then
    raise exception 'Nomor HP tidak valid';
  end if;
  if v_jk not in ('', 'Laki-laki', 'Perempuan') then
    raise exception 'Jenis kelamin tidak valid';
  end if;
  if char_length(v_wadah) > 40 then
    raise exception 'Wadah khidmah maksimal 40 karakter';
  end if;
  if char_length(v_tempat_lahir) > 100 then
    raise exception 'Tempat lahir maksimal 100 karakter';
  end if;
  if char_length(v_alamat) > 300 then
    raise exception 'Alamat maksimal 300 karakter';
  end if;
  if char_length(v_pekerjaan) > 120 then
    raise exception 'Pekerjaan maksimal 120 karakter';
  end if;
  if v_tingkat not in ('', 'MWCNU', 'PRNU') then
    raise exception 'Asal wilayah tidak valid';
  end if;
  if v_tingkat = 'PRNU' then
    select r.nama into v_rt
      from unnest(array['Pondok Aren','Jurangmangu Barat','Jurangmangu Timur','Pondok Betung',
                        'Pondok Karya','Pondok Jaya','Pondok Pucung','Pondok Kacang Barat',
                        'Pondok Kacang Timur','Parigi Baru','Parigi Lama']) as r(nama)
     where lower(r.nama) = lower(v_ranting)
     limit 1;
    if v_rt is null then
      raise exception 'Ranting tidak valid';
    end if;
    v_ranting := v_rt;
  else
    v_ranting := null;
  end if;

  if p_user_id is null
     or not exists (
       select 1 from auth.users u
        where u.id = p_user_id and lower(u.email) = v_email
     ) then
    raise exception 'Akun login tidak ditemukan';
  end if;

  begin
    insert into public.profiles (
      id, email, nama, hp, jk, wadah, tempat_lahir, tanggal_lahir, alamat,
      tingkat, ranting, pekerjaan, status
    ) values (
      p_user_id, v_email, v_nama, nullif(v_hp, ''), nullif(v_jk, ''),
      nullif(v_wadah, ''), nullif(v_tempat_lahir, ''), p_tanggal_lahir,
      nullif(v_alamat, ''), nullif(v_tingkat, ''), v_ranting,
      nullif(v_pekerjaan, ''), 'pending'
    );
  exception when unique_violation then
    raise exception 'Data anggota sudah ada';
  end;

  insert into public.member_admin_audit (aktor, peran, aksi, data_id, detail)
  values (v_aktor, v_peran, 'tambah_anggota', p_user_id,
          jsonb_build_object('sumber', 'manual'));

  return json_build_object(
    'id', p_user_id,
    'email', v_email,
    'status', 'pending'
  );
end $$;

-- --------------------------------------------------------------------------
-- E. Ubah email login anggota
--    E.1 Pemeriksaan awal sebelum Edge Function menyentuh GoTrue.
-- --------------------------------------------------------------------------
create or replace function public.member_admin_siap_ubah_email(
  p_aktor text,
  p_id uuid
) returns json language plpgsql security definer set search_path = public as $$
declare
  v_aktor text := lower(btrim(coalesce(p_aktor, '')));
  v_peran text := public.member_admin_peran(p_aktor);
begin
  if p_id is null or not exists (select 1 from public.profiles p where p.id = p_id) then
    raise exception 'Data anggota tidak ditemukan';
  end if;
  return json_build_object('id', p_id);
end $$;

--    E.2 Simpan email profil + catat audit (dipanggil setelah GoTrue sukses).
-- --------------------------------------------------------------------------
create or replace function public.member_admin_ubah_email(
  p_aktor text,
  p_id uuid,
  p_email text
) returns json language plpgsql security definer set search_path = public as $$
declare
  v_aktor text := lower(btrim(coalesce(p_aktor, '')));
  v_peran text := public.member_admin_peran(p_aktor);
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_lama text;
begin
  if v_email = ''
     or char_length(v_email) > 254
     or v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
    raise exception 'Email tidak valid';
  end if;
  if p_id is null then
    raise exception 'Data anggota tidak ditemukan';
  end if;

  select p.email into v_lama
    from public.profiles p
   where p.id = p_id
   for update;
  if not found then
    raise exception 'Data anggota tidak ditemukan';
  end if;

  if lower(btrim(coalesce(v_lama, ''))) = v_email then
    return json_build_object('id', p_id, 'email', v_email, 'berubah', false);
  end if;

  update public.profiles set email = v_email where id = p_id;

  insert into public.member_admin_audit (aktor, peran, aksi, data_id, detail)
  values (v_aktor, v_peran, 'ubah_email_anggota', p_id, '{}'::jsonb);

  return json_build_object('id', p_id, 'email', v_email, 'berubah', true);
end $$;

-- --------------------------------------------------------------------------
-- F. Hak tabel eksplisit untuk service_role pada public.profiles
--    (hanya kolom yang diperlukan RPC di atas; status/nia tetap via fungsi).
-- --------------------------------------------------------------------------
grant insert (id, email, nama, hp, jk, wadah, tempat_lahir, tanggal_lahir,
              alamat, tingkat, ranting, pekerjaan, status)
  on public.profiles to service_role;
grant update (email, nama, hp, jk, wadah, tempat_lahir, tanggal_lahir,
              alamat, tingkat, ranting, pekerjaan)
  on public.profiles to service_role;

-- --------------------------------------------------------------------------
-- G. ACL eksplisit: hanya service_role
-- --------------------------------------------------------------------------
revoke all on function
  public.member_admin_peran(text),
  public.member_admin_siap_ubah_email(text, uuid),
  public.member_admin_ubah_email(text, uuid, text),
  public.member_admin_tambah(text, uuid, text, text, text, text, text, text,
                             date, text, text, text, text)
  from public, anon, authenticated;

grant execute on function
  public.member_admin_peran(text),
  public.member_admin_siap_ubah_email(text, uuid),
  public.member_admin_ubah_email(text, uuid, text),
  public.member_admin_tambah(text, uuid, text, text, text, text, text, text,
                             date, text, text, text, text)
  to service_role;

commit;
