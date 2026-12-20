-- ============================================================================
-- Rollback 009_pendaftaran_layanan — transaksional, hanya objek yang dibuat 009.
-- Catatan: baris audit di consultation_audit_logs TIDAK dihapus (jejak audit).
-- ============================================================================
begin;

drop function if exists public.consultation_svc_minta_ambulans(
  text, text, text, text, text, boolean, text, text);
drop function if exists public.consultation_svc_daftar_majelis(
  text, text, text, text, text, text, text, text, text, text, text,
  integer, text, boolean, text, text);

drop trigger if exists trg_ambulance_requests_touch on public.ambulance_requests;
drop trigger if exists trg_majelis_registrations_touch on public.majelis_registrations;
drop table if exists public.ambulance_requests;
drop table if exists public.majelis_registrations;

do $$
declare
  v_n integer;
  v_sig text;
  v_sigs text[] := array[
    'public.consultation_svc_daftar_majelis(text,text,text,text,text,text,text,text,text,text,text,integer,text,boolean,text,text)',
    'public.consultation_svc_minta_ambulans(text,text,text,text,text,boolean,text,text)'
  ];
begin
  if to_regclass('public.majelis_registrations') is not null
     or to_regclass('public.ambulance_requests') is not null then
    raise exception 'Rollback 009 gagal: tabel pendaftaran layanan masih ada';
  end if;
  foreach v_sig in array v_sigs loop
    if to_regprocedure(v_sig) is not null then
      raise exception 'Rollback 009 gagal: fungsi % masih ada', v_sig;
    end if;
  end loop;

  -- Bukti rollback tidak berlebihan: tabel konsultasi tetap ada.
  select count(*) into v_n
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public'
     and c.relkind = 'r'
     and c.relname in ('consultation_tickets', 'consultation_messages',
                       'consultation_audit_logs');
  if v_n <> 3 then
    raise exception 'Rollback 009 gagal: tabel konsultasi hilang (% dari 3)', v_n;
  end if;

  raise notice 'Rollback 009 OK: tabel & RPC pendaftaran layanan dihapus.';
end $$;

commit;
