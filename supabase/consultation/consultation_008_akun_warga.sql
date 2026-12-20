-- ============================================================================
-- Konsultasi Agama MWCNU Pondok Aren — Phase 2.3
-- 008_akun_warga: tautan tiket ke akun warga (auth.users) + RPC akun.
--
-- PRASYARAT: consultation_001 ... consultation_007 sudah diterapkan.
--
-- SIFAT:
--   * Additive & idempotent. Tidak mengubah tabel/fungsi migrasi lama.
--   * RLS deny-by-default pada tabel baru; tidak ada policy.
--   * Akses data hanya lewat RPC service_role dari Edge Function.
--   * Predikat visibilitas jawaban/lampiran SAMA PERSIS dengan 006.
--   * Audit pemohon memakai aktor p_user::text, aktor_jenis 'pemohon'.
--   * TIDAK deploy Edge Function / tidak mengubah konfigurasi produksi.
-- ============================================================================

begin;

-- --------------------------------------------------------------------------
-- A. Tabel kepemilikan tiket oleh akun warga
-- --------------------------------------------------------------------------
create table if not exists public.consultation_ticket_owners (
  ticket_id  uuid primary key references public.consultation_tickets (id) on delete cascade,
  user_id    uuid not null references auth.users (id) on delete cascade,
  linked_via text not null default 'kredensial'
             check (linked_via in ('pembuatan', 'kredensial')),
  linked_at  timestamptz not null default now()
);

create index if not exists consultation_ticket_owners_user_idx
  on public.consultation_ticket_owners (user_id, linked_at desc, ticket_id);

alter table public.consultation_ticket_owners enable row level security;

revoke all on public.consultation_ticket_owners from public, anon, authenticated;
grant select, insert, update, delete on public.consultation_ticket_owners to service_role;

-- --------------------------------------------------------------------------
-- B. RPC akun warga (service_role saja)
-- --------------------------------------------------------------------------

-- B1) Daftar tiket milik akun.
create or replace function public.consultation_svc_akun_daftar_tiket(
  p_user uuid
) returns json language plpgsql as $$
declare
  v_tiket json;
begin
  if p_user is null then
    raise exception 'Akun tidak valid';
  end if;

  select coalesce(json_agg(json_build_object(
      'id', t.id,
      'nomor_tiket', t.nomor_tiket,
      'judul', t.judul,
      'status', t.status,
      'created_at', t.created_at,
      'updated_at', t.updated_at,
      'linked_via', o.linked_via,
      'linked_at', o.linked_at,
      'publikasi', (
        select json_build_object(
          'published', p.published,
          'persetujuan_pemohon', p.persetujuan_pemohon,
          'disetujui_reviewer', p.disetujui_reviewer,
          'disetujui_admin', p.disetujui_admin,
          'dicabut', p.dicabut)
          from public.consultation_publications p
         where p.ticket_id = t.id)
    ) order by o.linked_at desc, t.created_at desc, t.id), '[]'::json)
    into v_tiket
    from public.consultation_ticket_owners o
    join public.consultation_tickets t on t.id = o.ticket_id
   where o.user_id = p_user;

  return json_build_object('tiket', v_tiket);
end $$;

-- B2) Tautkan tiket ke akun. Tiket lama HANYA dengan kredensial valid.
--     Idempotent untuk pemilik yang sama; tiket milik akun lain ditolak.
create or replace function public.consultation_svc_akun_tautkan_tiket(
  p_user uuid,
  p_nomor text,
  p_secret_hash text,
  p_linked_via text default 'kredensial'
) returns json language plpgsql as $$
declare
  v_ticket public.consultation_tickets;
  v_owner public.consultation_ticket_owners;
  v_via text := lower(btrim(coalesce(p_linked_via, 'kredensial')));
  v_baru boolean := false;
