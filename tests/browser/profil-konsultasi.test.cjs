/* Uji profil: riwayat tiket konsultasi, penanda jawaban baru terbit,
   notifikasi browser, dan buka tiket akun tanpa kode akses. */
const { ROOT, createReporter, startServer, launchBrowser, newMockPage, waitFor, sleep } = require('../helpers.cjs');

const rep = createReporter('PROFIL - TIKET KONSULTASI');

const USER_ID = '33333333-3333-4333-8333-333333333333';
const T1 = '11111111-1111-4111-8111-111111111111';
const T2 = '22222222-2222-4222-8222-222222222222';
const SESSION = {
  access_token: 'token-warga-uji',
  refresh_token: 'refresh-warga-uji',
  user: { id: USER_ID, email: 'warga.uji@example.com', email_confirmed_at: '2026-01-02T00:00:00Z' }
};
const PROFILE = {
  nama: 'Warga Uji',
  email: 'warga.uji@example.com',
  hp: '081234567890',
  status: 'pending',
  nia: null,
  created_at: '2026-01-02T00:00:00Z'
};

(async () => {
  const { server, base } = await startServer(ROOT);
  const browser = await launchBrowser();
  try {
    const tickets = [
      {
        id: T1, nomor_tiket: 'KON-000001-ABC', judul: 'Uji Tiket Satu', status: 'menunggu_review',
        created_at: '2026-01-03T08:00:00Z', updated_at: '2026-01-04T08:00:00Z', linked_via: 'kredensial',
        publikasi: { published: false, persetujuan_pemohon: false, disetujui_reviewer: false, disetujui_admin: false, dicabut: false }
      },
      {
        id: T2, nomor_tiket: 'KON-000002-DEF', judul: 'Uji Tiket Dua', status: 'terjawab',
        created_at: '2026-01-05T08:00:00Z', updated_at: '2026-01-06T08:00:00Z', linked_via: 'kredensial',
        publikasi: null
      }
    ];
    const accountCalls = [];
    const mock = {
      consultationAccount(payload, req) {
        accountCalls.push({ payload, auth: req.headers().authorization || '' });
        if (payload.action === 'list') return { ok: true, data: { tiket: tickets } };
        if (payload.action === 'view') {
          const t = tickets.find((x) => x.id === payload.ticket);
          if (!t) return { __status: 404, body: { ok: false, message: 'Tiket tidak ditemukan' } };
          return {
            ok: true,
            data: {
              ticket: {
                id: t.id, nomor_tiket: t.nomor_tiket, judul: t.judul, isi_pertanyaan: 'Pertanyaan uji',
                status: t.status, sla_deadline: null, created_at: t.created_at, updated_at: t.updated_at
              },
              kontak: { nama: 'Warga Uji', whatsapp: '', email: 'warga.uji@example.com', persetujuan_publikasi: true },
              pesan: t.id === T1 ? [{
                id: '44444444-4444-4444-8444-444444444444', pengirim_jenis: 'konsultan',
                jenis_pesan: 'jawaban_konsultan', isi: 'Jawaban uji yang sudah terbit.', created_at: t.updated_at
              }] : [],
              lampiran: [],
              publikasi: t.publikasi
            }
          };
        }
        return { __status: 400, body: { ok: false, message: 'Aksi tidak dikenal' } };
      }
    };

    const one = await newMockPage(browser, base, mock, { width: 1366, height: 900 });
    const page = one.page;
    await page.evaluateOnNewDocument((uid, sess, prof) => {
      try {
        localStorage.setItem('mwc_auth', JSON.stringify(sess));
        localStorage.setItem('mwc_profile_' + uid, JSON.stringify(prof));
      } catch (e) {}
    }, USER_ID, SESSION, PROFILE);
    await page.evaluateOnNewDocument(() => {
      try { localStorage.removeItem('mwc_test_notif'); } catch (e) {}
      window.__notifs = [];
      function FakeNotification(title, opts) {
        window.__notifs.push({ title: title, opts: opts || {} });
        this.close = function () {};
      }
      Object.defineProperty(FakeNotification, 'permission', {
        get() { try { return localStorage.getItem('mwc_test_notif') || 'default'; } catch (e) { return 'default'; } }
      });
      FakeNotification.requestPermission = function () {
        try { localStorage.setItem('mwc_test_notif', 'granted'); } catch (e) {}
        return Promise.resolve('granted');
      };
      window.Notification = FakeNotification;
    });

    await page.goto(base + '/profil?t=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 30000 });
    const loaded = await waitFor(async () => page.evaluate(() => {
      const list = document.getElementById('pr-kx-list');
      return !!list && list.getAttribute('data-loaded') === '1' && list.querySelectorAll('[data-pr-kx-open]').length === 2;
    }), 12000);
    const initial = await page.evaluate(() => ({
      main: !document.getElementById('pr-main').hidden,
      card: !!document.querySelector('#pr-kx'),
      text: (document.getElementById('pr-kx-list') || {}).textContent || '',
      btnHidden: document.getElementById('pr-kx-notif').hidden,
      btnText: document.getElementById('pr-kx-notif').textContent,
      notifs: window.__notifs.length
    }));
    rep.cek('/profil memuat riwayat tiket konsultasi akun',
      loaded && initial.main && initial.card && /Uji Tiket Satu/.test(initial.text) && /Uji Tiket Dua/.test(initial.text) &&
      /KON-000001-ABC/.test(initial.text) && initial.notifs === 0, JSON.stringify(initial));
    rep.cek('tanpa penanda jawaban baru saat pemantauan pertama',
      initial.text.indexOf('Jawaban baru terbit') === -1, initial.text.slice(0, 200));
    rep.cek('tombol notifikasi tampil saat izin belum diberikan',
      !initial.btnHidden && /Aktifkan notifikasi jawaban/.test(initial.btnText), JSON.stringify(initial));
    const listCall = accountCalls.find((c) => c.payload.action === 'list');
    rep.cek('daftar tiket memakai Bearer sesi (bukan kredensial tiket)',
      !!listCall && listCall.auth === 'Bearer ' + SESSION.access_token && !('secret' in (listCall.payload || {})),
      JSON.stringify(listCall && { auth: listCall.auth, payload: listCall.payload }));

    /* Izinkan notifikasi lewat aksi eksplisit pengguna. */
    await page.click('#pr-kx-notif');
    const granted = await waitFor(async () => page.evaluate(() => {
      const b = document.getElementById('pr-kx-notif');
      return b.hidden === true && localStorage.getItem('mwc_test_notif') === 'granted';
    }), 4000);
    rep.cek('klik tombol meminta izin notifikasi dan menyembunyikan tombol', granted,
      await page.evaluate(() => JSON.stringify({ hidden: document.getElementById('pr-kx-notif').hidden, perm: localStorage.getItem('mwc_test_notif') })));

    /* Server menerbitkan jawaban tiket pertama. */
    tickets[0].publikasi = { published: true, persetujuan_pemohon: true, disetujui_reviewer: true, disetujui_admin: true, dicabut: false };
    tickets[0].updated_at = '2026-01-07T09:00:00Z';
    await page.click('#pr-kx-refresh');
    const marked = await waitFor(async () => page.evaluate(() => {
      const t = (document.getElementById('pr-kx-list') || {}).textContent || '';
      return t.indexOf('Jawaban baru terbit') > -1 && window.__notifs.length === 1;
    }), 6000);
    const afterPublish = await page.evaluate((uid) => {
      let st = {};
      try { st = JSON.parse(localStorage.getItem('mwc_kx_tiket_' + uid) || '{}'); } catch (e) {}
      return {
        text: (document.getElementById('pr-kx-list') || {}).textContent || '',
        notif: window.__notifs[0] || null,
        state: st
      };
    }, USER_ID);
    rep.cek('transisi publikasi menandai jawaban baru terbit',
      marked && /Jawaban baru terbit/.test(afterPublish.text) && /Jawaban terbit/.test(afterPublish.text) &&
      afterPublish.state[T1] && afterPublish.state[T1].baru === true && afterPublish.state[T1].notified === true,
      JSON.stringify({ marked, state: afterPublish.state, text: afterPublish.text.slice(0, 220) }));
    rep.cek('notifikasi browser memakai teks umum tanpa judul atau nomor tiket',
      !!afterPublish.notif && afterPublish.notif.title === 'Jawaban konsultasi terbit' &&
      afterPublish.notif.opts.tag === 'mwc-kx-' + T1 &&
      !/Uji Tiket|KON-000001/.test(JSON.stringify(afterPublish.notif)),
      JSON.stringify(afterPublish.notif));

    /* Muat ulang: penanda tetap ada, notifikasi tidak dikirim ulang. */
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
    const reloaded = await waitFor(async () => page.evaluate(() => {
      const list = document.getElementById('pr-kx-list');
      return !!list && list.getAttribute('data-loaded') === '1' &&
        (list.textContent || '').indexOf('Jawaban baru terbit') > -1;
    }), 10000);
    const onReload = await page.evaluate(() => ({ notifs: window.__notifs.length, text: (document.getElementById('pr-kx-list') || {}).textContent || '' }));
    rep.cek('muat ulang mempertahankan penanda tanpa notifikasi ganda',
      reloaded && onReload.notifs === 0, JSON.stringify({ reloaded, notifs: onReload.notifs }));

    /* Buka tiket dari kartu profil: tanpa kode akses, pindah ke /konsultasi. */
    await page.click('[data-pr-kx-open="' + T1 + '"]');
    const opened = await waitFor(async () => page.evaluate(() => {
      const isi = document.getElementById('kx-isi-tiket');
      const text = isi ? isi.textContent || '' : '';
      return location.pathname === '/konsultasi' && !!isi && !isi.hidden &&
        text.indexOf('Uji Tiket Satu') > -1 && text.indexOf('Jawaban uji yang sudah terbit.') > -1;
    }), 10000);
    const viewCall = accountCalls.filter((c) => c.payload.action === 'view' && c.payload.ticket === T1).slice(-1)[0];
    const openedState = await page.evaluate((uid, tid) => {
      let st = {};
      try { st = JSON.parse(localStorage.getItem('mwc_kx_tiket_' + uid) || '{}'); } catch (e) {}
      const isi = document.getElementById('kx-isi-tiket');
      return {
        path: location.pathname,
        hash: location.hash,
        pending: sessionStorage.getItem('mwc_kx_buka'),
        text: isi ? isi.textContent || '' : '',
        state: st[tid] || null
      };
    }, USER_ID, T1);
    rep.cek('buka tiket dari profil membuka percakapan akun di /konsultasi',
      opened && !!viewCall && openedState.path === '/konsultasi' && openedState.pending === null &&
      /Tiket sudah ditutup|Percakapan/.test(openedState.text) && /Terbit di Tanya Jawab/.test(openedState.text),
      JSON.stringify({ opened, viewCall: !!viewCall, path: openedState.path, hash: openedState.hash, pending: openedState.pending, text: openedState.text.slice(0, 220) }));
    rep.cek('membuka tiket membersihkan penanda jawaban baru',
      !!openedState.state && openedState.state.baru === false && openedState.state.notified === true,
      JSON.stringify(openedState.state));
    rep.cek('tanpa error JS pada alur profil-konsultasi', one.errs.length === 0, one.errs.slice(0, 3).join(' | '));
    await page.close();

    /* Regresi mobile: kartu baru tidak meluber ke samping. */
    const mob = await newMockPage(browser, base, mock, { width: 390, height: 844, isMobile: true, hasTouch: true });
    await mob.page.evaluateOnNewDocument((uid, sess, prof) => {
      try {
        localStorage.setItem('mwc_auth', JSON.stringify(sess));
        localStorage.setItem('mwc_profile_' + uid, JSON.stringify(prof));
      } catch (e) {}
    }, USER_ID, SESSION, PROFILE);
    await mob.page.goto(base + '/profil?t=' + Date.now(), { waitUntil: 'domcontentloaded', timeout: 30000 });
    const mobOk = await waitFor(async () => mob.page.evaluate(() => {
      const box = document.getElementById('pr-kx-list');
      const card = document.getElementById('pr-kx');
      if (!box || box.getAttribute('data-loaded') !== '1' || !card) return false;
      const r = card.getBoundingClientRect();
      const btn = card.querySelector('[data-pr-kx-open]');
      const br = btn && btn.getBoundingClientRect();
      return r.width > 0 && br && br.width > 0 && document.documentElement.scrollWidth <= 390 + 24;
    }), 12000);
    rep.cek('mobile 390px: kartu tiket konsultasi tampil tanpa overflow horizontal', mobOk,
      await mob.page.evaluate(() => JSON.stringify({
        sw: document.documentElement.scrollWidth,
        cardW: Math.round((document.getElementById('pr-kx') || { getBoundingClientRect: () => ({ width: 0 }) }).getBoundingClientRect().width)
      })));
    rep.cek('mobile: tanpa error JS', mob.errs.length === 0, mob.errs.slice(0, 3).join(' | '));
    await mob.page.close();
  } finally {
    await browser.close();
    server.close();
  }
  rep.finish('PROFIL - TIKET KONSULTASI');
})().catch((e) => { console.error('FATAL', e); process.exit(1); });
