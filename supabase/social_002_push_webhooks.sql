-- ============================================================
-- Webhook push MWCNU Pondok Aren
--
-- Dipakai oleh Edge Function `push-notify` (Firebase Cloud Messaging).
-- Jalankan SETELAH `social_001_feed.sql`.
--
-- Rahasia webhook TIDAK disimpan di file ini. Simpan dulu di Supabase
-- Vault (sekali saja), lalu ganti nilainya bila ingin merotasi:
--
--   select vault.create_secret(
--     '<WEBHOOK_SECRET>',
--     'push_webhook_secret',
--     'Header x-webhook-secret untuk Edge Function push-notify'
--   );
--
-- Untuk merotasi:
--
--   select vault.update_secret(
--     (select id from vault.secrets where name = 'push_webhook_secret'),
--     '<WEBHOOK_SECRET_BARU>'
--   );
--
-- Setelah itu samakan juga rahasia Edge Function:
--   supabase secrets set WEBHOOK_SECRET="<WEBHOOK_SECRET_BARU>"
--   supabase functions deploy push-notify --no-verify-jwt
-- ============================================================

create extension if not exists pg_net with schema extensions;

create or replace function public.push_notify_hook()
returns trigger
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  rahasia text;
begin
  select ds.decrypted_secret into rahasia
  from vault.decrypted_secrets ds
  where ds.name = 'push_webhook_secret'
  limit 1;

  if rahasia is null or rahasia = '' then
    return NEW;
  end if;

  perform net.http_post(
    url := 'https://wvfcifqolohfipvepxss.supabase.co/functions/v1/push-notify',
    body := jsonb_build_object(
      'type', TG_OP,
      'table', TG_TABLE_NAME,
      'schema', TG_TABLE_SCHEMA,
      'record', to_jsonb(NEW),
      'old_record', to_jsonb(OLD)
    ),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-webhook-secret', rahasia
    ),
    timeout_milliseconds := 5000
  );

  return NEW;
end;
$fn$;

revoke all on function public.push_notify_hook() from public;
grant execute on function public.push_notify_hook() to postgres;

drop trigger if exists push_posts on public.posts;
drop trigger if exists push_comments on public.post_comments;
drop trigger if exists push_likes on public.post_likes;
drop trigger if exists push_kabar on public.content_items;

create trigger push_posts
after insert on public.posts
for each row execute function public.push_notify_hook();

create trigger push_comments
after insert on public.post_comments
for each row execute function public.push_notify_hook();

create trigger push_likes
after insert on public.post_likes
for each row execute function public.push_notify_hook();

create trigger push_kabar
after insert on public.content_items
for each row execute function public.push_notify_hook();

-- Periksa hasilnya:
--   select tgname, tgrelid::regclass as tabel, tgenabled
--   from pg_trigger
--   where tgname in ('push_posts','push_comments','push_likes','push_kabar');
--
-- Bila pengiriman gagal, periksa respons pg_net:
--   select id, status_code, left(content, 300), error_msg, created
--   from net._http_response
--   order by id desc limit 5;
