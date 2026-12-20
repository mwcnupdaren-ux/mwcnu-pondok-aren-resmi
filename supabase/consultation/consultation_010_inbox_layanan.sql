-- ============================================================================
-- Layanan MWCNU Pondok Aren — Phase 2.4
-- 010_inbox_layanan: RPC inbox admin untuk pendaftaran majelis taklim
-- (majelis_registrations) dan permintaan ambulans (ambulance_requests),
-- termasuk arsip & hapus permanen data pribadi berstatus final.
--
-- PRASYARAT: consultation_001 ... consultation_009 sudah diterapkan
--            (memakai public.staff dari supabase/schema.sql serta tabel
--            majelis_registrations/ambulance_requests dari 009).
--
-- SIFAT:
--   * Additive & idempotent. Tidak mengubah tabel/fungsi migrasi lama.
--   * Kolom arsip ditambahkan ke 2 tabel layanan (bukan migrasi lama).
--   * Tabel audit baru layanan_admin_audit: RLS deny-by-default, ACL hanya
--     service_role, append-only, tanpa PII.
--   * Otorisasi peran CMS dari public.staff (super_admin/pengurus, serta
--     alias lama admin/editor) — peran konsultasi tidak diubah.
--   * Semua RPC baru hanya dapat dieksekusi service_role.
--   * TIDAK deploy Edge Function / tidak mengubah konfigurasi produksi.
-- ============================================================================

begin;

-- --------------------------------------------------------------------------
-- A. Kolom arsip (soft archive) pada 2 tabel layanan
-- --------------------------------------------------------------------------
alter table public.majelis_registrations
  add column if not exists diarsipkan_at timestamptz,
  add column if not exists diarsipkan_oleh text;

alter table public.ambulance_requests
  add column if not exists diarsipkan_at timestamptz,
  add column if not exists diarsipkan_oleh text;

create index if not exists majelis_registrations_arsip_idx
  on public.majelis_registrations (diarsipkan_at, created_at desc);
create index if not exists ambulance_requests_arsip_idx
  on public.ambulance_requests (diarsipkan_at, created_at desc);

-- --------------------------------------------------------------------------
-- B. Audit inbox layanan (tanpa PII; hanya referensi id + metadata aman)
-- --------------------------------------------------------------------------
create table if not exists public.layanan_admin_audit (
  id       bigserial primary key,
  at       timestamptz not null default now(),
  aktor    text not null check (char_length(btrim(aktor)) between 3 and 254),
  peran    text not null check (char_length(btrim(peran)) between 2 and 40),
  aksi     text not null check (aksi in (
             'ubah_status', 'arsip_layanan', 'buka_arsip_layanan', 'hapus_layanan'
           )),
  jenis    text not null check (jenis in ('majelis', 'ambulans')),
  data_id  uuid not null,
  detail   jsonb not null default '{}'::jsonb
);

create index if not exists layanan_admin_audit_at_idx
  on public.layanan_admin_audit (at desc);
create index if not exists layanan_admin_audit_data_idx
  on public.layanan_admin_audit (jenis, data_id, at desc);

drop trigger if exists trg_layanan_admin_audit_append on public.layanan_admin_audit;
create trigger trg_layanan_admin_audit_append
  before update or delete on public.layanan_admin_audit
  for each row execute function public.consultation_append_only();

alter table public.layanan_admin_audit enable row level security;

revoke all on public.layanan_admin_audit from public, anon, authenticated;
revoke all on sequence public.layanan_admin_audit_id_seq from public, anon, authenticated;
grant select, insert on public.layanan_admin_audit to service_role;
grant usage, select on sequence public.layanan_admin_audit_id_seq to service_role;

-- --------------------------------------------------------------------------
-- C. Otorisasi peran CMS untuk inbox layanan
--    Peran konsultasi (consultation_staff_roles) TIDAK diubah.
-- --------------------------------------------------------------------------
create or replace function public.consultation_svc_layanan_peran(p_aktor text)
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
     and s.role in ('super_admin', 'admin', 'pengurus', 'editor')
   limit 1;
  if v_role is null then
    raise exception 'Aktor bukan pengelola layanan aktif';
  end if;
  return v_role;
end $$;

