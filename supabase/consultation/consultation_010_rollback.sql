-- ============================================================================
-- Rollback 010_inbox_layanan — transaksional, hanya objek yang dibuat 010.
-- Catatan: tabel layanan 009 TIDAK dihapus; hanya kolom arsip & objek inbox
-- yang dibatalkan. Tabel audit layanan_admin_audit (dibuat 010) ikut dihapus.
-- ============================================================================
begin;

drop function if exists public.consultation_svc_layanan_hapus(text, text, uuid);
drop function if exists public.consultation_svc_layanan_arsip(text, text, uuid, boolean);
drop function if exists public.consultation_svc_layanan_status(text, text, uuid, text);
drop function if exists public.consultation_svc_layanan_detail(text, text, uuid);
drop function if exists public.consultation_svc_layanan_daftar(
  text, text, text, text, integer, integer, boolean);
drop function if exists public.consultation_svc_layanan_peran(text);

drop trigger if exists trg_layanan_admin_audit_append on public.layanan_admin_audit;
drop table if exists public.layanan_admin_audit;
drop index if exists public.majelis_registrations_arsip_idx;
drop index if exists public.ambulance_requests_arsip_idx;

alter table if exists public.majelis_registrations
  drop column if exists diarsipkan_oleh,
  drop column if exists diarsipkan_at;
alter table if exists public.ambulance_requests
  drop column if exists diarsipkan_oleh,
  drop column if exists diarsipkan_at;

do $$
declare
  v_n integer;
  v_sig text;
  v_sigs text[] := array[
    'public.consultation_svc_layanan_peran(text)',
    'public.consultation_svc_layanan_daftar(text,text,text,text,integer,integer,boolean)',
    'public.consultation_svc_layanan_detail(text,text,uuid)',
    'public.consultation_svc_layanan_status(text,text,uuid,text)',
    'public.consultation_svc_layanan_arsip(text,text,uuid,boolean)',
    'public.consultation_svc_layanan_hapus(text,text,uuid)'
  ];
begin
  if to_regclass('public.layanan_admin_audit') is not null then
    raise exception 'Rollback 010 gagal: tabel audit inbox layanan masih ada';
  end if;
  foreach v_sig in array v_sigs loop
    if to_regprocedure(v_sig) is not null then
      raise exception 'Rollback 010 gagal: fungsi % masih ada', v_sig;
    end if;
  end loop;

  select count(*) into v_n
    from information_schema.columns
   where table_schema = 'public'
     and table_name in ('majelis_registrations', 'ambulance_requests')
     and column_name in ('diarsipkan_at', 'diarsipkan_oleh');
  if v_n <> 0 then
    raise exception 'Rollback 010 gagal: kolom arsip masih ada (% kolom)', v_n;
  end if;

  -- Bukti rollback tidak berlebihan: tabel layanan 009 tetap ada (bila sudah terpasang).
  select count(*) into v_n
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
   where n.nspname = 'public'
     and c.relkind = 'r'
     and c.relname in ('consultation_tickets', 'consultation_messages',
                       'consultation_audit_logs');
  if v_n <> 3 then
    raise exception 'Rollback 010 gagal: tabel konsultasi inti hilang (% dari 3)', v_n;
  end if;

  raise notice 'Rollback 010 OK: objek inbox layanan dibatalkan; tabel layanan tetap ada.';
end $$;

commit;