begin
  if p_user is null then
    raise exception 'Akun tidak valid';
  end if;
  if v_via not in ('pembuatan', 'kredensial') then
    raise exception 'Sumber tautan tidak valid';
  end if;

  select t.* into v_ticket
    from public.consultation_tickets t
    join public.consultation_access_credentials c on c.ticket_id = t.id
   where t.nomor_tiket = upper(btrim(p_nomor))
     and c.secret_hash = lower(btrim(p_secret_hash))
     and c.dicabut_at is null;
  if v_ticket.id is null then
    raise exception 'Kredensial tiket tidak valid';
  end if;

  select * into v_owner
    from public.consultation_ticket_owners o
   where o.ticket_id = v_ticket.id
   for update;

  if v_owner.ticket_id is not null then
    if v_owner.user_id = p_user then
      return json_build_object(
        'ticket_id', v_owner.ticket_id,
        'nomor_tiket', v_ticket.nomor_tiket,
        'linked_via', v_owner.linked_via,
        'linked_at', v_owner.linked_at,
        'sudah_tertaut', true);
    end if;
    raise exception 'Tiket sudah tertaut ke akun lain';
  end if;

  insert into public.consultation_ticket_owners (ticket_id, user_id, linked_via)
  values (v_ticket.id, p_user, v_via)
  on conflict (ticket_id) do nothing
  returning * into v_owner;

  if v_owner.ticket_id is not null then
    v_baru := true;
    insert into public.consultation_audit_logs (aktor, aktor_jenis, aksi, ticket_id, detail)
    values (p_user::text, 'pemohon', 'tiket_ditautkan', v_ticket.id,
            json_build_object('linked_via', v_owner.linked_via));
  else
    select * into v_owner
      from public.consultation_ticket_owners o
     where o.ticket_id = v_ticket.id;
    if v_owner.user_id is distinct from p_user then
      raise exception 'Tiket sudah tertaut ke akun lain';
    end if;
  end if;

  return json_build_object(
    'ticket_id', v_ticket.id,
    'nomor_tiket', v_ticket.nomor_tiket,
    'linked_via', v_owner.linked_via,
    'linked_at', v_owner.linked_at,
    'sudah_tertaut', not v_baru);
end $$;

-- B3) Detail tiket milik akun (bentuk respons + predikat visibilitas 006).
create or replace function public.consultation_svc_akun_detail_tiket(
  p_user uuid,
  p_tiket uuid
) returns json language plpgsql as $$
declare
  v_ticket public.consultation_tickets;
  v_cred uuid;
begin
  if p_user is null then
    raise exception 'Akun tidak valid';
  end if;

  select t.* into v_ticket
    from public.consultation_tickets t
    join public.consultation_ticket_owners o on o.ticket_id = t.id
   where t.id = p_tiket
     and o.user_id = p_user;
  if v_ticket.id is null then
    raise exception 'Tiket tidak ditemukan';
  end if;

  select c.id into v_cred
    from public.consultation_access_credentials c
   where c.ticket_id = v_ticket.id;
  if v_cred is not null then
    update public.consultation_access_credentials
       set terakhir_akses_at = now()
     where id = v_cred;
  end if;

  return json_build_object(
    'ticket', json_build_object(
      'id', v_ticket.id, 'nomor_tiket', v_ticket.nomor_tiket,
      'judul', v_ticket.judul, 'isi_pertanyaan', v_ticket.isi_pertanyaan,
      'status', v_ticket.status, 'sla_deadline', v_ticket.sla_deadline,
      'created_at', v_ticket.created_at, 'updated_at', v_ticket.updated_at
    ),
    'kontak', (select json_build_object(
        'nama', c.nama, 'whatsapp', c.whatsapp, 'email', c.email,
        'persetujuan_publikasi', coalesce((
          select p.persetujuan_pemohon from public.consultation_publications p
           where p.ticket_id = v_ticket.id
        ), false))
      from public.consultation_requester_contacts c
      where c.ticket_id = v_ticket.id),
    'pesan', coalesce((
      select json_agg(json_build_object(
        'id', m.id, 'pengirim_jenis', m.pengirim_jenis,
        'jenis_pesan', m.jenis_pesan, 'isi', m.isi, 'created_at', m.created_at
      ) order by m.created_at, m.id)
      from public.consultation_messages m
      where m.ticket_id = v_ticket.id
        and (
          (m.jenis_pesan <> 'jawaban_konsultan' and m.terlihat_pemohon)
          or (
            m.jenis_pesan = 'jawaban_konsultan'
            and m.id = (
              select ma.id from public.consultation_messages ma
               where ma.ticket_id = v_ticket.id
                 and ma.jenis_pesan = 'jawaban_konsultan'
               order by ma.created_at desc, ma.id desc limit 1
            )
            and (
              select r.keputusan from public.consultation_reviews r
               where r.message_id = m.id and r.ticket_id = m.ticket_id
               order by r.reviewed_at desc, r.id desc limit 1
            ) = 'disetujui'
          )
        )
    ), '[]'::json),
    'lampiran', coalesce((
      select json_agg(json_build_object(
        'id', a.id, 'message_id', a.message_id, 'nama_file', a.nama_file,
        'mime', a.mime, 'size_bytes', a.size_bytes, 'created_at', a.created_at
      ) order by a.created_at, a.id)
      from public.consultation_attachments a
      where a.ticket_id = v_ticket.id
        and (
          a.diunggah_oleh = 'pemohon'
          or exists (
            select 1 from public.consultation_messages m
             where m.id = a.message_id and m.ticket_id = a.ticket_id
               and (
                 (m.jenis_pesan <> 'jawaban_konsultan' and m.terlihat_pemohon)
                 or (
                   m.jenis_pesan = 'jawaban_konsultan'
                   and m.id = (
                     select ma.id from public.consultation_messages ma
                      where ma.ticket_id = v_ticket.id
                        and ma.jenis_pesan = 'jawaban_konsultan'
                      order by ma.created_at desc, ma.id desc limit 1
                   )
                   and (
                     select r.keputusan from public.consultation_reviews r
                      where r.message_id = m.id and r.ticket_id = m.ticket_id
                      order by r.reviewed_at desc, r.id desc limit 1
                   ) = 'disetujui'
                 )
               )
          )
        )
    ), '[]'::json),
    'publikasi', (select json_build_object(
        'published', p.published,
        'persetujuan_pemohon', p.persetujuan_pemohon,
        'disetujui_reviewer', p.disetujui_reviewer,
        'disetujui_admin', p.disetujui_admin,
        'dicabut', p.dicabut)
      from public.consultation_publications p where p.ticket_id = v_ticket.id)
  );
