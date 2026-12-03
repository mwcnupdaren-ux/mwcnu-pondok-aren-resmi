-- Fix issue_nia 42702: avoid reusing `n` as both PL/pgSQL variable and column.
-- This preserves the existing SECURITY DEFINER, authorization checks, and grants.
create or replace function public.issue_nia(p_id uuid)
returns text
language plpgsql security definer set search_path = public
as $$
declare
  r record; sc text; v_seq_no integer; body text; digits text;
begin
  if not (public.is_admin() or public.verifies(p_id) or auth.role() = 'service_role') then
    raise exception 'Hanya pengurus wilayah yang dapat menerbitkan NIA';
  end if;

  select * into r from public.profiles where id = p_id for update;
  if not found then raise exception 'Profil tidak ditemukan'; end if;
  if r.nia is not null then return r.nia; end if;
  if r.status <> 'verified' then raise exception 'Profil belum diverifikasi pengurus'; end if;

  sc := public.profile_prnu(r.tingkat, r.ranting);
  if sc is null then raise exception 'Ranting anggota tidak valid'; end if;
  sc := sc || '-' || to_char(coalesce(r.issued_at, now()), 'YY');

  insert into public.nia_seq as seq(scope, n) values (sc, 1)
    on conflict (scope) do update set n = seq.n + 1
    returning seq.n into v_seq_no;

  body := sc || '-' || lpad(v_seq_no::text, 6, '0');
  digits := replace(body, '-', '');

  update public.profiles
     set nia = 'MWC-' || body || '-' || public.nia_check(digits),
         issued_at = coalesce(issued_at, now())
   where id = p_id
   returning nia into body;

  return body;
end;
$$;

revoke all on function public.issue_nia(uuid) from public, anon, authenticated;
