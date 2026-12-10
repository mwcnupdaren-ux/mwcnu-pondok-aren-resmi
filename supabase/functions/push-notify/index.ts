// Supabase Edge Function: push-notify
// Mengirim notifikasi Firebase Cloud Messaging (FCM HTTP v1) saat ada
// postingan, komentar, atau suka baru di linimasa jamaah.
//
// Fungsi ini dipanggil oleh Database Webhook Supabase, bukan oleh aplikasi.
// Rahasia yang diperlukan (atur lewat `supabase secrets set`):
//   WEBHOOK_SECRET          — samakan dengan header x-webhook-secret di webhook
//   FCM_PROJECT_ID          — ID proyek Firebase
//   FCM_CLIENT_EMAIL        — client_email dari service account Firebase
//   FCM_PRIVATE_KEY         — private_key dari service account Firebase
//   FCM_TOPIC               — opsional, topik cadangan (bawaan: semua)
//
// SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY disediakan otomatis oleh Supabase.
//
// Deploy:
//   supabase functions deploy push-notify --no-verify-jwt
//
// Catatan: jangan pernah menaruh service account di aplikasi Android.

// @ts-nocheck

const JSON_HEADERS = { 'Content-Type': 'application/json' };

type WebhookBody = {
  type?: string;
  table?: string;
  schema?: string;
  record?: Record<string, any>;
  old_record?: Record<string, any>;
};

function reply(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: JSON_HEADERS });
}