end $$;

-- B4) Pesan lanjutan pemohon dari akun (hanya tiket terbuka milik akun).
create or replace function public.consultation_svc_akun_pesan(
  p_user uuid,
  p_tiket uuid,
  p_isi text
) returns json language plpgsql as $$
declare
  v_ticket public.consultation_tickets;
  v_msg public.consultation_messages;
  v_isi text := btrim(coalesce(p_isi, ''));
begin
  if p_user is null then
    raise exception 'Akun tidak valid';
  end if;
  if v_isi = '' then
    raise exception 'Isi pesan wajib diisi';
  end if;
  if char_length(v_isi) > 10000 then
    raise exception 'Pesan maksimal 10000 karakter';
  end if;

  select t.* into v_ticket
    from public.consultation_tickets t
    join public.consultation_ticket_owners o on o.ticket_id = t.id
   where t.id = p_tiket
     and o.user_id = p_user
   for update of t;
  if v_ticket.id is null then
    raise exception 'Tiket tidak ditemukan';
  end if;
  if v_ticket.status in ('selesai', 'ditolak') then
    raise exception 'Tiket sudah ditutup';
  end if;

  insert into public.consultation_messages
    (ticket_id, pengirim_jenis, pengirim_email, jenis_pesan, isi, terlihat_pemohon)
  values (v_ticket.id, 'pemohon', null, 'balasan_pemohon', v_isi, true)
  returning * into v_msg;

  insert into public.consultation_audit_logs (aktor, aktor_jenis, aksi, ticket_id, detail)
  values (p_user::text, 'pemohon', 'pesan_pemohon', v_ticket.id,
          json_build_object('akun_warga', true));
  return json_build_object('id', v_msg.id, 'created_at', v_msg.created_at);
end $$;

-- B5) Persetujuan/pencabutan publikasi oleh pemohon dari akun.
--     Semantik revision-binding SAMA dengan 006.
create or replace function public.consultation_svc_akun_persetujuan(
  p_user uuid,
  p_tiket uuid,
  p_setuju boolean
) returns json language plpgsql as $$
declare
  v_ticket public.consultation_tickets;
  v_setuju boolean := coalesce(p_setuju, false);
  v_publication public.consultation_publications;
