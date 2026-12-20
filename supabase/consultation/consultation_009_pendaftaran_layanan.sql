-- ============================================================================
-- Layanan MWCNU Pondok Aren — Phase 2.3
-- 009_pendaftaran_layanan: penyimpanan pendaftaran majelis taklim
-- (undang ustadz & daftar majelis) serta permintaan ambulans.
--
-- PRASYARAT: consultation_001 ... consultation_008 sudah diterapkan
--            (memakai consultation_touch() dan consultation_audit_logs).
--
-- SIFAT:
--   * Additive & idempotent. Tidak mengubah tabel/fungsi migrasi lama.
--   * RLS deny-by-default TANPA policy; akses hanya via RPC service_role.
--   * Data pribadi tidak di-auto-delete; retensi ditinjau lewat dashboard.
--   * TIDAK deploy Edge Function / tidak mengubah konfigurasi produksi.
-- ============================================================================

begin;

-- --------------------------------------------------------------------------
-- A. Tabel pendaftaran majelis taklim (jenis: undang | daftar)
-- --------------------------------------------------------------------------
create table if not exists public.majelis_registrations (
  id                  uuid primary key default gen_random_uuid(),
  jenis               text not null check (jenis in ('undang', 'daftar')),
  nama                text not null check (char_length(btrim(nama)) between 2 and 150),
  hp                  text not null check (hp ~ '^\+?[0-9]{8,15}$'),
  ranting             text check (ranting is null or char_length(btrim(ranting)) between 2 and 120),
  acara               text check (acara is null or char_length(btrim(acara)) between 2 and 150),
  tanggal             date,
  tempat              text check (tempat is null or char_length(btrim(tempat)) between 2 and 300),
  tema                text check (tema is null or char_length(btrim(tema)) between 1 and 300),
  asuh                text check (asuh is null or char_length(btrim(asuh)) between 2 and 150),
  hari                text check (hari is null or char_length(btrim(hari)) between 2 and 80),
  jam                 text check (jam is null or char_length(btrim(jam)) between 1 and 30),
  jumlah_jamaah       integer check (jumlah_jamaah is null or jumlah_jamaah between 1 and 100000),
  catatan             text check (catatan is null or char_length(btrim(catatan)) between 1 and 1000),
  persetujuan_privasi boolean not null default false check (persetujuan_privasi),
  status              text not null default 'baru'
                      check (status in ('baru', 'diproses', 'selesai', 'ditolak')),
  sumber              text not null default 'web' check (sumber in ('web', 'android')),
  client_ref          text check (client_ref is null
                                  or client_ref ~ '^[A-Za-z0-9_.:-]{8,80}$'),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create unique index if not exists majelis_registrations_ref_uniq
  on public.majelis_registrations (jenis, sumber, client_ref);
create index if not exists majelis_registrations_created_idx
  on public.majelis_registrations (created_at desc);

drop trigger if exists trg_majelis_registrations_touch on public.majelis_registrations;
create trigger trg_majelis_registrations_touch
  before update on public.majelis_registrations
  for each row execute function public.consultation_touch();

-- --------------------------------------------------------------------------
-- B. Tabel permintaan ambulans
-- --------------------------------------------------------------------------
create table if not exists public.ambulance_requests (
  id                  uuid primary key default gen_random_uuid(),
  nama                text not null check (char_length(btrim(nama)) between 2 and 120),
  hp                  text not null check (hp ~ '^\+?[0-9]{8,15}$'),
  lokasi              text not null check (char_length(btrim(lokasi)) between 3 and 500),
  tujuan              text check (tujuan is null or char_length(btrim(tujuan)) between 1 and 300),
  kondisi             text check (kondisi is null or char_length(btrim(kondisi)) between 1 and 2000),
  persetujuan_privasi boolean not null default false check (persetujuan_privasi),
  status              text not null default 'baru'
                      check (status in ('baru', 'dihubungi', 'ditangani', 'selesai', 'dibatalkan')),
  sumber              text not null default 'web' check (sumber in ('web', 'android')),
  client_ref          text check (client_ref is null
                                  or client_ref ~ '^[A-Za-z0-9_.:-]{8,80}$'),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create unique index if not exists ambulance_requests_ref_uniq
  on public.ambulance_requests (sumber, client_ref);
create index if not exists ambulance_requests_created_idx
  on public.ambulance_requests (created_at desc);

drop trigger if exists trg_ambulance_requests_touch on public.ambulance_requests;
create trigger trg_ambulance_requests_touch
  before update on public.ambulance_requests
  for each row execute function public.consultation_touch();

-- --------------------------------------------------------------------------
-- C. RLS deny-by-default + ACL eksplisit (hanya service_role)
-- --------------------------------------------------------------------------
alter table public.majelis_registrations enable row level security;
alter table public.ambulance_requests enable row level security;

revoke all on public.majelis_registrations, public.ambulance_requests
  from public, anon, authenticated;
grant select, insert, update, delete on
  public.majelis_registrations, public.ambulance_requests
  to service_role;

-- --------------------------------------------------------------------------
-- D. RPC pendaftaran majelis
-- --------------------------------------------------------------------------
create or replace function public.consultation_svc_daftar_majelis(
  p_jenis text,
  p_nama text,
  p_hp text,
  p_ranting text default null,
  p_acara text default null,
  p_tgl text default null,
  p_tempat text default null,
  p_tema text default null,
  p_asuh text default null,
  p_hari text default null,
  p_jam text default null,
  p_jml integer default null,
  p_cat text default null,
  p_setuju_privasi boolean default false,
  p_sumber text default 'web',
  p_client_ref text default null
) returns json language plpgsql as $$
declare
  v_jenis text := lower(btrim(coalesce(p_jenis, '')));
  v_nama text := btrim(coalesce(p_nama, ''));
  v_hp text := btrim(coalesce(p_hp, ''));
  v_ranting text := nullif(btrim(coalesce(p_ranting, '')), '');
  v_acara text := nullif(btrim(coalesce(p_acara, '')), '');
  v_tgl text := nullif(btrim(coalesce(p_tgl, '')), '');
  v_tempat text := nullif(btrim(coalesce(p_tempat, '')), '');
  v_tema text := nullif(btrim(coalesce(p_tema, '')), '');
  v_asuh text := nullif(btrim(coalesce(p_asuh, '')), '');
  v_hari text := nullif(btrim(coalesce(p_hari, '')), '');
  v_jam text := nullif(btrim(coalesce(p_jam, '')), '');
  v_cat text := nullif(btrim(coalesce(p_cat, '')), '');
  v_tanggal date := null;
  v_sumber text := lower(btrim(coalesce(p_sumber, 'web')));
  v_ref text := nullif(btrim(coalesce(p_client_ref, '')), '');
  v_row public.majelis_registrations;
  v_baru boolean := false;
begin
  if v_jenis not in ('undang', 'daftar') then
    raise exception 'Jenis pendaftaran tidak valid';
  end if;
  if p_setuju_privasi is not true then
    raise exception 'Persetujuan privasi wajib diberikan';
  end if;
  if v_sumber not in ('web', 'android') then
    raise exception 'Sumber pendaftaran tidak valid';
  end if;
  if v_ref is not null and v_ref !~ '^[A-Za-z0-9_.:-]{8,80}$' then
    raise exception 'Referensi pendaftaran tidak valid';
  end if;
  if char_length(v_nama) < 2 or char_length(v_nama) > 150 then
    raise exception 'Nama wajib diisi (2-150 karakter)';
  end if;
  if v_hp !~ '^\+?[0-9]{8,15}$' then
    raise exception 'Nomor HP tidak valid';
  end if;

  if v_jenis = 'undang' then
    if v_acara is null or char_length(v_acara) > 150 then
      raise exception 'Nama kegiatan wajib diisi (maksimal 150 karakter)';
    end if;
    if v_tempat is null or char_length(v_tempat) > 300 then
      raise exception 'Tempat wajib diisi (maksimal 300 karakter)';
    end if;
    if v_ranting is not null and (char_length(v_ranting) < 2 or char_length(v_ranting) > 120) then
      raise exception 'Ranting tidak valid';
    end if;
    if v_tema is not null and char_length(v_tema) > 300 then
      raise exception 'Tema maksimal 300 karakter';
    end if;
    if v_tgl is not null then
      if v_tgl !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then
        raise exception 'Tanggal tidak valid';
      end if;
      begin
        v_tanggal := v_tgl::date;
      exception when others then
        raise exception 'Tanggal tidak valid';
      end;
    end if;
    v_asuh := null;
    v_hari := null;
  else
    if v_asuh is null or char_length(v_asuh) > 150 then
      raise exception 'Pengasuh wajib diisi (maksimal 150 karakter)';
    end if;
    if v_ranting is null then
      raise exception 'Ranting wajib diisi';
    end if;
    if v_tempat is null or char_length(v_tempat) > 300 then
      raise exception 'Tempat wajib diisi (maksimal 300 karakter)';
    end if;
    if v_hari is null or char_length(v_hari) > 80 then
      raise exception 'Hari wajib diisi';
    end if;
    v_acara := null;
    v_tgl := null;
    v_tema := null;
  end if;

  if v_ranting is not null and (char_length(v_ranting) < 2 or char_length(v_ranting) > 120) then
    raise exception 'Ranting tidak valid';
  end if;
  if v_jam is not null and char_length(v_jam) > 30 then
    raise exception 'Jam tidak valid';
  end if;
  if v_cat is not null and char_length(v_cat) > 1000 then
    raise exception 'Catatan maksimal 1000 karakter';
  end if;
  if p_jml is not null and (p_jml < 1 or p_jml > 100000) then
    raise exception 'Jumlah jamaah tidak valid';
  end if;

  insert into public.majelis_registrations
    (jenis, nama, hp, ranting, acara, tanggal, tempat, tema, asuh, hari,
     jam, jumlah_jamaah, catatan, persetujuan_privasi, status, sumber, client_ref)
  values
    (v_jenis, v_nama, v_hp, v_ranting, v_acara, v_tanggal, v_tempat, v_tema,
     v_asuh, v_hari, v_jam, p_jml, v_cat, true, 'baru', v_sumber, v_ref)
  on conflict (jenis, sumber, client_ref) do nothing
  returning * into v_row;

  if v_row.id is null and v_ref is not null then
    select * into v_row from public.majelis_registrations
     where jenis = v_jenis and sumber = v_sumber and client_ref = v_ref;
  end if;
  if v_row.id is null then
    raise exception 'Pendaftaran gagal disimpan';
  end if;
  v_baru := v_row.created_at = v_row.updated_at and v_row.status = 'baru'
            and not exists (
              select 1 from public.consultation_audit_logs a
               where a.aksi = 'pendaftaran_majelis'
                 and a.detail ->> 'pendaftaran_id' = v_row.id::text);

  if v_baru then
    insert into public.consultation_audit_logs (aktor, aktor_jenis, aksi, ticket_id, detail)
    values ('formulir', 'pemohon', 'pendaftaran_majelis', null,
            json_build_object('pendaftaran_id', v_row.id,
                              'jenis', v_row.jenis,
                              'sumber', v_row.sumber));
  end if;

  return json_build_object(
    'id', v_row.id,
    'jenis', v_row.jenis,
    'status', v_row.status,
    'created_at', v_row.created_at,
    'duplikat', not v_baru);
end $$;

-- --------------------------------------------------------------------------
-- E. RPC permintaan ambulans
-- --------------------------------------------------------------------------
create or replace function public.consultation_svc_minta_ambulans(
  p_nama text,
  p_hp text,
  p_lokasi text,
  p_tujuan text default null,
  p_kondisi text default null,
  p_setuju_privasi boolean default false,
  p_sumber text default 'web',
  p_client_ref text default null
) returns json language plpgsql as $$
declare
  v_nama text := btrim(coalesce(p_nama, ''));
  v_hp text := btrim(coalesce(p_hp, ''));
  v_lokasi text := btrim(coalesce(p_lokasi, ''));
  v_tujuan text := nullif(btrim(coalesce(p_tujuan, '')), '');
  v_kondisi text := nullif(btrim(coalesce(p_kondisi, '')), '');
  v_sumber text := lower(btrim(coalesce(p_sumber, 'web')));
  v_ref text := nullif(btrim(coalesce(p_client_ref, '')), '');
  v_row public.ambulance_requests;
  v_baru boolean := false;
begin
  if p_setuju_privasi is not true then
    raise exception 'Persetujuan privasi wajib diberikan';
  end if;
  if v_sumber not in ('web', 'android') then
    raise exception 'Sumber pendaftaran tidak valid';
  end if;
  if v_ref is not null and v_ref !~ '^[A-Za-z0-9_.:-]{8,80}$' then
    raise exception 'Referensi pendaftaran tidak valid';
  end if;
  if char_length(v_nama) < 2 or char_length(v_nama) > 120 then
    raise exception 'Nama wajib diisi (2-120 karakter)';
  end if;
  if v_hp !~ '^\+?[0-9]{8,15}$' then
    raise exception 'Nomor HP tidak valid';
  end if;
  if char_length(v_lokasi) < 3 or char_length(v_lokasi) > 500 then
    raise exception 'Lokasi penjemputan wajib diisi (3-500 karakter)';
  end if;
  if v_tujuan is not null and char_length(v_tujuan) > 300 then
    raise exception 'Tujuan maksimal 300 karakter';
  end if;
  if v_kondisi is not null and char_length(v_kondisi) > 2000 then
    raise exception 'Kondisi maksimal 2000 karakter';
  end if;

  insert into public.ambulance_requests
    (nama, hp, lokasi, tujuan, kondisi, persetujuan_privasi, status, sumber, client_ref)
  values
    (v_nama, v_hp, v_lokasi, v_tujuan, v_kondisi, true, 'baru', v_sumber, v_ref)
  on conflict (sumber, client_ref) do nothing
  returning * into v_row;

  if v_row.id is null and v_ref is not null then
    select * into v_row from public.ambulance_requests
     where sumber = v_sumber and client_ref = v_ref;
  end if;
  if v_row.id is null then
    raise exception 'Permintaan gagal disimpan';
  end if;
  v_baru := not exists (
    select 1 from public.consultation_audit_logs a
     where a.aksi = 'permintaan_ambulans'
       and a.detail ->> 'permintaan_id' = v_row.id::text);

  if v_baru then
    insert into public.consultation_audit_logs (aktor, aktor_jenis, aksi, ticket_id, detail)
    values ('formulir', 'pemohon', 'permintaan_ambulans', null,
            json_build_object('permintaan_id', v_row.id,
                              'sumber', v_row.sumber));
  end if;

  return json_build_object(
    'id', v_row.id,
    'status', v_row.status,
    'created_at', v_row.created_at,
    'duplikat', not v_baru);
end $$;

-- --------------------------------------------------------------------------
-- F. ACL eksplisit: hanya service_role
-- --------------------------------------------------------------------------
revoke all on function
  public.consultation_svc_daftar_majelis(
    text, text, text, text, text, text, text, text, text, text, text,
    integer, text, boolean, text, text),
  public.consultation_svc_minta_ambulans(
    text, text, text, text, text, boolean, text, text)
  from public, anon, authenticated;

grant execute on function
  public.consultation_svc_daftar_majelis(
    text, text, text, text, text, text, text, text, text, text, text,
    integer, text, boolean, text, text),
  public.consultation_svc_minta_ambulans(
    text, text, text, text, text, boolean, text, text)
  to service_role;

commit;