function b64url(bytes: Uint8Array | string): string {
  const raw = typeof bytes === 'string' ? new TextEncoder().encode(bytes) : bytes;
  let bin = '';
  for (let i = 0; i < raw.length; i++) bin += String.fromCharCode(raw[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function pemToDer(pem: string): Uint8Array {
  const clean = String(pem || '')
    .replace(/\\n/g, '\n')
    .replace(/-----BEGIN PRIVATE KEY-----/g, '')
    .replace(/-----END PRIVATE KEY-----/g, '')
    .replace(/\s+/g, '');
  const bin = atob(clean);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

let cachedAccess: { token: string; exp: number } | null = null;

async function fcmAccessToken(): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  if (cachedAccess && cachedAccess.exp - 60 > now) return cachedAccess.token;

  const project = Deno.env.get('FCM_PROJECT_ID') || '';
  const email = Deno.env.get('FCM_CLIENT_EMAIL') || '';
  const key = Deno.env.get('FCM_PRIVATE_KEY') || '';
  if (!project || !email || !key) throw new Error('Kredensial FCM belum diatur');

  const header = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = b64url(JSON.stringify({
    iss: email,
    scope: 'https://www.googleapis.com/auth/firebase.messaging',
    aud: 'https://oauth2.googleapis.com/token',
    iat: now,
    exp: now + 3600,
  }));

  const der = pemToDer(key);
  const cryptoKey = await crypto.subtle.importKey(
    'pkcs8',
    der,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = new Uint8Array(await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    cryptoKey,
    new TextEncoder().encode(header + '.' + claim),
  ));
  const assertion = header + '.' + claim + '.' + b64url(sig);

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error('Gagal mengambil token FCM: ' + text.slice(0, 300));
  }
  const data = await res.json();
  cachedAccess = {
    token: data.access_token,
    exp: now + Number(data.expires_in || 3600),
  };
  return cachedAccess.token;
}

async function sb(path: string): Promise<any[]> {
  const base = Deno.env.get('SUPABASE_URL') || '';
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
  if (!base || !key) throw new Error('Kredensial Supabase tidak tersedia');
  const res = await fetch(base + '/rest/v1/' + path, {
    headers: { apikey: key, Authorization: 'Bearer ' + key },
  });
  if (!res.ok) return [];
  const data = await res.json();
  return Array.isArray(data) ? data : [];
}

async function namaUser(id: string): Promise<string> {
  if (!id) return 'Jamaah';
  const rows = await sb('profiles?select=nama&id=eq.' + encodeURIComponent(id));
  const nama = rows.length ? String(rows[0].nama || '').trim() : '';
  return nama || 'Jamaah';
}

function potong(text: string, max = 120): string {
  const s = String(text || '').replace(/\s+/g, ' ').trim();
  return s.length > max ? s.slice(0, max - 1) + '…' : s;
}

function judulUntuk(type: string, nama: string): string {
  if (type === 'komentar') return nama + ' mengomentari postingan Anda';
  if (type === 'suka') return nama + ' menyukai postingan Anda';
  return nama + ' menulis di linimasa';
}

async function kirimSatu(token: string, pesan: Record<string, any>) {
  const project = Deno.env.get('FCM_PROJECT_ID') || '';
  const access = await fcmAccessToken();
  const res = await fetch(
    'https://fcm.googleapis.com/v1/projects/' + project + '/messages:send',
    {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + access,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ message: { token, ...pesan } }),
    },
  );
  return { ok: res.ok, status: res.status, text: res.ok ? '' : await res.text() };
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return reply(405, { error: 'Gunakan POST' });

  const secret = Deno.env.get('WEBHOOK_SECRET') || '';
  if (!secret) return reply(500, { error: 'WEBHOOK_SECRET belum diatur' });
  if (req.headers.get('x-webhook-secret') !== secret) {
    return reply(401, { error: 'Rahasia webhook tidak cocok' });
  }

  let body: WebhookBody & Record<string, any>;
  try {
    body = await req.json();
  } catch (_) {
    return reply(400, { error: 'Isi permintaan bukan JSON' });
  }

  // Pesan uji manual: { "type": "tes", "title": "...", "body": "..." }
  let type = String(body.type || '');
  let table = String(body.table || '');
  let record = body.record || {};
  let judul = String(body.title || '');
  let isi = String(body.body || '');
  let actor = '';
  let url = String(body.url || '/beranda');
  let audience: 'all' | 'others' = body.audience === 'all' ? 'all' : 'others';

  if (table === 'posts' && (type === 'INSERT' || !type)) {
    type = 'post';
    actor = String(record.author_id || '');
    judul = judul || (await namaUser(actor)) + ' menulis di linimasa';
    isi = isi || (record.body ? potong(record.body) : 'Membagikan foto baru di linimasa jamaah.');
    url = '/linimasa';
  } else if (table === 'post_comments' && (type === 'INSERT' || !type)) {
    type = 'komentar';
    actor = String(record.author_id || '');
    const posts = await sb('posts?select=author_id,body&id=eq.' +
      encodeURIComponent(String(record.post_id || '')));
    if (!posts.length) return reply(200, { skipped: 'postingan tidak ditemukan' });
    const pemilik = String(posts[0].author_id || '');
    if (pemilik === actor) return reply(200, { skipped: 'komentar sendiri' });
    record = { ...record, _pemilik: pemilik };
    judul = judul || (await namaUser(actor)) + ' mengomentari postingan Anda';
    isi = isi || (record.body ? potong(record.body) : 'Ada komentar baru pada postingan Anda.');
    url = '/linimasa';
  } else if (table === 'post_likes' && (type === 'INSERT' || !type)) {
    type = 'suka';
    actor = String(record.user_id || '');
    const posts = await sb('posts?select=author_id,body&id=eq.' +
      encodeURIComponent(String(record.post_id || '')));
    if (!posts.length) return reply(200, { skipped: 'postingan tidak ditemukan' });
    const pemilik = String(posts[0].author_id || '');
    if (pemilik === actor) return reply(200, { skipped: 'suka sendiri' });
    record = { ...record, _pemilik: pemilik };
    judul = judul || (await namaUser(actor)) + ' menyukai postingan Anda';
    isi = isi || 'Postingan Anda disukai oleh jamaah lain.';
    url = '/linimasa';
  } else if (table === 'content_items' && (type === 'INSERT' || !type)) {
    const d = record.data && typeof record.data === 'object' ? record.data : {};
    if (record.type !== 'berita' || record.published === false) {
      return reply(200, { skipped: 'bukan berita terbit' });
    }
    const slug = String(d.slug || '').replace(/[^A-Za-z0-9_-]/g, '');
    type = 'berita';
    judul = 'Kabar terbaru: ' + String(d.judul || 'MWCNU Pondok Aren');
    isi = potong(String(d.ringkasan || d.isi || 'Kabar baru dari MWCNU Pondok Aren.').replace(/<[^>]*>/g, ' '));
    url = slug ? '/berita/' + slug : '/berita';
  } else if (type === 'tes') {
    judul = judul || 'Uji notifikasi MWCNU';
    isi = isi || 'Notifikasi push berhasil terhubung.';
    audience = 'all';
  } else {
    return reply(200, { skipped: 'jenis tidak ditangani' });
  }

  if (!judul || !isi) return reply(400, { error: 'Judul atau isi kosong' });

  const kanal = type === 'post' ? 'linimasa' : (type === 'berita' ? 'kabar' : 'aktivitas');
  const prefsKey = type === 'post' ? 'post' : (type === 'berita' ? 'berita' : (type === 'komentar' ? 'komentar' : 'suka'));

  // Ambil token yang masih berlaku. Untuk aktivitas, kirim hanya ke
  // pemilik postingan; untuk postingan baru, ke semua kecuali penulis.
  let query = 'push_tokens?select=token,user_id,prefs';
  if (type !== 'post' && record._pemilik) {
    query += '&user_id=eq.' + encodeURIComponent(String(record._pemilik));
  }
  const tokens = (await sb(query)).filter((row) => {
    const uid = String(row.user_id || '');
    if (actor && uid === actor) return false;
    const prefs = row.prefs && typeof row.prefs === 'object' ? row.prefs : {};
    return prefs[prefsKey] !== false;
  });

  if (!tokens.length) return reply(200, { sent: 0, failed: 0 });

  const data: Record<string, string> = { type, url, channel: kanal };
  if (record.id) data.id = String(record.id);
  if (record.post_id) data.post_id = String(record.post_id);

  let sent = 0;
  let failed = 0;
  let hapus: string[] = [];

  for (let i = 0; i < tokens.length; i += 8) {
    const gelombang = tokens.slice(i, i + 8);
    const hasil = await Promise.all(gelombang.map((row) => kirimSatu(String(row.token), {
      notification: { title: judul, body: isi },
      data,
      android: {
        priority: 'HIGH',
        notification: { channel_id: kanal, color: '#168250', icon: 'ic_stat_mwc' },
      },
    }).then((r) => ({ ...r, token: String(row.token) })).catch(() => ({
      ok: false, status: 0, token: String(row.token), text: '',
    }))));

    hasil.forEach((r) => {
      if (r.ok) sent++;
      else {
        failed++;
        // Token yang sudah tidak terdaftar dibersihkan agar tidak dicoba terus.
        if (r.status === 404 || /UNREGISTERED|NOT_FOUND|INVALID_ARGUMENT/i.test(r.text || '')) {
          hapus.push(r.token);
        }
      }
    });
  }

  if (hapus.length) {
    const base = Deno.env.get('SUPABASE_URL') || '';
    const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';
    const list = hapus
      .map((t) => t.replace(/[^A-Za-z0-9:_-]/g, ''))
      .filter(Boolean);
    if (list.length) {
      await fetch(base + '/rest/v1/push_tokens?token=in.(' + list.join(',') + ')', {
        method: 'DELETE',
        headers: { apikey: key, Authorization: 'Bearer ' + key },
      }).catch(() => {});
    }
  }

  return reply(200, { sent, failed, cleaned: hapus.length });
});
