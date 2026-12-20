-- ============================================================================
-- Rollback 008_akun_warga — transaksional, hanya objek yang dibuat 008.
-- Tidak menyentuh tiket, kredensial, pesan, audit, atau objek 001–007.
-- ============================================================================
begin;

drop function if exists public.consultation_svc_akun_lampiran_ambil(uuid, uuid, uuid);
drop function if exists public.consultation_svc_akun_persetujuan(uuid, uuid, boolean);
drop function if exists public.consultation_svc_akun_pesan(uuid, uuid, text);
drop function if exists public.consultation_svc_akun_detail_tiket(uuid, uuid);
drop function if exists public.consultation_svc_akun_tautkan_tiket(uuid, text, text, text);
drop function if exists public.consultation_svc_akun_daftar_tiket(uuid);

drop table if exists public.consultation_ticket_owners;

do $$
declare
  v_n integer;
  v_sig text;
  v_sigs text[] := array[
    'public.consultation_svc_akun_daftar_tiket(uuid)',
    'public.consultation_svc_akun_tautkan_tiket(uuid,text,text,text)',
    'public.consultation_svc_akun_detail_tiket(uuid,uuid)',
    'public.consultation_svc_akun_pesan(uuid,uuid,text)',
    'public.consultation_svc_akun_persetujuan(uuid,uuid,boolean)',
    'public.consultation_svc_akun_lampiran_ambil(uuid,uuid,uuid)'
  ];
begin
  if to_regclass('public.consultation_ticket_owners') is not null then
    raise exception 'Rollback 008 gagal: tabel consultation_ticket_owners masih ada';
  end if;
  foreach v_sig in array v_sigs loop
    if to_regprocedure(v_sig) is not null then
      raise exception 'Rollback 008 gagal: fungsi % masih ada', v_sig;
    end if;
  end loop;

  -- Bukti rollback tidak berlebihan: tabel inti konsultasi tetap ada.
  select count(*) into v_n
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public'
     and c.relkind = 'r'
     and c.relname in ('consultation_tickets', 'consultation_messages',
                       'consultation_access_credentials', 'consultation_audit_logs');
  if v_n <> 4 then
    raise exception 'Rollback 008 gagal: tabel inti konsultasi hilang (% dari 4)', v_n;
  end if;

  raise notice 'Rollback 008 OK: tabel & 6 RPC akun warga dihapus.';
end $$;

commit;