-- --------------------------------------------------------------------------
-- D. Daftar inbox (per jenis) dengan filter status, pencarian, paginasi,
--    serta hitungan per status. HP selalu tersamar pada daftar.
-- --------------------------------------------------------------------------
create or replace function public.consultation_svc_layanan_daftar(
  p_aktor text,
  p_jenis text,
  p_status text default null,
  p_cari text default null,
  p_limit integer default 25,
  p_offset integer default 0,
  p_arsip boolean default false
) returns json language plpgsql security definer set search_path = public as $$
declare
  v_layanan text := lower(btrim(coalesce(p_jenis, '')));
  v_status text := nullif(lower(btrim(coalesce(p_status, ''))), '');
  v_cari text := nullif(lower(btrim(coalesce(p_cari, ''))), '');
  v_limit integer := greatest(1, least(coalesce(p_limit, 25), 100));
  v_offset integer := greatest(0, coalesce(p_offset, 0));
  v_arsip boolean := coalesce(p_arsip, false);
  v_total integer := 0;
  v_items json := '[]'::json;
  v_hitung jsonb;
begin
  perform public.consultation_svc_layanan_peran(p_aktor);

  if v_layanan = 'majelis' then
    if v_status is not null and v_status not in ('baru', 'diproses', 'selesai', 'ditolak') then
      raise exception 'Status layanan tidak valid';
    end if;

    select jsonb_build_object(
      'semua', count(*),
      'baru', count(*) filter (where t.status = 'baru'),
      'diproses', count(*) filter (where t.status = 'diproses'),
      'selesai', count(*) filter (where t.status = 'selesai'),
      'ditolak', count(*) filter (where t.status = 'ditolak'),
      'dihubungi', 0,
      'ditangani', 0,
      'dibatalkan', 0
    ) into v_hitung
    from public.majelis_registrations t
    where ((v_arsip and t.diarsipkan_at is not null)
           or (not v_arsip and t.diarsipkan_at is null))
      and (v_cari is null
        or position(v_cari in lower(coalesce(t.nama, ''))) > 0
        or position(v_cari in lower(coalesce(t.hp, ''))) > 0
        or position(v_cari in lower(coalesce(t.ranting, ''))) > 0
        or position(v_cari in lower(coalesce(t.acara, ''))) > 0
        or position(v_cari in lower(coalesce(t.tempat, ''))) > 0
        or position(v_cari in lower(coalesce(t.asuh, ''))) > 0
        or position(v_cari in lower(coalesce(t.tema, ''))) > 0);

    with filtered as (
      select t.*
        from public.majelis_registrations t
       where ((v_arsip and t.diarsipkan_at is not null)
              or (not v_arsip and t.diarsipkan_at is null))
         and (v_status is null or t.status = v_status)
         and (v_cari is null
           or position(v_cari in lower(coalesce(t.nama, ''))) > 0
           or position(v_cari in lower(coalesce(t.hp, ''))) > 0
           or position(v_cari in lower(coalesce(t.ranting, ''))) > 0
           or position(v_cari in lower(coalesce(t.acara, ''))) > 0
           or position(v_cari in lower(coalesce(t.tempat, ''))) > 0
           or position(v_cari in lower(coalesce(t.asuh, ''))) > 0
           or position(v_cari in lower(coalesce(t.tema, ''))) > 0)
    ), page as (
      select * from filtered
       order by created_at desc, id desc
       limit v_limit offset v_offset
    )
    select
      (select count(*)::int from filtered),
      coalesce((
        select json_agg(json_build_object(
          'id', p.id,
          'jenis_layanan', 'majelis',
          'jenis', p.jenis,
          'nama', p.nama,
          'hp_masked', case when char_length(p.hp) > 4
                            then left(p.hp, 4) || '****' || right(p.hp, 2)
                            else '****' end,
          'ranting', p.ranting,
          'acara', p.acara,
          'tanggal', p.tanggal,
          'tempat', p.tempat,
          'tema', p.tema,
          'asuh', p.asuh,
          'hari', p.hari,
          'jam', p.jam,
          'jumlah_jamaah', p.jumlah_jamaah,
          'status', p.status,
          'sumber', p.sumber,
          'diarsipkan_at', p.diarsipkan_at,
          'created_at', p.created_at,
          'updated_at', p.updated_at
        ) order by p.created_at desc, p.id desc)
        from page p
      ), '[]'::json)
    into v_total, v_items;

  elsif v_layanan = 'ambulans' then
    if v_status is not null
       and v_status not in ('baru', 'dihubungi', 'ditangani', 'selesai', 'dibatalkan') then
      raise exception 'Status layanan tidak valid';
    end if;

    select jsonb_build_object(
      'semua', count(*),
      'baru', count(*) filter (where t.status = 'baru'),
      'diproses', 0,
      'selesai', count(*) filter (where t.status = 'selesai'),
      'ditolak', 0,
      'dihubungi', count(*) filter (where t.status = 'dihubungi'),
      'ditangani', count(*) filter (where t.status = 'ditangani'),
      'dibatalkan', count(*) filter (where t.status = 'dibatalkan')
    ) into v_hitung
    from public.ambulance_requests t
    where ((v_arsip and t.diarsipkan_at is not null)
           or (not v_arsip and t.diarsipkan_at is null))
      and (v_cari is null
        or position(v_cari in lower(coalesce(t.nama, ''))) > 0
        or position(v_cari in lower(coalesce(t.hp, ''))) > 0
        or position(v_cari in lower(coalesce(t.lokasi, ''))) > 0
        or position(v_cari in lower(coalesce(t.tujuan, ''))) > 0
        or position(v_cari in lower(coalesce(t.kondisi, ''))) > 0);

    with filtered as (
      select t.*
        from public.ambulance_requests t
       where ((v_arsip and t.diarsipkan_at is not null)
              or (not v_arsip and t.diarsipkan_at is null))
         and (v_status is null or t.status = v_status)
         and (v_cari is null
           or position(v_cari in lower(coalesce(t.nama, ''))) > 0
           or position(v_cari in lower(coalesce(t.hp, ''))) > 0
           or position(v_cari in lower(coalesce(t.lokasi, ''))) > 0
           or position(v_cari in lower(coalesce(t.tujuan, ''))) > 0
           or position(v_cari in lower(coalesce(t.kondisi, ''))) > 0)
    ), page as (
      select * from filtered
       order by created_at desc, id desc
       limit v_limit offset v_offset
    )
    select
      (select count(*)::int from filtered),
      coalesce((
        select json_agg(json_build_object(
          'id', p.id,
          'jenis_layanan', 'ambulans',
          'nama', p.nama,
          'hp_masked', case when char_length(p.hp) > 4
                            then left(p.hp, 4) || '****' || right(p.hp, 2)
                            else '****' end,
          'lokasi', p.lokasi,
          'tujuan', p.tujuan,
          'status', p.status,
          'sumber', p.sumber,
          'diarsipkan_at', p.diarsipkan_at,
          'created_at', p.created_at,
          'updated_at', p.updated_at
        ) order by p.created_at desc, p.id desc)
        from page p
      ), '[]'::json)
    into v_total, v_items;

  else
    raise exception 'Jenis layanan tidak valid';
  end if;

  return json_build_object(
    'jenis_layanan', v_layanan,
    'items', v_items,
    'total', v_total,
    'limit', v_limit,
    'offset', v_offset,
    'arsip', v_arsip,
    'hitung', v_hitung
  );
