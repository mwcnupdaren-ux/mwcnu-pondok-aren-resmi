-- Absensi KTA per kegiatan.
-- Jalankan setelah supabase/schema.sql dan supabase-profiles.sql.
-- Akses hanya untuk Super Admin dan Pengurus; RLS profil tetap membatasi
-- Pengurus pada anggota di wilayah PRNU yang menjadi kewenangannya.

create table if not exists public.kta_attendance_events (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (length(btrim(name)) between 2 and 160),
  event_date  date not null,
  location    text not null default '' check (length(location) <= 200),
  status      text not null default 'open' check (status in ('open', 'closed')),
  created_by  text not null default lower(coalesce(auth.jwt() ->> 'email', '')),
  created_at  timestamptz not null default now(),
  constraint kta_attendance_events_creator_chk check (created_by <> '')
);

create table if not exists public.kta_attendance_records (
  id          uuid primary key default gen_random_uuid(),
  event_id    uuid not null references public.kta_attendance_events(id) on delete cascade,
  profile_id  uuid not null references public.profiles(id) on delete cascade,
  checked_at  timestamptz not null default now(),
  checked_by  text not null default lower(coalesce(auth.jwt() ->> 'email', '')),
  constraint kta_attendance_records_once unique (event_id, profile_id),
  constraint kta_attendance_records_checker_chk check (checked_by <> '')
);

create index if not exists kta_attendance_records_event_time_idx
  on public.kta_attendance_records (event_id, checked_at desc);

alter table public.kta_attendance_events enable row level security;
alter table public.kta_attendance_records enable row level security;

revoke all on public.kta_attendance_events, public.kta_attendance_records
  from anon, authenticated;

grant select on public.kta_attendance_events to authenticated;
grant insert (name, event_date, location) on public.kta_attendance_events to authenticated;
grant update (status) on public.kta_attendance_events to authenticated;
grant select on public.kta_attendance_records to authenticated;
grant insert (event_id, profile_id) on public.kta_attendance_records to authenticated;

drop policy if exists kta_attendance_events_read on public.kta_attendance_events;
create policy kta_attendance_events_read
  on public.kta_attendance_events for select to authenticated
  using ((select public.is_profile_manager()));

drop policy if exists kta_attendance_events_create on public.kta_attendance_events;
create policy kta_attendance_events_create
  on public.kta_attendance_events for insert to authenticated
  with check (
    (select public.is_profile_manager())
    and created_by = lower(coalesce(auth.jwt() ->> 'email', ''))
    and status = 'open'
  );

-- Events may only transition from open to closed; no reopening or deletion.
drop policy if exists kta_attendance_events_close on public.kta_attendance_events;
create policy kta_attendance_events_close
  on public.kta_attendance_events for update to authenticated
  using ((select public.is_profile_manager()) and status = 'open')
  with check ((select public.is_profile_manager()) and status = 'closed');

drop policy if exists kta_attendance_records_read on public.kta_attendance_records;
create policy kta_attendance_records_read
  on public.kta_attendance_records for select to authenticated
  using (
    (select public.is_profile_manager())
    and (select public.verifies(profile_id))
  );

drop policy if exists kta_attendance_records_checkin on public.kta_attendance_records;
create policy kta_attendance_records_checkin
  on public.kta_attendance_records for insert to authenticated
  with check (
    (select public.is_profile_manager())
    and checked_by = lower(coalesce(auth.jwt() ->> 'email', ''))
    and exists (
      select 1 from public.kta_attendance_events e
      where e.id = event_id and e.status = 'open'
    )
    and exists (
      select 1 from public.profiles p
      where p.id = profile_id
        and p.status = 'verified'
        and p.nia is not null
        and (select public.verifies(p.id))
    )
  );

comment on table public.kta_attendance_events is
  'Daftar kegiatan untuk absensi anggota menggunakan QR KTA.';
comment on table public.kta_attendance_records is
  'Catatan check-in KTA; satu anggota hanya dapat hadir satu kali per kegiatan.';