begin
  if p_user is null then
    raise exception 'Akun tidak valid';
  end if;

  select t.* into v_ticket
    from public.consultation_tickets t
    join public.consultation_ticket_owners o on o.ticket_id = t.id
   where t.id = p_tiket
     and o.user_id = p_user
   for update of t;
  if v_ticket.id is null then
    raise exception 'Tiket tidak ditemukan';
  end if;

  update public.consultation_requester_contacts
     set persetujuan_publikasi = v_setuju,
         persetujuan_publikasi_at = case when v_setuju then now() else null end
   where ticket_id = v_ticket.id;

  if v_setuju then
    update public.consultation_publications
       set persetujuan_pemohon = true,
           persetujuan_pemohon_at = now(),
           persetujuan_pemohon_revision = content_revision,
           updated_at = now()
     where ticket_id = v_ticket.id and not published
     returning * into v_publication;
  end if;

  insert into public.consultation_audit_logs (aktor, aktor_jenis, aksi, ticket_id, detail)
  values (p_user::text, 'pemohon',
          case when v_setuju then 'persetujuan_publikasi_diberikan'
               else 'persetujuan_publikasi_dicabut' end,
          v_ticket.id,
          json_build_object('setuju', v_setuju,
                            'content_revision', v_publication.content_revision,
                            'akun_warga', true));
  return json_build_object('persetujuan_publikasi', v_setuju);
end $$;

-- B6) Metadata lampiran dari akun. Predikat visibilitas SAMA dengan 006.
create or replace function public.consultation_svc_akun_lampiran_ambil(
  p_user uuid,
  p_tiket uuid,
  p_attachment uuid
) returns json language plpgsql as $$
declare
  v_ticket public.consultation_tickets;
  v_a public.consultation_attachments;
begin
  if p_user is null then
    raise exception 'Akun tidak valid';
  end if;

  select t.* into v_ticket
    from public.consultation_tickets t
    join public.consultation_ticket_owners o on o.ticket_id = t.id
   where t.id = p_tiket
     and o.user_id = p_user;
  if v_ticket.id is null then
    raise exception 'Tiket tidak ditemukan';
  end if;

  select * into v_a from public.consultation_attachments
   where id = p_attachment and ticket_id = v_ticket.id;
  if v_a.id is null then
    raise exception 'Lampiran tidak ditemukan';
  end if;

  if v_a.diunggah_oleh <> 'pemohon' and not exists (
    select 1 from public.consultation_messages m
     where m.id = v_a.message_id and m.ticket_id = v_a.ticket_id
       and (
         (m.jenis_pesan <> 'jawaban_konsultan' and m.terlihat_pemohon)
         or (
           m.jenis_pesan = 'jawaban_konsultan'
           and m.id = (
             select ma.id from public.consultation_messages ma
              where ma.ticket_id = v_ticket.id
                and ma.jenis_pesan = 'jawaban_konsultan'
              order by ma.created_at desc, ma.id desc limit 1
           )
           and (
             select r.keputusan from public.consultation_reviews r
              where r.message_id = m.id and r.ticket_id = m.ticket_id
              order by r.reviewed_at desc, r.id desc limit 1
           ) = 'disetujui'
         )
       )
  ) then
    raise exception 'Lampiran belum dapat dilihat pemohon';
  end if;

  return json_build_object('id', v_a.id, 'storage_path', v_a.storage_path,
                           'nama_file', v_a.nama_file, 'mime', v_a.mime);
end $$;

-- --------------------------------------------------------------------------
-- C. ACL eksplisit: hanya service_role yang boleh mengeksekusi RPC akun.
-- --------------------------------------------------------------------------
revoke all on function
  public.consultation_svc_akun_daftar_tiket(uuid),
  public.consultation_svc_akun_tautkan_tiket(uuid, text, text, text),
  public.consultation_svc_akun_detail_tiket(uuid, uuid),
  public.consultation_svc_akun_pesan(uuid, uuid, text),
  public.consultation_svc_akun_persetujuan(uuid, uuid, boolean),
  public.consultation_svc_akun_lampiran_ambil(uuid, uuid, uuid)
  from public, anon, authenticated;

grant execute on function
  public.consultation_svc_akun_daftar_tiket(uuid),
  public.consultation_svc_akun_tautkan_tiket(uuid, text, text, text),
  public.consultation_svc_akun_detail_tiket(uuid, uuid),
  public.consultation_svc_akun_pesan(uuid, uuid, text),
  public.consultation_svc_akun_persetujuan(uuid, uuid, boolean),
  public.consultation_svc_akun_lampiran_ambil(uuid, uuid, uuid)
  to service_role;

commit;