end $$;

-- --------------------------------------------------------------------------
-- E. Detail data (memuat PII lengkap; hanya untuk pengelola layanan)
-- --------------------------------------------------------------------------
create or replace function public.consultation_svc_layanan_detail(
  p_aktor text,
  p_jenis text,
  p_id uuid
) returns json language plpgsql security definer set search_path = public as $$
declare
  v_layanan text := lower(btrim(coalesce(p_jenis, '')));
  v_row jsonb;
begin
  perform public.consultation_svc_layanan_peran(p_aktor);

  if v_layanan = 'majelis' then
    select to_jsonb(t) into v_row
      from public.majelis_registrations t where t.id = p_id;
  elsif v_layanan = 'ambulans' then
    select to_jsonb(t) into v_row
      from public.ambulance_requests t where t.id = p_id;
  else
    raise exception 'Jenis layanan tidak valid';
  end if;

  if v_row is null then
    raise exception 'Data layanan tidak ditemukan';
  end if;
  return (v_row || jsonb_build_object('jenis_layanan', v_layanan))::json;
end $$;

-- --------------------------------------------------------------------------
-- F. Ubah status tindak lanjut
-- --------------------------------------------------------------------------
create or replace function public.consultation_svc_layanan_status(
  p_aktor text,
  p_jenis text,
  p_id uuid,
  p_status text
) returns json language plpgsql security definer set search_path = public as $$
declare
  v_aktor text := lower(btrim(coalesce(p_aktor, '')));
  v_peran text := public.consultation_svc_layanan_peran(p_aktor);
  v_layanan text := lower(btrim(coalesce(p_jenis, '')));
  v_status text := lower(btrim(coalesce(p_status, '')));
  v_lama text;
  v_arsip timestamptz;
  v_berubah boolean := false;
begin
  if v_layanan = 'majelis' then
    if v_status not in ('baru', 'diproses', 'selesai', 'ditolak') then
      raise exception 'Status layanan tidak valid';
    end if;
    select t.status, t.diarsipkan_at into v_lama, v_arsip
      from public.majelis_registrations t
     where t.id = p_id for update;
    if not found then
      raise exception 'Data layanan tidak ditemukan';
    end if;
    if v_arsip is not null then
      raise exception 'Data layanan sudah diarsipkan';
    end if;
    if v_lama <> v_status then
      update public.majelis_registrations
         set status = v_status
       where id = p_id;
      v_berubah := true;
    end if;
  elsif v_layanan = 'ambulans' then
    if v_status not in ('baru', 'dihubungi', 'ditangani', 'selesai', 'dibatalkan') then
      raise exception 'Status layanan tidak valid';
    end if;
    select t.status, t.diarsipkan_at into v_lama, v_arsip
      from public.ambulance_requests t
     where t.id = p_id for update;
    if not found then
      raise exception 'Data layanan tidak ditemukan';
    end if;
    if v_arsip is not null then
      raise exception 'Data layanan sudah diarsipkan';
    end if;
    if v_lama <> v_status then
      update public.ambulance_requests
         set status = v_status
       where id = p_id;
      v_berubah := true;
    end if;
  else
    raise exception 'Jenis layanan tidak valid';
  end if;

  if v_berubah then
    insert into public.layanan_admin_audit (aktor, peran, aksi, jenis, data_id, detail)
    values (v_aktor, v_peran, 'ubah_status', v_layanan, p_id,
            jsonb_build_object('status_lama', v_lama, 'status_baru', v_status));
  end if;

  return json_build_object(
    'id', p_id,
    'jenis_layanan', v_layanan,
    'status', v_status,
    'status_lama', v_lama,
    'berubah', v_berubah
  );
end $$;

-- --------------------------------------------------------------------------
-- G. Arsip / buka arsip (hanya data berstatus final)
-- --------------------------------------------------------------------------
create or replace function public.consultation_svc_layanan_arsip(
  p_aktor text,
  p_jenis text,
  p_id uuid,
  p_arsip boolean default true
) returns json language plpgsql security definer set search_path = public as $$
declare
  v_aktor text := lower(btrim(coalesce(p_aktor, '')));
  v_peran text := public.consultation_svc_layanan_peran(p_aktor);
  v_layanan text := lower(btrim(coalesce(p_jenis, '')));
  v_target boolean := coalesce(p_arsip, true);
  v_status text;
  v_arsip_at timestamptz;
  v_arsip_oleh text;
  v_berubah boolean := false;
begin
  if v_layanan = 'majelis' then
    select t.status, t.diarsipkan_at, t.diarsipkan_oleh
      into v_status, v_arsip_at, v_arsip_oleh
      from public.majelis_registrations t
     where t.id = p_id for update;
  elsif v_layanan = 'ambulans' then
    select t.status, t.diarsipkan_at, t.diarsipkan_oleh
      into v_status, v_arsip_at, v_arsip_oleh
      from public.ambulance_requests t
     where t.id = p_id for update;
  else
    raise exception 'Jenis layanan tidak valid';
  end if;
  if not found then
    raise exception 'Data layanan tidak ditemukan';
  end if;

  if v_target then
    if not (
      (v_layanan = 'majelis' and v_status in ('selesai', 'ditolak'))
      or (v_layanan = 'ambulans' and v_status in ('selesai', 'dibatalkan'))
    ) then
      raise exception 'Data layanan belum final sehingga belum dapat diarsipkan';
    end if;
    if v_arsip_at is null then
      if v_layanan = 'majelis' then
        update public.majelis_registrations
           set diarsipkan_at = now(), diarsipkan_oleh = v_aktor
         where id = p_id
         returning diarsipkan_at, diarsipkan_oleh into v_arsip_at, v_arsip_oleh;
      else
        update public.ambulance_requests
           set diarsipkan_at = now(), diarsipkan_oleh = v_aktor
         where id = p_id
         returning diarsipkan_at, diarsipkan_oleh into v_arsip_at, v_arsip_oleh;
      end if;
      v_berubah := true;
    end if;
  else
    if v_arsip_at is not null then
      if v_layanan = 'majelis' then
        update public.majelis_registrations
           set diarsipkan_at = null, diarsipkan_oleh = null
         where id = p_id
         returning diarsipkan_at, diarsipkan_oleh into v_arsip_at, v_arsip_oleh;
      else
        update public.ambulance_requests
           set diarsipkan_at = null, diarsipkan_oleh = null
         where id = p_id
         returning diarsipkan_at, diarsipkan_oleh into v_arsip_at, v_arsip_oleh;
      end if;
      v_berubah := true;
    end if;
  end if;

  if v_berubah then
    insert into public.layanan_admin_audit (aktor, peran, aksi, jenis, data_id, detail)
    values (v_aktor, v_peran,
            case when v_target then 'arsip_layanan' else 'buka_arsip_layanan' end,
            v_layanan, p_id,
            jsonb_build_object('status', v_status));
  end if;

  return json_build_object(
    'id', p_id,
    'jenis_layanan', v_layanan,
    'status', v_status,
    'diarsipkan_at', v_arsip_at,
    'diarsipkan_oleh', v_arsip_oleh,
    'berubah', v_berubah
  );
end $$;

-- --------------------------------------------------------------------------
-- H. Hapus permanen (retensi data pribadi; hanya data berstatus final).
--    Jejak audit tetap tersimpan tanpa PII.
-- --------------------------------------------------------------------------
create or replace function public.consultation_svc_layanan_hapus(
  p_aktor text,
  p_jenis text,
  p_id uuid
) returns json language plpgsql security definer set search_path = public as $$
declare
  v_aktor text := lower(btrim(coalesce(p_aktor, '')));
  v_peran text := public.consultation_svc_layanan_peran(p_aktor);
  v_layanan text := lower(btrim(coalesce(p_jenis, '')));
  v_status text;
  v_arsip_at timestamptz;
  v_dibuat timestamptz;
  v_sumber text;
  v_jenis_daftar text := null;
begin
  if v_layanan = 'majelis' then
    select t.status, t.diarsipkan_at, t.created_at, t.sumber, t.jenis
      into v_status, v_arsip_at, v_dibuat, v_sumber, v_jenis_daftar
      from public.majelis_registrations t
     where t.id = p_id for update;
  elsif v_layanan = 'ambulans' then
    select t.status, t.diarsipkan_at, t.created_at, t.sumber
      into v_status, v_arsip_at, v_dibuat, v_sumber
      from public.ambulance_requests t
     where t.id = p_id for update;
  else
    raise exception 'Jenis layanan tidak valid';
  end if;
  if not found then
    raise exception 'Data layanan tidak ditemukan';
  end if;

  if not (
    (v_layanan = 'majelis' and v_status in ('selesai', 'ditolak'))
    or (v_layanan = 'ambulans' and v_status in ('selesai', 'dibatalkan'))
  ) then
    raise exception 'Data layanan belum final sehingga tidak dapat dihapus';
  end if;

  if v_layanan = 'majelis' then
    delete from public.majelis_registrations where id = p_id;
  else
    delete from public.ambulance_requests where id = p_id;
  end if;

  insert into public.layanan_admin_audit (aktor, peran, aksi, jenis, data_id, detail)
  values (v_aktor, v_peran, 'hapus_layanan', v_layanan, p_id,
          jsonb_build_object(
            'status_terakhir', v_status,
            'sumber', v_sumber,
            'dibuat_pada', v_dibuat,
            'sebelumnya_diarsipkan', v_arsip_at is not null,
            'jenis_pendaftaran', v_jenis_daftar
          ));

  return json_build_object(
    'id', p_id,
    'jenis_layanan', v_layanan,
    'dihapus', true
  );
end $$;

-- --------------------------------------------------------------------------
-- I. ACL eksplisit: hanya service_role
-- --------------------------------------------------------------------------
revoke all on function
  public.consultation_svc_layanan_peran(text),
  public.consultation_svc_layanan_daftar(text, text, text, text, integer, integer, boolean),
  public.consultation_svc_layanan_detail(text, text, uuid),
  public.consultation_svc_layanan_status(text, text, uuid, text),
  public.consultation_svc_layanan_arsip(text, text, uuid, boolean),
  public.consultation_svc_layanan_hapus(text, text, uuid)
  from public, anon, authenticated;

grant execute on function
  public.consultation_svc_layanan_peran(text),
  public.consultation_svc_layanan_daftar(text, text, text, text, integer, integer, boolean),
  public.consultation_svc_layanan_detail(text, text, uuid),
  public.consultation_svc_layanan_status(text, text, uuid, text),
  public.consultation_svc_layanan_arsip(text, text, uuid, boolean),
  public.consultation_svc_layanan_hapus(text, text, uuid)
  to service_role;

commit;
