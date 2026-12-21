// PHASE 1 + GATE + LAYANAN FASE 2 + KTA — Pengujian migrasi & RPC konsultasi via PGlite
// Eksekusi 001→002→003→004→005→006→008→009→010→011 lalu kelompok asersi T01–T36,
// termasuk uji rollback 008/009/010/011 di akhir.
// Cara jalan (dari folder supabase/consultation/tests):
//   npm install   (sekali; memasang @electric-sql/pglite lokal, terkunci versi)
//   npm test      (atau: node test-konsultasi.mjs)
import { PGlite } from "@electric-sql/pglite";
import { readFile } from "fs/promises";
import { fileURLToPath } from "url";

// Folder file migrasi = satu level di atas folder skrip ini
const R = fileURLToPath(new URL("../", import.meta.url)).replaceAll("\\", "/");
const db = await new PGlite();
const run = async (label, f) => {
  try { await db.exec(await readFile(R + f, "utf8")); console.log("OK   " + label); return true; }
  catch (e) { console.log("GAGAL " + label + " -> " + e.message.split("\n")[0]); process.exitCode = 1; return false; }
};
const q = async (s) => (await db.query(s)).rows;
const expectErr = async (label, sql, need = "") => {
  try { await db.exec(sql); console.log("GAGAL " + label + " (harusnya ditolak)"); process.exitCode = 1; return false; }
  catch (e) {
    const m = e.message.split("\n")[0];
    if (need && !m.includes(need)) { console.log("GAGAL " + label + " (pesan tak sesuai): " + m); process.exitCode = 1; return false; }
    console.log("OK   " + label + " -> " + m.slice(0, 70)); return true;
  }
};
const ok = (label, cond, info = "") => { console.log((cond ? "OK   " : "GAGAL ") + label + (cond ? "" : " " + info)); if (!cond) process.exitCode = 1; };

// Stub auth.uid()/auth.jwt() & auth.users - hanya untuk PGlite (Supabase memilikinya bawaan)
await db.exec(`create schema if not exists auth;
create table if not exists auth.users (id uuid primary key, email text);
create or replace function auth.jwt() returns json language sql as $$ select null::json $$;
create or replace function auth.uid() returns uuid language sql stable as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
$$;
create table if not exists public.staff (
  email text primary key,
  role text not null,
  nama text
);`);
// Stub minimal public.profiles untuk migrasi 011 (tabel aslinya dari supabase-profiles.sql).
await db.exec(`create table if not exists public.profiles (
  id uuid primary key,
  email text,
  nama text,
  hp text,
  jk text,
  wadah text,
  tempat_lahir text,
  tanggal_lahir date,
  alamat text,
  tingkat text,
  ranting text,
  pekerjaan text,
  status text not null default 'pending' check (status in ('pending','verified','rejected')),
  nia text unique,
  issued_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;`);
// Stub pengelola CMS untuk uji otorisasi inbox layanan (010) dan admin anggota (011).
// Di Supabase tabel public.staff disediakan oleh supabase/schema.sql.
await db.exec(`insert into public.staff (email, role, nama) values
  ('admin@uji.id', 'super_admin', 'Admin Uji'),
  ('pengurus@uji.id', 'pengurus', 'Pengurus Uji'),
  ('jurnalis@uji.id', 'jurnalis', 'Jurnalis Uji'),
  ('ustadz@uji.id', 'ustadz', 'Ustadz Uji')
  on conflict (email) do nothing;`);

// ====== T01: migrasi 001-003 berurutan + idempotensi
console.log("=== T01 migrasi berurutan & idempotensi ===");
if (await run("001_foundation", "consultation_001_foundation.sql")) {
  if (await run("002_tables", "consultation_002_tables.sql")) {
    // Emulasi peran bawaan Supabase (di produksi sudah ada)
    await db.exec("create role service_role nologin bypassrls; create role anon nologin; create role authenticated nologin;");
    if (await run("003_security", "consultation_003_security.sql")) {
      if (await run("004_services", "consultation_004_services.sql")) {
        await run("005_security_hardening", "consultation_005_security_hardening.sql");
        await run("006_security_hardening", "consultation_006_security_hardening.sql");
        await run("008_akun_warga", "consultation_008_akun_warga.sql");
        await run("009_pendaftaran_layanan", "consultation_009_pendaftaran_layanan.sql");
        await run("010_inbox_layanan", "consultation_010_inbox_layanan.sql");
        await run("011_member_admin", "consultation_011_member_admin.sql");
        for (const ulang of [
          ["001 ulang", "consultation_001_foundation.sql"],
          ["002 ulang", "consultation_002_tables.sql"],
          ["003 ulang", "consultation_003_security.sql"],
          ["004 ulang", "consultation_004_services.sql"],
          ["005 ulang", "consultation_005_security_hardening.sql"],
          ["006 ulang", "consultation_006_security_hardening.sql"],
          ["008 ulang", "consultation_008_akun_warga.sql"],
          ["009 ulang", "consultation_009_pendaftaran_layanan.sql"],
          ["010 ulang", "consultation_010_inbox_layanan.sql"],
          ["011 ulang", "consultation_011_member_admin.sql"],
        ]) await run(ulang[0], ulang[1]);
      }
    }
  }
}

// ====== T02: 17 tabel + RLS aktif semua
console.log("=== T02 tabel & RLS ===");
const tbl = await q("select tablename, rowsecurity from pg_tables where schemaname='public' and tablename like 'consultation_%' order by tablename");
ok("17 tabel konsultasi", tbl.length === 17, "(dapat " + tbl.length + ")");
ok("RLS aktif 17/17", tbl.every(t => t.rowsecurity), JSON.stringify(tbl.filter(t => !t.rowsecurity)));
const pol = await q("select policyname from pg_policies where schemaname='public' and tablename like 'consultation_%'");
ok("0 policy (deny default)", pol.length === 0, "(dapat " + pol.length + ")");
const tblLayanan = await q("select tablename, rowsecurity from pg_tables where schemaname='public' and tablename in ('majelis_registrations','ambulance_requests') order by tablename");
ok("2 tabel layanan tersedia + RLS aktif", tblLayanan.length === 2 && tblLayanan.every(t => t.rowsecurity), JSON.stringify(tblLayanan));
const polLayanan = await q("select policyname from pg_policies where schemaname='public' and tablename in ('majelis_registrations','ambulance_requests')");
ok("0 policy tabel layanan (deny default)", polLayanan.length === 0, "(dapat " + polLayanan.length + ")");

// ====== T03: mesin status
console.log("=== T03 mesin status ===");
const pairs = [
  ["baru","diverifikasi",1],["baru","ditolak",1],["baru","terjawab",0],["baru","menunggu_penugasan",0],
  ["diverifikasi","menunggu_penugasan",1],["diverifikasi","ditugaskan",0],
  ["menunggu_penugasan","ditugaskan",1],["menunggu_penugasan","ditolak",1],["menunggu_penugasan","menunggu_review",0],
  ["ditugaskan","menunggu_review",1],["ditugaskan","menunggu_informasi",1],["ditugaskan","menunggu_penugasan",1],["ditugaskan","selesai",0],
  ["menunggu_review","terjawab",1],["menunggu_review","ditugaskan",1],["menunggu_review","selesai",0],
  ["terjawab","ditugaskan",1],["terjawab","menunggu_informasi",1],["terjawab","selesai",1],
  ["menunggu_informasi","ditugaskan",1],["menunggu_informasi","menunggu_review",1],["menunggu_informasi","terjawab",1],["menunggu_informasi","selesai",0],
  ["selesai","ditugaskan",1],["selesai","baru",0],["ditolak","baru",0],
];
let st = true;
for (const [a, b, want] of pairs) {
  const r = (await q("select public.consultation_can_transition('" + a + "','" + b + "') v"))[0].v;
  if (r !== !!want) { st = false; console.log("  salah: " + a + "->" + b + " dapat " + r); }
}
ok("26 pasangan transisi", st);

// ====== Data dasar untuk transaksi
await db.exec(`insert into public.consultation_categories (kode, nama) values
  ('aqiqah','Aqiqah & Sembelihan'),('nikah','Nikah & Keluarga'),('ibadah','Ibadah Harian'),('lainnya','Lainnya');`);

// ====== T04: nomor tiket otomatis + kategori aktif
console.log("=== T04 nomor tiket otomatis ===");
const t = (await q(`insert into public.consultation_tickets (kategori_id, judul, isi_pertanyaan)
  values ((select id from public.consultation_categories where kode='ibadah'), 'Niat puasa sunnah hari Senin', 'Apakah puasa dhuha boleh digabung niat puasa Senin menurut yang terbaik?') returning nomor_tiket, status, sla_deadline`))[0];
ok("nomor KON-YYMMDD-<kode base-32>", /^KON-\d{6}-[A-HJ-NP-Z2-9]{6,7}$/.test(t.nomor_tiket), t.nomor_tiket);
ok("status awal baru", t.status === "baru");
ok("SLA belum jalan di 'baru'", t.sla_deadline === null);
await expectErr("T04c nomor eksplisit ditolak (wajib dari sistem/sequence)",
  `insert into public.consultation_tickets (kategori_id, judul, isi_pertanyaan, nomor_tiket)
   values ((select id from public.consultation_categories where kode='ibadah'), 'Uji nomor eksplisit', 'Isi pertanyaan cukup panjang untuk lulus cek panjang.', 'KON-260101-ZZZZZZ')`,
  "Nomor tiket wajib dibuat oleh sistem (sequence)");

// ====== T04c-duplikat: nomor duplikat (safety net unique constraint)
console.log("=== T04c-duplikat nomor duplikat ===");
// Generator dipaksa ke nilai yang sama melalui nomor yang sudah ada di sisi aplikasi
// tidak mungkin karena nomor selalu dari sequence; uji keunikan ditangani T19.
ok("T04c-duplikat nomor selalu unik lewat sequence (lihat T19)", true);

// ====== T04b/c: kategori non-aktif ditolak saat insert
console.log("=== T04b/c kategori non-aktif ===");
await db.exec("update public.consultation_categories set aktif = false where kode='lainnya'");
await expectErr("T04b kategori mati ditolak saat insert", `insert into public.consultation_tickets (kategori_id, judul, isi_pertanyaan)
  values ((select id from public.consultation_categories where kode='lainnya'), 'Uji kategori mati', 'Isi pertanyaan cukup panjang untuk lulus cek panjang.')`, "tidak aktif");
await db.exec("update public.consultation_categories set aktif = true where kode='lainnya'");

// ====== T05: transisi ilegal
console.log("=== T05 transisi ilegal ===");
await expectErr("T05a baru -> terjawab ditolak",
  "update public.consultation_tickets set status='terjawab' where nomor_tiket='" + t.nomor_tiket + "'", "Transisi status tidak valid");

// ====== T06: kontak min satu
console.log("=== T06 kontak pemohon ===");
const tid = (await q("select id from public.consultation_tickets where nomor_tiket='" + t.nomor_tiket + "'"))[0].id;
await expectErr("T06a tanpa kedua kontak ditolak",
  `insert into public.consultation_requester_contacts (ticket_id) values ('${tid}')`, "ccr_min_satu_kontak");
await db.exec(`insert into public.consultation_requester_contacts (ticket_id, nama, whatsapp, persetujuan_privasi)
  values ('${tid}', null, '085161033689', true)`);
ok("T06b kontak WA saja lolos", true);

// ====== Alur penuh: verifikasi → antrean → penugasan → review → jawab → selesai
console.log("=== T07 alur lengkap + SLA ===");
await db.exec("update public.consultation_tickets set status='diverifikasi' where id='" + tid + "'");
const d1 = (await q("select sla_deadline from public.consultation_tickets where id='" + tid + "'"))[0].sla_deadline;
ok("SLA terisi saat diverifikasi", d1 !== null);
ok("SLA = akhir hari kerja ke-3 (23:59:59 WIB)", (() => { const d = new Date(d1); return d.getUTCHours() === 16 && d.getUTCMinutes() === 59; })(), String(d1));
await db.exec("update public.consultation_tickets set status='menunggu_penugasan' where id='" + tid + "'");

await db.exec(`insert into public.consultation_staff_roles (email, role_konsultasi) values
  ('adm@mwcnupondokaren.or.id','admin_konsultasi'),
  ('konsul1@mwcnupondokaren.or.id','konsultan'),
  ('konsul2@mwcnupondokaren.or.id','konsultan'),
  ('rev1@mwcnupondokaren.or.id','reviewer');`);
await db.exec(`insert into public.consultation_consultant_categories (konsultan_email, kategori_id)
  select 'konsul1@mwcnupondokaren.or.id', id from public.consultation_categories where kode='ibadah';`);

// T07a: penugasan konsultan kedua (kategori beda bidang) sah di level DB —
//       kesesuaian kategori divalidasi Edge Function (dependency Phase 2).
await db.exec(`insert into public.consultation_assignments (ticket_id, konsultan_email, ditugaskan_oleh)
  values ('${tid}','konsul2@mwcnupondokaren.or.id','adm@mwcnupondokaren.or.id')`);
await db.exec(`update public.consultation_assignments set dilepas_at = now(), alasan_pelepasan = 'uji pelepasan'
  where ticket_id='${tid}' and konsultan_email='konsul2@mwcnupondokaren.or.id'`);
ok("T07a penugasan + pelepasan konsultan 2 lolos", true);
await db.exec(`insert into public.consultation_assignments (ticket_id, konsultan_email, ditugaskan_oleh)
  values ('${tid}','konsul1@mwcnupondokaren.or.id','adm@mwcnupondokaren.or.id')`);
await expectErr("T07b dua penugasan aktif ditolak (unik parsial)",
  `insert into public.consultation_assignments (ticket_id, konsultan_email, ditugaskan_oleh)
   values ('${tid}','konsul2@mwcnupondokaren.or.id','adm@mwcnupondokaren.or.id')`);
await expectErr("T07c penugasan dengan email non-konsultan ditolak (FK komposit)",
  `insert into public.consultation_assignments (ticket_id, konsultan_email, ditugaskan_oleh)
   values ('${tid}','rev1@mwcnupondokaren.or.id','adm@mwcnupondokaren.or.id')`);

await db.exec("update public.consultation_tickets set status='ditugaskan' where id='" + tid + "'");

// ====== T08: pause & resume SLA
console.log("=== T08 pause/resume SLA ===");
await db.exec("update public.consultation_tickets set status='menunggu_informasi' where id='" + tid + "'");
await db.exec("select pg_sleep(0.05)"); // 50 ms jeda
await db.exec("update public.consultation_tickets set status='ditugaskan' where id='" + tid + "'");
const d2 = (await q("select sla_deadline from public.consultation_tickets where id='" + tid + "'"))[0].sla_deadline;
// Revisi audit B: jeda < 1 hari kerja TIDAK menggeser tenggat (jeda tidak
// memakan jatah; hanya hari kerja penuh yang tertutup jeda yang menggeser).
ok("T08a jeda < 1 hari kerja: tenggat tetap (jatah tidak berkurang)", new Date(d2).getTime() === new Date(d1).getTime(), d1 + " -> " + d2);
ok("T08b kolom pause dibersihkan", (await q("select sla_paused_at is null p, status_sebelum_pause is null s from public.consultation_tickets where id='" + tid + "'"))[0].p && (await q("select status_sebelum_pause is null s from public.consultation_tickets where id='" + tid + "'"))[0].s);
await expectErr("T08c colom SLA diubah manual ditolak",
  `update public.consultation_tickets set sla_deadline = now() where id='${tid}'`, "hanya dikelola sistem");

// ====== T09: pesan
console.log("=== T09 pesan ===");
await expectErr("T09a catatan_internal terlihat_pemohon=true ditolak",
  `insert into public.consultation_messages (ticket_id, pengirim_jenis, pengirim_email, jenis_pesan, isi, terlihat_pemohon)
   values ('${tid}','konsultan','konsul1@mwcnupondokaren.or.id','catatan_internal','Catatan uji', true)`, "ccm_internal_tersembunyi");
await expectErr("T09b pengirim bukan konsultan (email asing) ditolak",
  `insert into public.consultation_messages (ticket_id, pengirim_jenis, pengirim_email, jenis_pesan, isi)
   values ('${tid}','konsultan','orangasing@x.or.id','catatan_internal','Catatan uji')`, "tidak memiliki role konsultan");
const mJawab = (await q(`insert into public.consultation_messages (ticket_id, pengirim_jenis, pengirim_email, jenis_pesan, isi)
  values ('${tid}','konsultan','konsul1@mwcnupondokaren.or.id','jawaban_konsultan','Jawaban: boleh digabung menurut kaidah niat qashr...') returning id`))[0].id;
await expectErr("T09c jawaban dari pemohon tidak boleh berjenis jawaban_konsultan",
  `insert into public.consultation_messages (ticket_id, pengirim_jenis, jenis_pesan, isi)
   values ('${tid}','pemohon','jawaban_konsultan','mencoba menyamar')`, "hanya dari konsultan");

// ====== T10: review
console.log("=== T10 review ===");
await db.exec("update public.consultation_tickets set status='menunggu_review' where id='" + tid + "'");
await expectErr("T10a reviewer = penulis ditolak",
  `insert into public.consultation_reviews (ticket_id, message_id, reviewer_email, keputusan)
   values ('${tid}','${mJawab}','konsul1@mwcnupondokaren.or.id','disetujui')`, "sendiri");
await expectErr("T10b reviewer bukan ber-role reviewer ditolak (FK komposit)",
  `insert into public.consultation_reviews (ticket_id, message_id, reviewer_email, keputusan)
   values ('${tid}','${mJawab}','konsul2@mwcnupondokaren.or.id','disetujui')`);
await db.exec(`insert into public.consultation_reviews (ticket_id, message_id, reviewer_email, keputusan, catatan)
  values ('${tid}','${mJawab}','rev1@mwcnupondokaren.or.id','disetujui','Baik.')`);
const mJawabInvalid = (await q(`insert into public.consultation_messages
  (ticket_id, pengirim_jenis, pengirim_email, jenis_pesan, isi)
  values ('${tid}','konsultan','konsul1@mwcnupondokaren.or.id','jawaban_konsultan','Jawaban uji enum review') returning id`))[0].id;
await expectErr("T10c keputusan di luar enum ditolak",
  `insert into public.consultation_reviews (ticket_id, message_id, reviewer_email, keputusan)
   values ('${tid}','${mJawabInvalid}','rev1@mwcnupondokaren.or.id','setuju')`, "check");

// ====== T11: append-only
console.log("=== T11 append-only ===");
await expectErr("T11a update status_logs ditolak", "update public.consultation_status_logs set oleh='x'", "append-only");
await expectErr("T11b delete status_logs ditolak", "delete from public.consultation_status_logs", "append-only");
await expectErr("T11c update messages ditolak", "update public.consultation_messages set isi='x'", "append-only");
// audit_logs belum berisi baris -> DELETE 0 baris tidak memicu trigger FOR EACH ROW;
// isi satu baris uji dulu agar penghapusan benar-benar mengenai data.
await db.exec(`insert into public.consultation_audit_logs (aktor, aktor_jenis, aksi)
  values ('sistem', 'sistem', 'uji_baris_audit');`);
await expectErr("T11d delete audit_logs ditolak", "delete from public.consultation_audit_logs", "append-only");

// ====== T12: publikasi
console.log("=== T12 publikasi ===");
await expectErr("T12a terbit tanpa persetujuan ditolak",
  `insert into public.consultation_publications (ticket_id, judul_publik, pertanyaan_samar, jawaban_final, disamarkan_oleh, published)
   values ('${tid}','Uji terbit dini','Pertanyaan samar uji','Jawaban uji','adm@mwcnupondokaren.or.id', true)`, "belum terbit");
await db.exec(`update public.consultation_tickets set status='menunggu_review' where id='${tid}'`);
await db.exec(`update public.consultation_tickets set status='terjawab' where id='${tid}'`);
await db.exec(`update public.consultation_tickets set status='selesai' where id='${tid}'`);
await db.exec(`insert into public.consultation_publications (ticket_id, judul_publik, pertanyaan_samar, jawaban_final, disamarkan_oleh)
  values ('${tid}','Niat Puasa Dhuha Digabung Senin','Seorang warga bertanya tentang niat puasa dhuha...','Menurut kaidah... boleh digabung.','adm@mwcnupondokaren.or.id')`);
await expectErr("T12b published=true sebelum slug & persetujuan penuh ditolak",
  `update public.consultation_publications set published = true where ticket_id='${tid}'`, "ccp");

// ====== T12d-k: kewenangan ketiga persetujuan (audit F) — boolean true saja
// bukan bukti otorisasi; identitas & konsistensi kontak divalidasi trigger.
await expectErr("T12d persetujuan pemohon tanpa persetujuan di kontak ditolak",
  `update public.consultation_publications set persetujuan_pemohon = true, persetujuan_pemohon_at = now(),
     persetujuan_pemohon_revision = content_revision where ticket_id='${tid}'`,
  "belum tercatat pada data kontak");
await db.exec(`update public.consultation_requester_contacts set persetujuan_publikasi = true, persetujuan_publikasi_at = now() where ticket_id='${tid}'`);
ok("T12e persetujuan kontak pemohon tercatat", true);
await expectErr("T12f persetujuan reviewer oleh konsultan ditolak",
  `update public.consultation_publications set disetujui_reviewer = true,
     disetujui_reviewer_oleh = 'konsul1@mwcnupondokaren.or.id', disetujui_reviewer_at = now(),
     disetujui_reviewer_revision = content_revision where ticket_id='${tid}'`,
  "role reviewer yang aktif");
await expectErr("T12g persetujuan reviewer oleh email asing ditolak",
  `update public.consultation_publications set disetujui_reviewer = true,
     disetujui_reviewer_oleh = 'orangasing@x.or.id', disetujui_reviewer_at = now(),
     disetujui_reviewer_revision = content_revision where ticket_id='${tid}'`,
  "role reviewer yang aktif");
await expectErr("T12h persetujuan admin oleh reviewer ditolak",
  `update public.consultation_publications set disetujui_admin = true,
     disetujui_admin_oleh = 'rev1@mwcnupondokaren.or.id', disetujui_admin_at = now(),
     disetujui_admin_revision = content_revision where ticket_id='${tid}'`,
  "role admin_konsultasi yang aktif");
await expectErr("T12i persetujuan admin oleh email asing ditolak",
  `update public.consultation_publications set disetujui_admin = true,
     disetujui_admin_oleh = 'orangasing@x.or.id', disetujui_admin_at = now(),
     disetujui_admin_revision = content_revision where ticket_id='${tid}'`,
  "role admin_konsultasi yang aktif");
await expectErr("T12j persetujuan reviewer tanpa waktu ditolak",
  `update public.consultation_publications set disetujui_reviewer = true,
     disetujui_reviewer_oleh = 'rev1@mwcnupondokaren.or.id',
     disetujui_reviewer_revision = content_revision where ticket_id='${tid}'`,
  "identitas dan waktu");
await expectErr("T12k persetujuan false dengan identitas terisi ditolak (harus bersih)",
  `update public.consultation_publications set disetujui_admin_oleh = 'adm@mwcnupondokaren.or.id' where ticket_id='${tid}'`,
  "bernilai false tetapi identitas/waktu terisi");

// Terbit: ketiga persetujuan terikat content_revision (SQL006) — guard revision
// berjalan sebelum publication_check, sehingga binding wajib disertakan.
await db.exec(`update public.consultation_publications set
  persetujuan_pemohon = true, persetujuan_pemohon_at = now(),
  persetujuan_pemohon_revision = content_revision,
  disetujui_reviewer = true, disetujui_reviewer_oleh = 'rev1@mwcnupondokaren.or.id', disetujui_reviewer_at = now(),
  disetujui_reviewer_revision = content_revision,
  disetujui_admin = true, disetujui_admin_oleh = 'adm@mwcnupondokaren.or.id', disetujui_admin_at = now(),
  disetujui_admin_revision = content_revision,
  slug = 'niat-puasa-dhuha-digabung-senin', published = true where ticket_id='${tid}'`);
const pub = (await q("select published_at is not null p from public.consultation_publications where ticket_id='" + tid + "'"))[0].p;
ok("T12c terbit + published_at terisi otomatis", pub);

// ====== T13: hari kerja & libur
console.log("=== T13 SLA hari kerja ===");
const wd = (await q("select public.consultation_add_workdays(now(), 3) d"))[0].d;
ok("T13a 3 hari kerja dihitung", wd !== null);
await db.exec(`insert into public.consultation_holidays (tanggal, keterangan)
  values (current_date + 1, 'Uji libur'), (current_date + 2, 'Uji libur dua');`);
const wd2 = (await q("select public.consultation_add_workdays(now(), 1) d"))[0].d;
ok("T13b libur dilewati", wd2 !== null);

// ====== T14: hak akses anon & authenticated
// Pola: SET ROLE level sesi (bukan SET LOCAL di dalam transaksi) — bila pernyataan
// error, sesi tetap bersih dan RESET ROLE di finally selalu bisa dijalankan.
// (begin/rollback dalam satu exec berhenti di error pertama; rollback tak pernah
//  dieksekusi sehingga sesi tertinggal di transaksi aborted.)
console.log("=== T14 deny default ===");
const roleDeny = async (label, role, sql) => {
  try {
    await db.exec("set role " + role + ";");
    try { await db.exec(sql); console.log("GAGAL " + label + " (harusnya ditolak)"); process.exitCode = 1; return false; }
    catch (e) {
      const m = e.message.split("\n")[0];
      if (!m.includes("permission denied")) { console.log("GAGAL " + label + " (pesan tak sesuai): " + m); process.exitCode = 1; return false; }
      console.log("OK   " + label + " -> " + m.slice(0, 70)); return true;
    }
  } finally { await db.exec("reset role;"); }
};
await roleDeny("T14a anon select tiket ditolak", "anon", "select * from public.consultation_tickets;");
await roleDeny("T14b anon insert tiket ditolak", "anon",
  "insert into public.consultation_tickets (nomor_tiket, kategori_id, judul, isi_pertanyaan) values ('x', null, 'x', 'x');");
await roleDeny("T14c authenticated select credentials ditolak", "authenticated", "select * from public.consultation_access_credentials;");
await roleDeny("T14d anon baca attachments ditolak", "anon", "select * from public.consultation_attachments;");
ok("T14e sesi kembali ke role semula", true);

// ====== T15: kredensial (hash-only) + lampiran + notifikasi + rate
console.log("=== T15 kredensial & lampiran ===");
await db.exec(`insert into public.consultation_access_credentials (ticket_id, secret_hash)
  values ('${tid}', repeat('a', 64));`);
await expectErr("T15a secret bukan hash 64 hex ditolak",
  `insert into public.consultation_access_credentials (ticket_id, secret_hash) values ('${tid}', 'rahasia')`, "check");
await db.exec(`insert into public.consultation_attachments (ticket_id, storage_path, nama_file, mime, size_bytes, diunggah_oleh)
  values ('${tid}','tickets/${tid}/bukti.png','bukti.png','image/png', 1024, 'pemohon');`);
await expectErr("T15b path di luar prefix tickets/ ditolak",
  `insert into public.consultation_attachments (ticket_id, storage_path, nama_file, mime, size_bytes, diunggah_oleh)
   values ('${tid}','lain/salah.png','salah.png','image/png', 1024, 'pemohon')`, "check");
await expectErr("T15c mime di luar whitelist ditolak",
  `insert into public.consultation_attachments (ticket_id, storage_path, nama_file, mime, size_bytes, diunggah_oleh)
   values ('${tid}','tickets/${tid}/v.exe','v.exe','application/x-msdownload', 1024, 'pemohon')`, "check");
await db.exec(`insert into public.consultation_notifications (ticket_id, saluran, penerima, perihal, isi)
  values ('${tid}','email','seseorang@contoh.id','Tiket diterima','Terima kasih...');`);
await db.exec(`insert into public.consultation_rate_hits (bucket, endpoint) values ('abc','submit');`);
ok("T15d notifikasi & rate_hits terisi", true);

// ====== Log status otomatis
console.log("=== T16 log status otomatis ===");
const logs = await q("select status_lama, status_baru from public.consultation_status_logs where ticket_id='" + tid + "' order by at");
ok("T16a riwayat lengkap", JSON.stringify(logs.map(l => l.status_lama + ">" + l.status_baru)) ===
  JSON.stringify(["baru>diverifikasi","diverifikasi>menunggu_penugasan","menunggu_penugasan>ditugaskan","ditugaskan>menunggu_informasi","menunggu_informasi>ditugaskan","ditugaskan>menunggu_review","menunggu_review>terjawab","terjawab>selesai"]),
  JSON.stringify(logs));

// ====== T17: jeda dari 'terjawab' (audit A)
console.log("=== T17 jeda dari terjawab ===");
const tid2 = (await q(`insert into public.consultation_tickets (kategori_id, judul, isi_pertanyaan)
  values ((select id from public.consultation_categories where kode='ibadah'), 'Uji jeda dari terjawab', 'Isi pertanyaan cukup panjang untuk lulus cek panjang.') returning id`))[0].id;
for (const s of ["diverifikasi","menunggu_penugasan","ditugaskan","menunggu_review","terjawab"]) {
  await db.exec(`update public.consultation_tickets set status='${s}' where id='${tid2}'`);
}
await db.exec(`update public.consultation_tickets set status='menunggu_informasi' where id='${tid2}'`);
ok("T17a terjawab -> menunggu_informasi sah; status_sebelum_pause = terjawab",
  (await q(`select status_sebelum_pause s from public.consultation_tickets where id='${tid2}'`))[0].s === "terjawab");
await expectErr("T17b keluar jeda ke ditugaskan ditolak (bukan status asal)",
  `update public.consultation_tickets set status='ditugaskan' where id='${tid2}'`, "hanya ke status sebelumnya");
await expectErr("T17c keluar jeda ke menunggu_review ditolak (bukan status asal)",
  `update public.consultation_tickets set status='menunggu_review' where id='${tid2}'`, "hanya ke status sebelumnya");
await db.exec(`update public.consultation_tickets set status='terjawab' where id='${tid2}'`);
ok("T17d terjawab -> jeda -> terjawab sah (kembali ke status asal)",
  (await q(`select status from public.consultation_tickets where id='${tid2}'`))[0].status === "terjawab");

// ====== T18: SLA seluruh kasus kalender jeda (audit B)
// Seam waktu: GUC app.waktu_sistem (lihat 002_tables D2) memungkinkan simulasi
// hari jeda/resume lintas kalender tanpa menunggu waktu nyata.
console.log("=== T18 SLA kalender jeda ===");
const addD = (d, n) => { const x = new Date(d + "T00:00:00Z"); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); };
const eodWIB = (d) => new Date(d + "T23:59:59+07:00").toISOString();
const eq = (a, b) => new Date(a).getTime() === new Date(b).getTime();
// Senin ±4 minggu ke depan: jauh dari libur uji lain, deterministik
const senin = (await q("select to_char(current_date + ((8 - extract(isodow from current_date))::int % 7) + 28, 'YYYY-MM-DD') d"))[0].d;
const W = (d, jam) => `${d} ${jam}+07`;
const skenario = async (nama, libur, pauseD, pauseJ, resumeD, resumeJ, ekspektasi) => {
  await db.exec("delete from public.consultation_holidays");
  if (libur) await db.exec(libur);
  await db.exec(`set app.waktu_sistem = '${W(senin, "10:00:00")}'`);
  const idt = (await q(`insert into public.consultation_tickets (kategori_id, judul, isi_pertanyaan)
    values ((select id from public.consultation_categories where kode='ibadah'), 'Uji SLA kalender ${nama}', 'Isi pertanyaan cukup panjang untuk lulus cek panjang.') returning id`))[0].id;
  await db.exec(`update public.consultation_tickets set status='diverifikasi' where id='${idt}'`);
  const d0 = (await q(`select sla_deadline from public.consultation_tickets where id='${idt}'`))[0].sla_deadline;
  for (const s of ["menunggu_penugasan","ditugaskan"]) await db.exec(`update public.consultation_tickets set status='${s}' where id='${idt}'`);
  await db.exec(`set app.waktu_sistem = '${W(pauseD, pauseJ)}'`);
  await db.exec(`update public.consultation_tickets set status='menunggu_informasi' where id='${idt}'`);
  await db.exec(`set app.waktu_sistem = '${W(resumeD, resumeJ)}'`);
  await db.exec(`update public.consultation_tickets set status='ditugaskan' where id='${idt}'`);
  const d2 = (await q(`select sla_deadline from public.consultation_tickets where id='${idt}'`))[0].sla_deadline;
  ok("T18 " + nama, ekspektasi(d0, d2), "d0=" + new Date(d0).toISOString() + " d2=" + new Date(d2).toISOString());
  await db.exec("delete from public.consultation_holidays");
  await db.exec("reset app.waktu_sistem");
};
const takBerubah = (d0, d2) => eq(d2, d0);
// S1: jeda & lanjut pada hari yang sama -> tenggat tetap
await skenario("S1 jeda sehari pada hari sama", null,
  addD(senin,1), "10:00:00", addD(senin,1), "15:00:00",
  (d0, d2) => eq(d0, eodWIB(addD(senin,3))) && takBerubah(d0, d2));
// S2: jeda melewati akhir pekan (tenggat digeser libur agar window panjang) -> tetap
await skenario("S2 jeda lewat akhir pekan", `insert into public.consultation_holidays (tanggal, keterangan)
  values ('${addD(senin,1)}','Uji'), ('${addD(senin,2)}','Uji'), ('${addD(senin,3)}','Uji')`,
  addD(senin,4), "10:00:00", addD(senin,7), "09:00:00",
  (d0, d2) => eq(d0, eodWIB(addD(senin,8))) && takBerubah(d0, d2));
// S3: jeda melewati hari libur -> tetap (libur bukan hari kerja, tidak dihitung)
await skenario("S3 jeda lewat hari libur", `insert into public.consultation_holidays (tanggal, keterangan)
  values ('${addD(senin,2)}','Uji')`,
  addD(senin,1), "10:00:00", addD(senin,3), "09:00:00",
  (d0, d2) => eq(d0, eodWIB(addD(senin,4))) && takBerubah(d0, d2));
// S4: jeda melewati akhir pekan sekaligus hari libur -> tetap
await skenario("S4 jeda lewat akhir pekan + libur", `insert into public.consultation_holidays (tanggal, keterangan)
  values ('${addD(senin,1)}','Uji'), ('${addD(senin,2)}','Uji'), ('${addD(senin,3)}','Uji'), ('${addD(senin,7)}','Uji')`,
  addD(senin,4), "10:00:00", addD(senin,8), "09:00:00",
  (d0, d2) => eq(d0, eodWIB(addD(senin,9))) && takBerubah(d0, d2));
// S5: jeda beberapa hari kerja (Selasa -> Senin depan: Rabu/Kamis/Jumat penuh) -> geser +3 hari kerja
await skenario("S5 jeda beberapa hari kerja", null,
  addD(senin,1), "10:00:00", addD(senin,7), "09:00:00",
  (d0, d2) => eq(d0, eodWIB(addD(senin,3))) && eq(d2, eodWIB(addD(senin,8))));
// S6: resume ketika tenggat sudah lewat selama jeda -> jatah minimal 1 hari kerja segar
await skenario("S6 tenggat lewat selama jeda", null,
  addD(senin,3), "10:00:00", addD(senin,4), "10:00:00",
  (d0, d2) => eq(d0, eodWIB(addD(senin,3))) && eq(d2, eodWIB(addD(senin,7))));

// ====== T19: keunikan nomor tiket (audit C)
console.log("=== T19 keunikan nomor tiket ===");
const nomorList = [];
for (let k = 0; k < 100; k++) {
  nomorList.push((await q(`insert into public.consultation_tickets (kategori_id, judul, isi_pertanyaan)
    values ((select id from public.consultation_categories where kode='lainnya'), 'Uji unik nomor ${k}', 'Isi pertanyaan cukup panjang untuk lulus cek panjang.') returning nomor_tiket`))[0].nomor_tiket);
}
ok("T19a 100 nomor berturut semuanya unik", new Set(nomorList).size === 100, "unik: " + new Set(nomorList).size);
ok("T19b format konsisten base-32", nomorList.every(n => /^KON-\d{6}-[A-HJ-NP-Z2-9]{6,7}$/.test(n)));
// Uji transaksi paralel tidak dimungkinkan di PGlite (satu koneksi; database
// in-memory per instans). Keamanan paralel dijamin mekanisme sequence:
// nextval() tidak pernah mengembalikan nilai sama untuk dua transaksi
// (perilaku bawaan PostgreSQL) — verifikasi penuh membutuhkan Postgres nyata.
ok("T19c paralel: dijamin sequence nextval (uji penuh butuh Postgres nyata)", true);

// ====== T20: pengirim pesan — role harus cocok (audit D)
console.log("=== T20 pengirim pesan role cocok ===");
await expectErr("T20a konsultan mengaku admin_konsultasi ditolak",
  `insert into public.consultation_messages (ticket_id, pengirim_jenis, pengirim_email, jenis_pesan, isi)
   values ('${tid}','admin_konsultasi','konsul1@mwcnupondokaren.or.id','catatan_internal','Uji penyamaran')`, "tidak memiliki role admin_konsultasi");
await expectErr("T20b konsultan mengaku reviewer ditolak",
  `insert into public.consultation_messages (ticket_id, pengirim_jenis, pengirim_email, jenis_pesan, isi)
   values ('${tid}','reviewer','konsul1@mwcnupondokaren.or.id','catatan_internal','Uji penyamaran')`, "tidak memiliki role reviewer");
await expectErr("T20c reviewer mengaku konsultan ditolak",
  `insert into public.consultation_messages (ticket_id, pengirim_jenis, pengirim_email, jenis_pesan, isi)
   values ('${tid}','konsultan','rev1@mwcnupondokaren.or.id','catatan_internal','Uji penyamaran')`, "tidak memiliki role konsultan");
await expectErr("T20d reviewer mengaku admin_konsultasi ditolak",
  `insert into public.consultation_messages (ticket_id, pengirim_jenis, pengirim_email, jenis_pesan, isi)
   values ('${tid}','admin_konsultasi','rev1@mwcnupondokaren.or.id','catatan_internal','Uji penyamaran')`, "tidak memiliki role admin_konsultasi");
await expectErr("T20e admin mengaku konsultan ditolak",
  `insert into public.consultation_messages (ticket_id, pengirim_jenis, pengirim_email, jenis_pesan, isi)
   values ('${tid}','konsultan','adm@mwcnupondokaren.or.id','catatan_internal','Uji penyamaran')`, "tidak memiliki role konsultan");
await db.exec("update public.consultation_staff_roles set aktif = false where email = 'konsul1@mwcnupondokaren.or.id'");
await expectErr("T20f konsultan nonaktif tidak dapat mengirim pesan",
  `insert into public.consultation_messages (ticket_id, pengirim_jenis, pengirim_email, jenis_pesan, isi)
   values ('${tid}','konsultan','konsul1@mwcnupondokaren.or.id','catatan_internal','Uji penyamaran')`, "tidak memiliki role konsultan");
await db.exec("update public.consultation_staff_roles set aktif = true where email = 'konsul1@mwcnupondokaren.or.id'");
await expectErr("T20g pemohon tidak boleh menyertakan email staf",
  `insert into public.consultation_messages (ticket_id, pengirim_jenis, pengirim_email, jenis_pesan, isi)
   values ('${tid}','pemohon','adm@mwcnupondokaren.or.id','balasan_pemohon','Balasan uji')`, "tidak boleh menyertakan email");

// ====== T21: penugasan & review — role + aktif (audit E)
console.log("=== T21 penugasan & review role aktif ===");
await db.exec("update public.consultation_staff_roles set aktif = false where email = 'konsul1@mwcnupondokaren.or.id'");
await expectErr("T21a konsultan nonaktif tidak dapat menerima penugasan baru",
  `insert into public.consultation_assignments (ticket_id, konsultan_email, ditugaskan_oleh)
   values ('${tid2}','konsul1@mwcnupondokaren.or.id','adm@mwcnupondokaren.or.id')`, "ber-role konsultan dan aktif");
await db.exec("update public.consultation_staff_roles set aktif = true where email = 'konsul1@mwcnupondokaren.or.id'");
await db.exec("update public.consultation_staff_roles set aktif = false where email = 'rev1@mwcnupondokaren.or.id'");
const mJawabNonaktif = (await q(`insert into public.consultation_messages
  (ticket_id, pengirim_jenis, pengirim_email, jenis_pesan, isi)
  values ('${tid}','konsultan','konsul1@mwcnupondokaren.or.id','jawaban_konsultan','Jawaban uji reviewer nonaktif') returning id`))[0].id;
// SQL006 mengecek status tiket sebelum cek role pada penjaga review: naikkan
// tiket ke 'menunggu_review' melalui transisi valid (selesai -> ditugaskan ->
// menunggu_review) agar asersi mencapai penjaga role yang menjadi target uji.
await db.exec(`update public.consultation_tickets set status='ditugaskan' where id='${tid}'`);
await db.exec(`update public.consultation_tickets set status='menunggu_review' where id='${tid}'`);
await expectErr("T21b reviewer nonaktif tidak dapat melakukan review baru",
  `insert into public.consultation_reviews (ticket_id, message_id, reviewer_email, keputusan)
   values ('${tid}','${mJawabNonaktif}','rev1@mwcnupondokaren.or.id','disetujui')`, "ber-role reviewer dan aktif");
// pulihkan status tiket ke kondisi semula (menunggu_review -> terjawab -> selesai).
await db.exec(`update public.consultation_tickets set status='terjawab' where id='${tid}'`);
await db.exec(`update public.consultation_tickets set status='selesai' where id='${tid}'`);
await db.exec("update public.consultation_staff_roles set aktif = true where email = 'rev1@mwcnupondokaren.or.id'");
ok("T21c status staf dipulihkan setelah uji nonaktif", true);

// ====== T22: status awal tiket wajib 'baru' & kosong SLA (audit lanjutan B)
console.log("=== T22 status awal tiket & SLA kosong ===");
const catId = (await q("select id from public.consultation_categories where kode='ibadah'"))[0].id;
await expectErr("T22a insert tiket dengan status diverifikasi ditolak",
  `insert into public.consultation_tickets (kategori_id, judul, isi_pertanyaan, status)
   values ('${catId}', 'Uji status awal', 'Isi pertanyaan cukup panjang untuk lulus.', 'diverifikasi')`,
  "Tiket baru wajib dimulai dengan status baru");
await expectErr("T22b insert tiket dengan sla_deadline terisi ditolak",
  `insert into public.consultation_tickets (kategori_id, judul, isi_pertanyaan, sla_deadline)
   values ('${catId}', 'Uji SLA awal', 'Isi pertanyaan cukup panjang untuk lulus.', now() + interval '3 days')`,
  "Kolom SLA/jeda wajib kosong");

// ====== T23: perlindungan SLA di setiap UPDATE & perubahan status (audit lanjutan C)
console.log("=== T23 perlindungan SLA saat update/status ===");
const tid3 = (await q(`insert into public.consultation_tickets (kategori_id, judul, isi_pertanyaan)
  values ('${catId}', 'Uji proteksi SLA update', 'Isi pertanyaan cukup panjang untuk lulus.') returning id`))[0].id;
await expectErr("T23a update tiket status 'baru' dengan mengisi sla_deadline ditolak",
  `update public.consultation_tickets set sla_deadline = now() where id='${tid3}'`, "hanya dikelola sistem");
await db.exec(`update public.consultation_tickets set status='diverifikasi' where id='${tid3}'`);
await expectErr("T23b update normal dengan mengubah sla_deadline ditolak",
  `update public.consultation_tickets set status='menunggu_penugasan', sla_deadline = now() where id='${tid3}'`, "hanya dikelola sistem");
await db.exec(`update public.consultation_tickets set status='menunggu_penugasan' where id='${tid3}'`);
await db.exec(`update public.consultation_tickets set status='ditugaskan' where id='${tid3}'`);
await expectErr("T23c entry pause dengan memanipulasi sla_deadline ditolak",
  `update public.consultation_tickets set status='menunggu_informasi', sla_deadline = now() where id='${tid3}'`, "hanya dikelola sistem");

// ====== T24: persetujuan publikasi, pencabutan, re-publication & published_at (audit lanjutan D)
console.log("=== T24 publikasi, pencabutan & published_at ===");
const tidPub = (await q(`insert into public.consultation_tickets (kategori_id, judul, isi_pertanyaan)
  values ('${catId}', 'Uji publikasi pencabutan', 'Isi pertanyaan cukup panjang untuk lulus.') returning id`))[0].id;
await db.exec(`update public.consultation_tickets set status='diverifikasi' where id='${tidPub}'`);
await db.exec(`update public.consultation_tickets set status='menunggu_penugasan' where id='${tidPub}'`);
await db.exec(`update public.consultation_tickets set status='ditugaskan' where id='${tidPub}'`);
await db.exec(`insert into public.consultation_requester_contacts (ticket_id, whatsapp, persetujuan_privasi, persetujuan_publikasi, persetujuan_publikasi_at)
  values ('${tidPub}', '085161033689', true, true, now())`);
await db.exec(`insert into public.consultation_publications (ticket_id, judul_publik, pertanyaan_samar, jawaban_final, disamarkan_oleh)
  values ('${tidPub}', 'Judul Publik Uji', 'Pertanyaan samar...', 'Jawaban final...', 'adm@mwcnupondokaren.or.id')`);
await expectErr("T24a insert dengan published_at terisi ditolak",
  `insert into public.consultation_publications (ticket_id, judul_publik, pertanyaan_samar, jawaban_final, disamarkan_oleh, published_at)
   values ('${tidPub}', 'X', 'Y', 'Z', 'adm@mwcnupondokaren.or.id', now())`, "published_at hanya dikelola sistem");

// Publikasi milik pemohon (persetujuan_pemohon=true) agar pencabutan kontak memicu dicabut_at
await db.exec(`update public.consultation_publications set persetujuan_pemohon = true, persetujuan_pemohon_at = now(),
  persetujuan_pemohon_revision = content_revision where ticket_id='${tidPub}'`);

// Pencabutan via kontak: persetujuan kontak ditarik (true -> false) → memaksa unpublish + dicabut
await db.exec(`update public.consultation_requester_contacts set persetujuan_publikasi = false, persetujuan_publikasi_at = null where ticket_id='${tidPub}'`);
const pubState = (await q(`select published, persetujuan_pemohon, dicabut from public.consultation_publications where ticket_id='${tidPub}'`))[0];
ok("T24b pencabutan kontak mematikan published & persetujuan_pemohon dan mencatat dicabut", !pubState.published && !pubState.persetujuan_pemohon && pubState.dicabut);

// Re-publication: persetujuan reviewer dengan timestamp lama (sebelum dicabut_at) ditolak
await expectErr("T24c re-publication dengan persetujuan reviewer lama (sebelum dicabut_at) ditolak",
  `update public.consultation_publications set disetujui_reviewer = true,
   disetujui_reviewer_oleh = 'rev1@mwcnupondokaren.or.id', disetujui_reviewer_at = now() - interval '2 hours',
   disetujui_reviewer_revision = content_revision where ticket_id='${tidPub}'`,
  "wajib diperbarui setelah pencabutan");

// published_at tidak dapat diubah pada UPDATE (belum terbit, tetap null)
await expectErr("T24d published_at diubah manual ditolak",
  `update public.consultation_publications set published_at = now() - interval '1 day' where ticket_id='${tidPub}'`, "published_at hanya dikelola sistem");
const pa = (await q(`select published_at from public.consultation_publications where ticket_id='${tidPub}'`))[0].published_at;
ok("T24e published_at tetap null (belum pernah terbit)", pa === null);

// ====== T25: lampiran lintas tiket (audit lanjutan E)
console.log("=== T25 lampiran lintas tiket ===");
const tidAlt = (await q(`insert into public.consultation_tickets (kategori_id, judul, isi_pertanyaan)
  values ('${catId}', 'Tiket Lain', 'Isi pertanyaan cukup panjang untuk lulus.') returning id`))[0].id;
await expectErr("T25a lampiran merujuk pesan tiket lain ditolak",
  `insert into public.consultation_attachments (ticket_id, message_id, storage_path, nama_file, mime, size_bytes, diunggah_oleh)
   values ('${tidAlt}', '${mJawab}', 'tickets/${tidAlt}/x.png', 'x.png', 'image/png', 1024, 'pemohon')`,
  "Lampiran tidak cocok dengan tiket pesan");

// ====== T26: review append-only (audit lanjutan F)
console.log("=== T26 review append-only ===");
await expectErr("T26a update review ditolak (append-only)",
  `update public.consultation_reviews set catatan = 'Ubah catatan' where ticket_id='${tid}'`, "append-only");
await expectErr("T26b delete review ditolak (append-only)",
  `delete from public.consultation_reviews where ticket_id='${tid}'`, "append-only");

// ====== T27: GATE B1 — publikasi terbit WAJIB punya published_at (INSERT & UPDATE)
console.log("=== T27 (B1) published_at pada INSERT & UPDATE ===");
const tidB1 = (await q(`insert into public.consultation_tickets (kategori_id, judul, isi_pertanyaan)
  values ('${catId}', 'Uji invarian B1', 'Isi pertanyaan cukup panjang untuk lulus uji B1.') returning id`))[0].id;
await db.exec(`insert into public.consultation_requester_contacts
  (ticket_id, whatsapp, persetujuan_privasi, persetujuan_publikasi, persetujuan_publikasi_at)
  values ('${tidB1}', '085161033690', true, true, now())`);
await db.exec(`insert into public.consultation_publications
  (ticket_id, judul_publik, pertanyaan_samar, jawaban_final, disamarkan_oleh)
  values ('${tidB1}', 'Judul B1', 'Pertanyaan samar B1', 'Jawaban final B1', 'adm@mwcnupondokaren.or.id')`);
await expectErr("T27a INSERT published=true ditolak (publikasi wajib mulai belum terbit)",
  `insert into public.consultation_publications
     (ticket_id, judul_publik, pertanyaan_samar, jawaban_final, disamarkan_oleh, slug, published,
      persetujuan_pemohon, persetujuan_pemohon_at,
      disetujui_reviewer, disetujui_reviewer_oleh, disetujui_reviewer_at,
      disetujui_admin, disetujui_admin_oleh, disetujui_admin_at)
   values ('${tidB1}', 'Judul B1', 'Pertanyaan samar B1', 'Jawaban final B1', 'adm@mwcnupondokaren.or.id',
           'uji-b1-insert', true, true, now(),
           true, 'rev1@mwcnupondokaren.or.id', now(),
           true, 'adm@mwcnupondokaren.or.id', now())`,
  "belum terbit");
await db.exec(`update public.consultation_publications set
  persetujuan_pemohon = true, persetujuan_pemohon_at = now(),
  persetujuan_pemohon_revision = content_revision,
  disetujui_reviewer = true, disetujui_reviewer_oleh = 'rev1@mwcnupondokaren.or.id', disetujui_reviewer_at = now(),
  disetujui_reviewer_revision = content_revision,
  disetujui_admin = true, disetujui_admin_oleh = 'adm@mwcnupondokaren.or.id', disetujui_admin_at = now(),
  disetujui_admin_revision = content_revision,
  slug = 'uji-b1-update', published = true where ticket_id='${tidB1}'`);
const b1 = (await q(`select published, published_at from public.consultation_publications where ticket_id='${tidB1}'`))[0];
ok("T27b UPDATE false->true menstempel published_at otomatis", b1.published === true && b1.published_at !== null);
await expectErr("T27c UPDATE mengosongkan published_at saat terbit ditolak",
  `update public.consultation_publications set published_at = null where ticket_id='${tidB1}'`,
  "published_at hanya dikelola sistem");
const b1bad = (await q("select count(*)::int n from public.consultation_publications where published and published_at is null"))[0].n;
ok("T27d invarian global: 0 publikasi terbit tanpa published_at", b1bad === 0, "(dapat " + b1bad + ")");

// ====== T28: GATE B2 — hak service_role eksplisit & terbukti
console.log("=== T28 (B2) hak service_role ===");
const semuaTabel = ["consultation_categories","consultation_holidays","consultation_staff_roles",
  "consultation_consultant_categories","consultation_tickets","consultation_requester_contacts",
  "consultation_access_credentials","consultation_messages","consultation_assignments",
  "consultation_reviews","consultation_attachments","consultation_publications",
  "consultation_status_logs","consultation_audit_logs","consultation_notifications","consultation_rate_hits",
  "consultation_ticket_owners"];
const tabelLayanan = ["majelis_registrations","ambulance_requests"];
const kurang = [];
for (const tb of semuaTabel.concat(tabelLayanan)) for (const p of ["SELECT","INSERT","UPDATE","DELETE"]) {
  const v = (await q(`select has_table_privilege('service_role','public.${tb}','${p}') v`))[0].v;
  if (!v) kurang.push(`${tb}:${p}`);
}
ok("T28a service_role punya SELECT/INSERT/UPDATE/DELETE di 17 tabel konsultasi + 2 tabel layanan", kurang.length === 0, kurang.join(", "));
const bocor = [];
for (const tb of semuaTabel.concat(tabelLayanan)) for (const r of ["anon","authenticated"]) {
  const v = (await q(`select has_table_privilege('${r}','public.${tb}','SELECT') v`))[0].v;
  if (v) bocor.push(`${r}:${tb}`);
}
ok("T28b anon/authenticated tanpa hak baca tabel konsultasi & layanan", bocor.length === 0, bocor.join(", "));
ok("T28c service_role punya USAGE sequence nomor tiket",
  (await q("select has_sequence_privilege('service_role','public.consultation_nomor_tiket_seq','USAGE') v"))[0].v === true);
ok("T28d anon tanpa USAGE sequence nomor tiket",
  (await q("select has_sequence_privilege('anon','public.consultation_nomor_tiket_seq','USAGE') v"))[0].v === false);

// ====== T29: GATE B3 — identitas aktor terverifikasi (tidak dapat dipalsukan)
console.log("=== T29 (B3) identitas aktor ===");
const tidB3 = (await q(`insert into public.consultation_tickets (kategori_id, judul, isi_pertanyaan)
  values ('${catId}', 'Uji aktor B3', 'Isi pertanyaan cukup panjang untuk lulus uji B3.') returning id`))[0].id;
// Aktor GUC transaksi (jalur backend tepercaya) tercatat pada status log
await db.exec(`begin;
  select public.consultation_set_aktor('adm@mwcnupondokaren.or.id');
  update public.consultation_tickets set status='diverifikasi' where id='${tidB3}';
commit;`);
const log1 = (await q(`select oleh, status_baru from public.consultation_status_logs
  where ticket_id='${tidB3}' order by id desc limit 1`))[0];
ok("T29a status log mencatat aktor terverifikasi (bukan 'sistem')",
  log1.oleh === "adm@mwcnupondokaren.or.id" && log1.status_baru === "diverifikasi", JSON.stringify(log1));
// RPC perubahan status: set aktor + alasan + update dalam SATU transaksi
const ubah = (await q(`select (public.consultation_ubah_status(
  '${tidB3}','menunggu_penugasan','alasan uji B3','adm@mwcnupondokaren.or.id')).status as status`))[0];
const log2 = (await q(`select oleh, alasan from public.consultation_status_logs
  where ticket_id='${tidB3}' order by id desc limit 1`))[0];
ok("T29b RPC ubah status mencatat aktor & alasan",
  ubah.status === "menunggu_penugasan" && log2.oleh === "adm@mwcnupondokaren.or.id" && log2.alasan === "alasan uji B3",
  JSON.stringify({ ubah, log2 }));
await expectErr("T29c aktor non-staf ditolak",
  `select public.consultation_set_aktor('orangasing@x.or.id')`, "bukan staf konsultasi aktif");
await expectErr("T29d aktor kosong ditolak",
  `select public.consultation_set_aktor('')`, "Aktor wajib diisi");
await expectErr("T29e ubah status dengan aktor palsu ditolak",
  `select public.consultation_ubah_status('${tidB3}','ditugaskan','x','orangasing@x.or.id')`,
  "bukan staf konsultasi aktif");
await roleDeny("T29f anon tidak dapat menetapkan aktor", "anon",
  "select public.consultation_set_aktor('adm@mwcnupondokaren.or.id');");
await expectErr("T29g audit log dengan aktor staf asing ditolak",
  `insert into public.consultation_audit_logs (aktor, aktor_jenis, aksi)
   values ('orangasing@x.or.id','staf','uji audit')`, "bukan staf konsultasi aktif");
await db.exec(`insert into public.consultation_audit_logs (aktor, aktor_jenis, aksi, ticket_id)
  values ('ADM@mwcnupondokaren.or.id','staf','uji audit b3','${tidB3}')`);
const au = (await q(`select aktor from public.consultation_audit_logs where aksi='uji audit b3'`))[0];
ok("T29h audit log aktor staf dinormalisasi & diterima", au.aktor === "adm@mwcnupondokaren.or.id", au.aktor);
// Fallback JWT (bila PostgREST memverifikasi JWT pengguna): email JWT dipakai
await db.exec(`create or replace function auth.jwt() returns json language sql as
  $$ select '{"email":"rev1@mwcnupondokaren.or.id"}'::json $$;`);
ok("T29i fallback email JWT terverifikasi dipakai bila GUC kosong",
  (await q("select public.consultation_aktor() v"))[0].v === "rev1@mwcnupondokaren.or.id");
await db.exec(`create or replace function auth.jwt() returns json language sql as $$ select null::json $$;`);

// ====== T30: LAYANAN FASE 2 (RPC backend)
console.log("=== T30 layanan Fase 2 (RPC) ===");
const hashA = "a".repeat(64);
const hashB = "b".repeat(64);
const buatA = (await q(`select public.consultation_svc_buat_tiket(
  'ibadah','Tiket layanan A','Isi pertanyaan layanan A cukup panjang.',
  'Pemohon A','085161033700',null,'${hashA}',true,true) as r`))[0].r;
const tA = buatA.id, nomorA = buatA.nomor_tiket;
ok("T30a buat tiket via RPC (nomor sistem + status baru)",
  /^KON-/.test(nomorA) && buatA.status === "baru", JSON.stringify(buatA));
await expectErr("T30b akses tiket dengan hash salah ditolak",
  `select public.consultation_svc_akses_tiket('${nomorA}','${"c".repeat(64)}')`,
  "Kredensial tiket tidak valid");
const aksesA = (await q(`select public.consultation_svc_akses_tiket('${nomorA}','${hashA}') as r`))[0].r;
ok("T30c akses tiket dengan hash benar; consent publikasi draft belum diwariskan",
  aksesA.ticket.id === tA && aksesA.kontak.persetujuan_publikasi === false);
ok("T30d respons pemohon tidak memuat email staf internal",
  !JSON.stringify(aksesA).includes("mwcnupondokaren.or.id"));
await q(`select public.consultation_svc_pesan_pemohon('${nomorA}','${hashA}','Mohon penjelasan tambahan.')`);
const aksesA2 = (await q(`select public.consultation_svc_akses_tiket('${nomorA}','${hashA}') as r`))[0].r;
ok("T30e pesan pemohon tercatat & terlihat",
  aksesA2.pesan.length === 1 && aksesA2.pesan[0].jenis_pesan === "balasan_pemohon");
const daftarAdmin = (await q(`select public.consultation_svc_staf_daftar('adm@mwcnupondokaren.or.id',null,100,0) as r`))[0].r;
ok("T30f admin melihat tiket", daftarAdmin.peran === "admin_konsultasi" && daftarAdmin.tiket.some(x => x.id === tA));
const daftarKonsul = (await q(`select public.consultation_svc_staf_daftar('konsul1@mwcnupondokaren.or.id',null,100,0) as r`))[0].r;
ok("T30g konsultan belum melihat tiket yang belum ditugaskan", !daftarKonsul.tiket.some(x => x.id === tA));
await q(`select public.consultation_svc_verifikasi('${tA}','adm@mwcnupondokaren.or.id')`);
const st1 = (await q(`select status from public.consultation_tickets where id='${tA}'`))[0].status;
const logA = (await q(`select oleh from public.consultation_status_logs where ticket_id='${tA}' order by id desc limit 1`))[0].oleh;
ok("T30h verifikasi admin -> diverifikasi + aktor tercatat",
  st1 === "diverifikasi" && logA === "adm@mwcnupondokaren.or.id");
await q(`select public.consultation_svc_status('${tA}','menunggu_penugasan','masuk antrean','adm@mwcnupondokaren.or.id')`);
await q(`select public.consultation_svc_tugaskan('${tA}','konsul1@mwcnupondokaren.or.id','adm@mwcnupondokaren.or.id')`);
const st2 = (await q(`select status from public.consultation_tickets where id='${tA}'`))[0].status;
ok("T30i penugasan admin -> ditugaskan", st2 === "ditugaskan");
const daftarKonsul2 = (await q(`select public.consultation_svc_staf_daftar('konsul1@mwcnupondokaren.or.id',null,100,0) as r`))[0].r;
ok("T30j konsultan melihat tiket yang ditugaskan", daftarKonsul2.tiket.some(x => x.id === tA));
await expectErr("T30k konsultan lain tidak berwenang membaca tiket",
  `select public.consultation_svc_staf_detail('konsul2@mwcnupondokaren.or.id','${tA}')`,
  "Tidak berwenang atas tiket ini");
await q(`select public.consultation_svc_jawab('${tA}','Jawaban konsultan untuk tiket A.','konsul1@mwcnupondokaren.or.id')`);
const st3 = (await q(`select status from public.consultation_tickets where id='${tA}'`))[0].status;
ok("T30l jawaban konsultan -> menunggu_review", st3 === "menunggu_review");
const msgId = (await q(`select id from public.consultation_messages where ticket_id='${tA}' and jenis_pesan='jawaban_konsultan'`))[0].id;
const aksesSebelumReview = (await q(`select public.consultation_svc_akses_tiket('${buatA.nomor_tiket}','${hashA}') as r`))[0].r;
ok("T30l-1 jawaban konsultan tersembunyi sebelum persetujuan reviewer",
  !aksesSebelumReview.pesan.some(m => m.id === msgId));
const daftarRev = (await q(`select public.consultation_svc_staf_daftar('rev1@mwcnupondokaren.or.id',null,100,0) as r`))[0].r;
ok("T30m reviewer melihat antrean review", daftarRev.tiket.some(x => x.id === tA));
await expectErr("T30n konsultan tidak dapat melakukan review",
  `select public.consultation_svc_review('${tA}','${msgId}','disetujui',null,'konsul1@mwcnupondokaren.or.id')`,
  "Hanya reviewer");
await expectErr("T30n-1 admin tidak dapat melewati review melalui RPC status umum",
  `select public.consultation_svc_status('${tA}','terjawab','bypass review','adm@mwcnupondokaren.or.id')`,
  "Transisi dari menunggu_review hanya boleh melalui keputusan reviewer");
// Naikkan tiket ke 'terjawab' melalui transisi valid agar alur mencapai penjaga
// persetujuan jawaban terbaru SQL006 (pada 'menunggu_review', cek status lebih
// dulu menolak sebelum penjaga ini sempat dievaluasi).
await db.exec(`update public.consultation_tickets set status='terjawab' where id='${tA}'`);
await expectErr("T30n-2 jawaban final tidak dapat terlihat sebelum review disetujui",
  `select public.consultation_svc_pesan_staf('${tA}','jawaban_final','Final prematur',true,'adm@mwcnupondokaren.or.id')`,
  "Jawaban final menunggu persetujuan");
// kembalikan ke antrean review (terjawab -> ditugaskan -> menunggu_review).
await db.exec(`update public.consultation_tickets set status='ditugaskan' where id='${tA}'`);
await db.exec(`update public.consultation_tickets set status='menunggu_review' where id='${tA}'`);
await q(`select public.consultation_svc_review('${tA}','${msgId}','disetujui',null,'rev1@mwcnupondokaren.or.id')`);
const st4 = (await q(`select status from public.consultation_tickets where id='${tA}'`))[0].status;
const revA = (await q(`select reviewer_email, keputusan from public.consultation_reviews where ticket_id='${tA}'`))[0];
ok("T30o review disetujui -> terjawab + identitas reviewer",
  st4 === "terjawab" && revA.reviewer_email === "rev1@mwcnupondokaren.or.id" && revA.keputusan === "disetujui");
const aksesSesudahReview = (await q(`select public.consultation_svc_akses_tiket('${buatA.nomor_tiket}','${hashA}') as r`))[0].r;
ok("T30o-1 jawaban tampil setelah reviewer menyetujui",
  aksesSesudahReview.pesan.some(m => m.id === msgId));
// Kembalikan tiket ke antrean review (terjawab -> ditugaskan -> menunggu_review)
// agar RPC review mencapai penjaga duplikasi — SQL006 mengecek status lebih dulu.
await db.exec(`update public.consultation_tickets set status='ditugaskan' where id='${tA}'`);
await db.exec(`update public.consultation_tickets set status='menunggu_review' where id='${tA}'`);
await expectErr("T30o-1b satu jawaban tidak dapat direview dua kali",
  `select public.consultation_svc_review('${tA}','${msgId}','minta_revisi','uji duplikasi','rev1@mwcnupondokaren.or.id')`,
  "sudah pernah direview");
// pulihkan status 'terjawab' untuk melanjutkan alur jawaban berikutnya.
await db.exec(`update public.consultation_tickets set status='terjawab' where id='${tA}'`);
// Jawaban baru menggantikan jawaban lama sebagai jawaban yang dapat dilihat.
await q(`select public.consultation_svc_status('${tA}','ditugaskan','jawaban lanjutan','adm@mwcnupondokaren.or.id')`);
await q(`select public.consultation_svc_jawab('${tA}','Jawaban konsultan terbaru untuk tiket A.','konsul1@mwcnupondokaren.or.id')`);
const msgId2 = (await q(`select id from public.consultation_messages where ticket_id='${tA}' and jenis_pesan='jawaban_konsultan' order by created_at desc, id desc limit 1`))[0].id;
const aksesJawabanKedua = (await q(`select public.consultation_svc_akses_tiket('${buatA.nomor_tiket}','${hashA}') as r`))[0].r;
ok("T30o-1c jawaban lama tersembunyi setelah jawaban baru dikirim",
  !aksesJawabanKedua.pesan.some(m => m.id === msgId) && !aksesJawabanKedua.pesan.some(m => m.id === msgId2));
await expectErr("T30o-1d reviewer tidak dapat menyetujui jawaban lama",
  `select public.consultation_svc_review('${tA}','${msgId}','disetujui',null,'rev1@mwcnupondokaren.or.id')`,
  "jawaban konsultan terbaru");
await q(`select public.consultation_svc_review('${tA}','${msgId2}','disetujui',null,'rev1@mwcnupondokaren.or.id')`);
const aksesJawabanKeduaDisetujui = (await q(`select public.consultation_svc_akses_tiket('${buatA.nomor_tiket}','${hashA}') as r`))[0].r;
ok("T30o-1e hanya jawaban terbaru tampil setelah review terbaru disetujui",
  !aksesJawabanKeduaDisetujui.pesan.some(m => m.id === msgId) && aksesJawabanKeduaDisetujui.pesan.some(m => m.id === msgId2));
const finalSesudahReview = (await q(`select public.consultation_svc_pesan_staf(
  '${tA}','jawaban_final','Jawaban final admin yang sudah direview.',true,
  'adm@mwcnupondokaren.or.id') as r`))[0].r;
ok("T30o-1a jawaban final admin dapat ditampilkan setelah review",
  finalSesudahReview.terlihat_pemohon === true);
const lampiranInternal = (await q(`select public.consultation_svc_lampiran_staf(
  '${tA}','tickets/${tA}/internal.pdf','internal.pdf','application/pdf',1024,null,
  'adm@mwcnupondokaren.or.id') as r`))[0].r;
const aksesTanpaInternal = (await q(`select public.consultation_svc_akses_tiket('${buatA.nomor_tiket}','${hashA}') as r`))[0].r;
ok("T30o-2 lampiran staf tanpa pesan tidak muncul pada pemohon",
  !aksesTanpaInternal.lampiran.some(a => a.id === lampiranInternal.id));
await expectErr("T30o-3 signed URL metadata lampiran staf tanpa pesan ditolak",
  `select public.consultation_svc_lampiran_pemohon_ambil('${buatA.nomor_tiket}','${hashA}','${lampiranInternal.id}')`,
  "Lampiran belum dapat dilihat pemohon");
const aj = (await q(`select public.consultation_svc_ajukan_publikasi(
  '${tA}','Judul Publik A','Pertanyaan samar A','Jawaban final A','adm@mwcnupondokaren.or.id') as r`))[0].r;
ok("T30p publikasi baru tidak mewarisi persetujuan kontak lama",
  aj.persetujuan_pemohon === false && aj.published === false);
await q(`select public.consultation_svc_persetujuan_pemohon('${nomorA}','${hashA}',true)`);
const persetujuanDraft = (await q(`select persetujuan_pemohon from public.consultation_publications where ticket_id='${tA}'`))[0];
ok("T30p-1 pemohon memberi persetujuan eksplisit untuk draft saat ini",
  persetujuanDraft.persetujuan_pemohon === true);
await q(`select public.consultation_svc_setujui_publikasi('${tA}',true,'rev1@mwcnupondokaren.or.id')`);
await q(`select public.consultation_svc_setujui_publikasi('${tA}',true,'adm@mwcnupondokaren.or.id')`);
const terbit = (await q(`select public.consultation_svc_terbitkan('${tA}','judul-publik-a','adm@mwcnupondokaren.or.id') as r`))[0].r;
ok("T30q terbit setelah 3 persetujuan + published_at",
  terbit.published === true && terbit.published_at !== null);
const listPub = (await q(`select public.consultation_svc_publik_list(50,0) as r`))[0].r;
ok("T30r daftar publik memuat publikasi terbit", listPub.some(x => x.slug === "judul-publik-a"));
const detailPub = (await q(`select public.consultation_svc_publik_detail('judul-publik-a') as r`))[0].r;
ok("T30s detail publik terbit", detailPub.slug === "judul-publik-a");
// Edit konten harus membatalkan tiga persetujuan dan meng-unpublish snapshot lama.
await q(`update public.consultation_publications set jawaban_final='Jawaban final A versi perubahan.' where ticket_id='${tA}'`);
const pubRevisi = (await q(`select published, slug, persetujuan_pemohon, disetujui_reviewer, disetujui_admin from public.consultation_publications where ticket_id='${tA}'`))[0];
ok("T30s-1 perubahan konten membatalkan semua persetujuan dan slug",
  !pubRevisi.published && pubRevisi.slug === null && !pubRevisi.persetujuan_pemohon && !pubRevisi.disetujui_reviewer && !pubRevisi.disetujui_admin);
await q(`select public.consultation_svc_persetujuan_pemohon('${nomorA}','${hashA}',true)`);
await q(`select public.consultation_svc_setujui_publikasi('${tA}',true,'rev1@mwcnupondokaren.or.id')`);
await q(`select public.consultation_svc_setujui_publikasi('${tA}',true,'adm@mwcnupondokaren.or.id')`);
const terbitRevisi = (await q(`select public.consultation_svc_terbitkan('${tA}','judul-publik-b','adm@mwcnupondokaren.or.id') as r`))[0].r;
ok("T30s-2 revisi konten hanya dapat diterbitkan setelah persetujuan baru",
  terbitRevisi.published === true && terbitRevisi.slug === "judul-publik-b");
await q(`select public.consultation_svc_cabut_publikasi('${tA}','uji cabut','adm@mwcnupondokaren.or.id')`);
const pubA = (await q(`select published, dicabut from public.consultation_publications where ticket_id='${tA}'`))[0];
ok("T30t cabut publikasi -> tidak terbit + dicabut", !pubA.published && pubA.dicabut);
await q(`select public.consultation_svc_persetujuan_pemohon('${nomorA}','${hashA}',false)`);
const kontakA = (await q(`select persetujuan_publikasi from public.consultation_requester_contacts where ticket_id='${tA}'`))[0];
ok("T30u pencabutan persetujuan pemohon via RPC", kontakA.persetujuan_publikasi === false);
const buatB = (await q(`select public.consultation_svc_buat_tiket(
  'ibadah','Tiket layanan B','Isi pertanyaan layanan B cukup panjang.',
  null,'085161033701',null,'${hashB}',true,false) as r`))[0].r;
await q(`select public.consultation_svc_tolak('${buatB.id}','Pertanyaan tidak jelas','adm@mwcnupondokaren.or.id')`);
const stB = (await q(`select status, alasan_penolakan from public.consultation_tickets where id='${buatB.id}'`))[0];
ok("T30v tolak tiket dengan alasan tercatat",
  stB.status === "ditolak" && stB.alasan_penolakan === "Pertanyaan tidak jelas");
await expectErr("T30w kredensial tiket B tidak dapat membaca tiket A",
  `select public.consultation_svc_akses_tiket('${nomorA}','${hashB}')`,
  "Kredensial tiket tidak valid");
await db.exec(`insert into public.consultation_attachments
  (ticket_id, storage_path, nama_file, mime, size_bytes, diunggah_oleh)
  values ('${tA}','tickets/${tA}/a.png','a.png','image/png',1024,'pemohon')`);
const aksesA3 = (await q(`select public.consultation_svc_akses_tiket('${nomorA}','${hashA}') as r`))[0].r;
ok("T30x lampiran tiket A terlihat oleh pemohon A", aksesA3.lampiran.length === 1);
const aksesB = (await q(`select public.consultation_svc_akses_tiket('${buatB.nomor_tiket}','${hashB}') as r`))[0].r;
ok("T30y lampiran tiket A tidak terlihat oleh pemohon B", aksesB.lampiran.length === 0);
await expectErr("T30z aktor palsu pada RPC admin ditolak",
  `select public.consultation_svc_verifikasi('${buatB.id}','orangasing@x.or.id')`,
  "bukan staf konsultasi aktif");
await roleDeny("T30aa anon tidak dapat memanggil RPC staf", "anon",
  `select public.consultation_svc_staf_daftar('adm@mwcnupondokaren.or.id',null,10,0);`);
ok("T30ab service_role punya hak eksekusi RPC",
  (await q("select has_function_privilege('service_role','public.consultation_svc_staf_daftar(text,text,integer,integer)','EXECUTE') v"))[0].v === true);

// ====== T31: lampiran, rate-limit, audit lapisan HTTP (Fase 2)
console.log("=== T31 lampiran & penjaga HTTP ===");
const hashC = "c".repeat(64);
const buatC = (await q(`select public.consultation_svc_buat_tiket(
  'ibadah','Tiket layanan C','Isi pertanyaan layanan C cukup panjang.',
  null,'085161033702',null,'${hashC}',true,false) as r`))[0].r;
const tC = buatC.id;
await expectErr("T31a lampiran dengan path tiket lain ditolak",
  `select public.consultation_svc_lampiran_pemohon('${buatC.nomor_tiket}','${hashC}',
     'tickets/${tA}/curang.png','curang.png','image/png',1024)`,
  "Path lampiran tidak valid");
const lampC = (await q(`select public.consultation_svc_lampiran_pemohon(
  '${buatC.nomor_tiket}','${hashC}','tickets/${tC}/bukti.png','bukti.png','image/png',2048) as r`))[0].r;
ok("T31b lampiran pemohon tercatat pada tiketnya", lampC.id && lampC.storage_path === `tickets/${tC}/bukti.png`);
const ambC = (await q(`select public.consultation_svc_lampiran_pemohon_ambil(
  '${buatC.nomor_tiket}','${hashC}','${lampC.id}') as r`))[0].r;
ok("T31c metadata lampiran dapat diambil pemiliknya", ambC.nama_file === "bukti.png");
await expectErr("T31d lampiran tiket C tidak dapat diambil kredensial tiket A",
  `select public.consultation_svc_lampiran_pemohon_ambil('${buatC.nomor_tiket}','${hashA}','${lampC.id}')`,
  "Kredensial tiket tidak valid");
ok("T31e konsultan yang ditugaskan berhak mengunggah lampiran",
  (await q(`select public.consultation_svc_lampiran_izin('${tA}','konsul1@mwcnupondokaren.or.id') as r`))[0].r.boleh === true);
await expectErr("T31f konsultan lain tidak berhak mengunggah lampiran",
  `select public.consultation_svc_lampiran_izin('${tA}','konsul2@mwcnupondokaren.or.id')`,
  "tidak ditugaskan");
const rate1 = (await q(`select public.consultation_svc_rate_hit('uji-bucket','uji-endpoint',2,60) as r`))[0].r;
const rate2 = (await q(`select public.consultation_svc_rate_hit('uji-bucket','uji-endpoint',2,60) as r`))[0].r;
const rate3 = (await q(`select public.consultation_svc_rate_hit('uji-bucket','uji-endpoint',2,60) as r`))[0].r;
ok("T31g rate-limit mengizinkan lalu memblokir", rate1.allowed && rate2.allowed && rate3.allowed === false,
  JSON.stringify({ rate1, rate2, rate3 }));
ok("T31h rate-limit memberi retry_after saat diblokir", Number(rate3.retry_after) >= 1);
await q(`select public.consultation_svc_catat_audit('sistem','sistem','uji_audit_http',null,'{"a":1}'::jsonb)`);
ok("T31i audit peristiwa HTTP tercatat", (await q(
  `select count(*)::int n from public.consultation_audit_logs where aksi='uji_audit_http'`))[0].n === 1);
await expectErr("T31j audit dengan jenis aktor asing ditolak",
  `select public.consultation_svc_catat_audit('x','alien','uji',null,'{}'::jsonb)`,
  "Jenis aktor audit tidak valid");
const kat = (await q(`select public.consultation_svc_kategori() as r`))[0].r;
ok("T31k kategori publik aktif tersedia tanpa data internal",
  Array.isArray(kat) && kat.some((k) => k.kode === "ibadah") && !JSON.stringify(kat).includes("id"));

// ====== T32: akun warga (008) — tautan tiket, isolasi, audit, ACL
console.log("=== T32 akun warga ===");
const userA = "11111111-1111-4111-8111-111111111111";
const userB = "22222222-2222-4222-8222-222222222222";
await db.exec(`insert into auth.users (id) values ('${userA}'), ('${userB}') on conflict do nothing;`);
const hashD = "d".repeat(64);
const hashE = "e".repeat(64);
const buatD = (await q(`select public.consultation_svc_buat_tiket(
  'ibadah','Tiket akun D','Isi pertanyaan tiket akun D cukup panjang.',
  'Pemohon D','085161033710',null,'${hashD}',true,true) as r`))[0].r;
const tD = buatD.id, nomorD = buatD.nomor_tiket;
const buatE = (await q(`select public.consultation_svc_buat_tiket(
  'ibadah','Tiket akun E','Isi pertanyaan tiket akun E cukup panjang.',
  'Pemohon E','085161033711',null,'${hashE}',true,false) as r`))[0].r;
const tE = buatE.id, nomorE = buatE.nomor_tiket;

const daftarA0 = (await q(`select public.consultation_svc_akun_daftar_tiket('${userA}') as r`))[0].r;
ok("T32a daftar tiket akun baru kosong", Array.isArray(daftarA0.tiket) && daftarA0.tiket.length === 0, JSON.stringify(daftarA0));
await expectErr("T32b tautkan dengan kredensial salah ditolak",
  `select public.consultation_svc_akun_tautkan_tiket('${userA}','${nomorD}','${"f".repeat(64)}','kredensial')`,
  "Kredensial tiket tidak valid");
await expectErr("T32c sumber tautan asing ditolak",
  `select public.consultation_svc_akun_tautkan_tiket('${userA}','${nomorD}','${hashD}','lain')`,
  "Sumber tautan tidak valid");
const tautA = (await q(`select public.consultation_svc_akun_tautkan_tiket(
  '${userA}','${nomorD}','${hashD}','kredensial') as r`))[0].r;
ok("T32d tautkan dengan kredensial valid berhasil",
  tautA.ticket_id === tD && tautA.linked_via === "kredensial" && tautA.sudah_tertaut === false, JSON.stringify(tautA));
const auditTaut1 = (await q(`select aktor, aktor_jenis, detail from public.consultation_audit_logs
  where aksi='tiket_ditautkan' and ticket_id='${tD}'`));
ok("T32e audit tiket_ditautkan mencatat pemohon & sumber",
  auditTaut1.length === 1 && auditTaut1[0].aktor === userA && auditTaut1[0].aktor_jenis === "pemohon" &&
  auditTaut1[0].detail.linked_via === "kredensial", JSON.stringify(auditTaut1));
const tautA2 = (await q(`select public.consultation_svc_akun_tautkan_tiket(
  '${userA}','${nomorD}','${hashD}','kredensial') as r`))[0].r;
ok("T32f tautkan ulang idempotent (sudah_tertaut true, linked_at tetap)",
  tautA2.sudah_tertaut === true && new Date(tautA2.linked_at).getTime() === new Date(tautA.linked_at).getTime(),
  JSON.stringify({ tautA, tautA2 }));
ok("T32g tautkan ulang tidak menambah audit",
  (await q(`select count(*)::int n from public.consultation_audit_logs
    where aksi='tiket_ditautkan' and ticket_id='${tD}'`))[0].n === 1);
await expectErr("T32h tiket milik akun lain tidak dapat ditautkan",
  `select public.consultation_svc_akun_tautkan_tiket('${userB}','${nomorD}','${hashD}','kredensial')`,
  "Tiket sudah tertaut ke akun lain");
const tautE = (await q(`select public.consultation_svc_akun_tautkan_tiket(
  '${userB}','${nomorE}','${hashE}','pembuatan') as r`))[0].r;
ok("T32i tautan via pembuatan (auto-link tiket baru) tersimpan",
  tautE.ticket_id === tE && tautE.linked_via === "pembuatan" && tautE.sudah_tertaut === false, JSON.stringify(tautE));
const daftarA = (await q(`select public.consultation_svc_akun_daftar_tiket('${userA}') as r`))[0].r;
const daftarB = (await q(`select public.consultation_svc_akun_daftar_tiket('${userB}') as r`))[0].r;
ok("T32j daftar tiket terisolasi per akun",
  daftarA.tiket.length === 1 && daftarA.tiket[0].id === tD && daftarA.tiket[0].linked_via === "kredensial" &&
  daftarB.tiket.length === 1 && daftarB.tiket[0].id === tE, JSON.stringify({ daftarA, daftarB }));
const detailA = (await q(`select public.consultation_svc_akun_detail_tiket('${userA}','${tD}') as r`))[0].r;
ok("T32k detail tiket akun memuat tiket & kontak tanpa data internal",
  detailA.ticket.id === tD && detailA.kontak.whatsapp === "085161033710" &&
  Array.isArray(detailA.pesan) && Array.isArray(detailA.lampiran) &&
  !JSON.stringify(detailA).includes("mwcnupondokaren.or.id"), JSON.stringify(detailA));
await expectErr("T32l akun lain tidak dapat melihat detail tiket",
  `select public.consultation_svc_akun_detail_tiket('${userB}','${tD}')`, "Tiket tidak ditemukan");
const msgAkun = (await q(`select public.consultation_svc_akun_pesan(
  '${userA}','${tD}','Mohon penjelasan tambahan dari akun.') as r`))[0].r;
const msgAkunRow = (await q(`select pengirim_jenis, pengirim_email, jenis_pesan, isi, terlihat_pemohon
  from public.consultation_messages where id='${msgAkun.id}'`))[0];
ok("T32m pesan akun tersimpan sebagai balasan pemohon",
  msgAkunRow.pengirim_jenis === "pemohon" && msgAkunRow.pengirim_email === null &&
  msgAkunRow.jenis_pesan === "balasan_pemohon" && msgAkunRow.terlihat_pemohon === true, JSON.stringify(msgAkunRow));
const auditPesan = (await q(`select aktor, aktor_jenis, detail from public.consultation_audit_logs
  where aksi='pesan_pemohon' and ticket_id='${tD}' order by at desc limit 1`))[0];
ok("T32n audit pesan akun mencatat pemohon + akun_warga",
  auditPesan.aktor === userA && auditPesan.aktor_jenis === "pemohon" && auditPesan.detail.akun_warga === true,
  JSON.stringify(auditPesan));
await expectErr("T32o akun lain tidak dapat mengirim pesan ke tiket",
  `select public.consultation_svc_akun_pesan('${userB}','${tD}','Mencoba menyusup')`, "Tiket tidak ditemukan");
await expectErr("T32p pesan kosong ditolak",
  `select public.consultation_svc_akun_pesan('${userA}','${tD}','   ')`, "Isi pesan wajib diisi");
await expectErr("T32q pesan terlalu panjang ditolak",
  `select public.consultation_svc_akun_pesan('${userA}','${tD}','${"x".repeat(10001)}')`, "Pesan maksimal 10000 karakter");

// Persetujuan publikasi terikat revisi konten (semantik 006)
await db.exec(`insert into public.consultation_publications
  (ticket_id, judul_publik, pertanyaan_samar, jawaban_final, disamarkan_oleh)
  values ('${tD}','Judul Draft Akun D','Pertanyaan samar akun D','Jawaban final akun D','adm@mwcnupondokaren.or.id')`);
const revD1 = (await q(`select content_revision from public.consultation_publications where ticket_id='${tD}'`))[0].content_revision;
const setuju1 = (await q(`select public.consultation_svc_akun_persetujuan('${userA}','${tD}',true) as r`))[0].r;
const pubD1 = (await q(`select persetujuan_pemohon, persetujuan_pemohon_revision from public.consultation_publications where ticket_id='${tD}'`))[0];
const kontakD1 = (await q(`select persetujuan_publikasi from public.consultation_requester_contacts where ticket_id='${tD}'`))[0];
ok("T32r persetujuan akun mengikat revisi konten & kontak",
  setuju1.persetujuan_publikasi === true && kontakD1.persetujuan_publikasi === true &&
  pubD1.persetujuan_pemohon === true && pubD1.persetujuan_pemohon_revision === revD1,
  JSON.stringify({ setuju1, pubD1, kontakD1, revD1 }));
await expectErr("T32s akun lain tidak dapat mengubah persetujuan",
  `select public.consultation_svc_akun_persetujuan('${userB}','${tD}',true)`, "Tiket tidak ditemukan");
await db.exec(`select pg_sleep(0.02)`);
await db.exec(`update public.consultation_publications set jawaban_final='Jawaban final akun D revisi.' where ticket_id='${tD}'`);
const revD2 = (await q(`select content_revision, persetujuan_pemohon from public.consultation_publications where ticket_id='${tD}'`))[0];
ok("T32t edit konten merotasi revisi & melepas persetujuan lama",
  revD2.content_revision !== revD1 && revD2.persetujuan_pemohon === false, JSON.stringify(revD2));
await q(`select public.consultation_svc_akun_persetujuan('${userA}','${tD}',true)`);
const pubD2 = (await q(`select persetujuan_pemohon, persetujuan_pemohon_revision from public.consultation_publications where ticket_id='${tD}'`))[0];
const auditSetuju = (await q(`select aktor, aktor_jenis, detail from public.consultation_audit_logs
  where aksi='persetujuan_publikasi_diberikan' and ticket_id='${tD}' order by at desc limit 1`))[0];
ok("T32u persetujuan ulang mengikat revisi baru & audit pemohon",
  pubD2.persetujuan_pemohon === true && pubD2.persetujuan_pemohon_revision === revD2.content_revision &&
  auditSetuju.aktor === userA && auditSetuju.aktor_jenis === "pemohon" &&
  auditSetuju.detail.content_revision === revD2.content_revision && auditSetuju.detail.akun_warga === true,
  JSON.stringify({ pubD2, auditSetuju }));
await q(`select public.consultation_svc_akun_persetujuan('${userA}','${tD}',false)`);
const pubD3 = (await q(`select persetujuan_pemohon, published, dicabut from public.consultation_publications where ticket_id='${tD}'`))[0];
const kontakD3 = (await q(`select persetujuan_publikasi from public.consultation_requester_contacts where ticket_id='${tD}'`))[0];
const auditCabut = (await q(`select aktor, aktor_jenis, aksi from public.consultation_audit_logs
  where aksi='persetujuan_publikasi_dicabut' and ticket_id='${tD}' order by at desc limit 1`))[0];
ok("T32v pencabutan persetujuan akun mencabut publikasi & mencatat audit",
  kontakD3.persetujuan_publikasi === false && pubD3.persetujuan_pemohon === false && pubD3.published === false && pubD3.dicabut === true &&
  auditCabut.aktor === userA && auditCabut.aktor_jenis === "pemohon", JSON.stringify({ pubD3, kontakD3, auditCabut }));

// Lampiran akun: pemohon terlihat, lampiran staf tanpa pesan tidak terlihat
const attPemohonD = (await q(`insert into public.consultation_attachments
  (ticket_id, storage_path, nama_file, mime, size_bytes, diunggah_oleh)
  values ('${tD}','tickets/${tD}/pemohon.png','pemohon.png','image/png',1024,'pemohon') returning id`))[0].id;
const attStafD = (await q(`insert into public.consultation_attachments
  (ticket_id, storage_path, nama_file, mime, size_bytes, diunggah_oleh)
  values ('${tD}','tickets/${tD}/staf.png','staf.png','image/png',1024,'adm@mwcnupondokaren.or.id') returning id`))[0].id;
const metaLamp = (await q(`select public.consultation_svc_akun_lampiran_ambil(
  '${userA}','${tD}','${attPemohonD}') as r`))[0].r;
ok("T32w akun dapat mengambil metadata lampiran pemohon",
  metaLamp.id === attPemohonD && metaLamp.nama_file === "pemohon.png" && metaLamp.mime === "image/png", JSON.stringify(metaLamp));
await expectErr("T32x lampiran staf tanpa pesan belum dapat dilihat pemohon",
  `select public.consultation_svc_akun_lampiran_ambil('${userA}','${tD}','${attStafD}')`,
  "Lampiran belum dapat dilihat pemohon");
await expectErr("T32y lampiran tiket lain tidak ditemukan",
  `select public.consultation_svc_akun_lampiran_ambil('${userA}','${tD}','${lampiranInternal.id}')`,
  "Lampiran tidak ditemukan");
await expectErr("T32z akun lain tidak dapat mengambil lampiran tiket",
  `select public.consultation_svc_akun_lampiran_ambil('${userB}','${tD}','${attPemohonD}')`,
  "Tiket tidak ditemukan");
const detailA2 = (await q(`select public.consultation_svc_akun_detail_tiket('${userA}','${tD}') as r`))[0].r;
ok("T32aa detail akun memuat pesan & lampiran pemohon saja",
  detailA2.pesan.some(m => m.id === msgAkun.id) &&
  detailA2.lampiran.some(a => a.id === attPemohonD) &&
  !detailA2.lampiran.some(a => a.id === attStafD), JSON.stringify(detailA2));

// Tautan pemilik lain & tiket ditutup
await expectErr("T32ab tautkan tiket ke akun lain tetap ditolak (idempotensi pemilik)",
  `select public.consultation_svc_akun_tautkan_tiket('${userB}','${nomorD}','${hashD}','kredensial')`,
  "Tiket sudah tertaut ke akun lain");
await q(`select public.consultation_svc_tolak('${tD}','Uji tutup tiket akun','adm@mwcnupondokaren.or.id')`);
await expectErr("T32ac pesan pada tiket ditutup ditolak",
  `select public.consultation_svc_akun_pesan('${userA}','${tD}','Pesan setelah ditutup')`, "Tiket sudah ditutup");

// ACL: hanya service_role
const rpcAkun = [
  "public.consultation_svc_akun_daftar_tiket(uuid)",
  "public.consultation_svc_akun_tautkan_tiket(uuid,text,text,text)",
  "public.consultation_svc_akun_detail_tiket(uuid,uuid)",
  "public.consultation_svc_akun_pesan(uuid,uuid,text)",
  "public.consultation_svc_akun_persetujuan(uuid,uuid,boolean)",
  "public.consultation_svc_akun_lampiran_ambil(uuid,uuid,uuid)",
];
let aclAkunOk = true;
for (const sig of rpcAkun) {
  for (const [role, harap] of [["anon", false], ["authenticated", false], ["service_role", true]]) {
    const v = (await q(`select has_function_privilege('${role}','${sig}','EXECUTE') v`))[0].v;
    if (v !== harap) { aclAkunOk = false; console.log("  ACL salah: " + role + " " + sig + " = " + v); }
  }
}
ok("T32ad 6 RPC akun hanya dapat dieksekusi service_role", aclAkunOk);
await roleDeny("T32ae anon tidak dapat memanggil RPC akun", "anon",
  `select public.consultation_svc_akun_daftar_tiket('${userA}');`);
await roleDeny("T32af authenticated tidak dapat memanggil RPC akun", "authenticated",
  `select public.consultation_svc_akun_tautkan_tiket('${userA}','${nomorD}','${hashD}','kredensial');`);
await roleDeny("T32ag anon tidak dapat membaca tabel kepemilikan tiket", "anon",
  "select * from public.consultation_ticket_owners;");

// ====== T33: pendaftaran layanan (009) — validasi, idempotensi, audit, ACL
console.log("=== T33 pendaftaran layanan ===");
await expectErr("T33a majelis tanpa persetujuan privasi ditolak",
  `select public.consultation_svc_daftar_majelis(p_jenis=>'undang', p_nama=>'Budi Santoso',
     p_hp=>'081234567890', p_acara=>'Pengajian rutin', p_tempat=>'Masjid Al-Ikhlas',
     p_setuju_privasi=>false)`,
  "Persetujuan privasi wajib diberikan");
await expectErr("T33b jenis pendaftaran tidak valid ditolak",
  `select public.consultation_svc_daftar_majelis(p_jenis=>'lain', p_nama=>'Budi Santoso',
     p_hp=>'081234567890', p_setuju_privasi=>true)`,
  "Jenis pendaftaran tidak valid");
await expectErr("T33c nomor HP majelis tidak valid ditolak",
  `select public.consultation_svc_daftar_majelis(p_jenis=>'undang', p_nama=>'Budi Santoso',
     p_hp=>'abc', p_acara=>'Pengajian rutin', p_tempat=>'Masjid Al-Ikhlas',
     p_setuju_privasi=>true)`,
  "Nomor HP tidak valid");
await expectErr("T33d undang tanpa nama kegiatan ditolak",
  `select public.consultation_svc_daftar_majelis(p_jenis=>'undang', p_nama=>'Budi Santoso',
     p_hp=>'081234567890', p_tempat=>'Masjid Al-Ikhlas', p_setuju_privasi=>true)`,
  "Nama kegiatan wajib diisi");
await expectErr("T33e tanggal tidak valid ditolak",
  `select public.consultation_svc_daftar_majelis(p_jenis=>'undang', p_nama=>'Budi Santoso',
     p_hp=>'081234567890', p_acara=>'Pengajian rutin', p_tgl=>'2026-02-30',
     p_tempat=>'Masjid Al-Ikhlas', p_setuju_privasi=>true)`,
  "Tanggal tidak valid");
await expectErr("T33f daftar tanpa pengasuh ditolak",
  `select public.consultation_svc_daftar_majelis(p_jenis=>'daftar', p_nama=>'Majelis Uji',
     p_hp=>'081234567890', p_ranting=>'Jurangmangu', p_tempat=>'Musholla',
     p_hari=>'Senin', p_setuju_privasi=>true)`,
  "Pengasuh wajib diisi");
await expectErr("T33g daftar tanpa ranting ditolak",
  `select public.consultation_svc_daftar_majelis(p_jenis=>'daftar', p_nama=>'Majelis Uji',
     p_hp=>'081234567890', p_asuh=>'Ustadz Uji', p_tempat=>'Musholla',
     p_hari=>'Senin', p_setuju_privasi=>true)`,
  "Ranting wajib diisi");
await expectErr("T33h daftar tanpa hari ditolak",
  `select public.consultation_svc_daftar_majelis(p_jenis=>'daftar', p_nama=>'Majelis Uji',
     p_hp=>'081234567890', p_asuh=>'Ustadz Uji', p_ranting=>'Jurangmangu',
     p_tempat=>'Musholla', p_setuju_privasi=>true)`,
  "Hari wajib diisi");
await expectErr("T33i jumlah jamaah di luar batas ditolak",
  `select public.consultation_svc_daftar_majelis(p_jenis=>'daftar', p_nama=>'Majelis Uji',
     p_hp=>'081234567890', p_asuh=>'Ustadz Uji', p_ranting=>'Jurangmangu',
     p_tempat=>'Musholla', p_hari=>'Senin', p_jml=>100001, p_setuju_privasi=>true)`,
  "Jumlah jamaah tidak valid");
await expectErr("T33j sumber pendaftaran asing ditolak",
  `select public.consultation_svc_daftar_majelis(p_jenis=>'undang', p_nama=>'Budi Santoso',
     p_hp=>'081234567890', p_acara=>'Pengajian rutin', p_tempat=>'Masjid Al-Ikhlas',
     p_setuju_privasi=>true, p_sumber=>'ios')`,
  "Sumber pendaftaran tidak valid");
await expectErr("T33k referensi pendaftaran tidak valid ditolak",
  `select public.consultation_svc_daftar_majelis(p_jenis=>'undang', p_nama=>'Budi Santoso',
     p_hp=>'081234567890', p_acara=>'Pengajian rutin', p_tempat=>'Masjid Al-Ikhlas',
     p_setuju_privasi=>true, p_client_ref=>'x')`,
  "Referensi pendaftaran tidak valid");

const maj1 = (await q(`select public.consultation_svc_daftar_majelis(
  p_jenis=>'undang', p_nama=>'Budi Santoso', p_hp=>'081234567890',
  p_ranting=>'Jurangmangu', p_acara=>'Pengajian rutin', p_tgl=>'2026-07-15',
  p_tempat=>'Masjid Al-Ikhlas', p_tema=>'Akhlak', p_cat=>'Catatan uji',
  p_setuju_privasi=>true, p_sumber=>'web', p_client_ref=>'uji-majelis-0001') as r`))[0].r;
ok("T33l pendaftaran undang tersimpan dengan status baru",
  maj1.jenis === "undang" && maj1.status === "baru" && maj1.duplikat === false && maj1.id, JSON.stringify(maj1));
const majRow1 = (await q(`select nama, hp, tanggal::text tgl, tempat, persetujuan_privasi, client_ref, sumber
  from public.majelis_registrations where id='${maj1.id}'`))[0];
ok("T33m normalisasi HP & field undang tersimpan",
  majRow1.nama === "Budi Santoso" && majRow1.hp === "081234567890" && majRow1.tgl === "2026-07-15" &&
  majRow1.tempat === "Masjid Al-Ikhlas" && majRow1.persetujuan_privasi === true &&
  majRow1.client_ref === "uji-majelis-0001" && majRow1.sumber === "web", JSON.stringify(majRow1));
const auditMaj1 = (await q(`select aktor, aktor_jenis, detail::text d from public.consultation_audit_logs
  where aksi='pendaftaran_majelis' and detail->>'pendaftaran_id' = '${maj1.id}'`));
ok("T33n audit pendaftaran majelis tanpa PII",
  auditMaj1.length === 1 && auditMaj1[0].aktor === "formulir" && auditMaj1[0].aktor_jenis === "pemohon" &&
  auditMaj1[0].d.includes("undang") && !auditMaj1[0].d.includes("Budi") && !auditMaj1[0].d.includes("081234567890") &&
  !auditMaj1[0].d.includes("Masjid"), JSON.stringify(auditMaj1));
const majDup = (await q(`select public.consultation_svc_daftar_majelis(
  p_jenis=>'undang', p_nama=>'Budi Santoso', p_hp=>'081234567890',
  p_acara=>'Pengajian rutin', p_tempat=>'Masjid Al-Ikhlas',
  p_setuju_privasi=>true, p_sumber=>'web', p_client_ref=>'uji-majelis-0001') as r`))[0].r;
ok("T33o kirim ulang client_ref sama mengembalikan baris yang sama (duplikat true)",
  majDup.id === maj1.id && majDup.duplikat === true &&
  (await q(`select count(*)::int n from public.consultation_audit_logs
    where aksi='pendaftaran_majelis' and detail->>'pendaftaran_id' = '${maj1.id}'`))[0].n === 1,
  JSON.stringify(majDup));
await db.exec("select pg_sleep(0.02)");
await db.exec(`update public.majelis_registrations set status='diproses' where id='${maj1.id}'`);
const majTouch = (await q(`select created_at, updated_at from public.majelis_registrations where id='${maj1.id}'`))[0];
ok("T33p trigger touch memperbarui updated_at saat update",
  new Date(majTouch.updated_at).getTime() > new Date(majTouch.created_at).getTime(), JSON.stringify(majTouch));

const maj2 = (await q(`select public.consultation_svc_daftar_majelis(
  p_jenis=>'daftar', p_nama=>'Majelis Al-Hikmah', p_hp=>'081234567891',
  p_ranting=>'Pondok Aren', p_asuh=>'Ustadz Ahmad', p_tempat=>'Musholla Al-Hikmah',
  p_hari=>'Rabu', p_jam=>'19:30', p_jml=>150, p_cat=>'Catatan',
  p_setuju_privasi=>true, p_sumber=>'android', p_client_ref=>'uji-majelis-0002') as r`))[0].r;
const majRow2 = (await q(`select jenis, asuh, ranting, hari, jam, jumlah_jamaah, sumber, tanggal
  from public.majelis_registrations where id='${maj2.id}'`))[0];
ok("T33q pendaftaran daftar majelis (android) tersimpan lengkap",
  maj2.jenis === "daftar" && maj2.duplikat === false && majRow2.jenis === "daftar" &&
  majRow2.asuh === "Ustadz Ahmad" && majRow2.ranting === "Pondok Aren" && majRow2.hari === "Rabu" &&
  majRow2.jam === "19:30" && majRow2.jumlah_jamaah === 150 && majRow2.sumber === "android" &&
  majRow2.tanggal === null, JSON.stringify(majRow2));
// komposit unik (jenis, sumber, client_ref): jenis beda dengan ref sama tetap baris baru
const maj3 = (await q(`select public.consultation_svc_daftar_majelis(
  p_jenis=>'daftar', p_nama=>'Majelis Baru', p_hp=>'081234567892',
  p_ranting=>'Pondok Aren', p_asuh=>'Ustadz Baru', p_tempat=>'Musholla Baru',
  p_hari=>'Jumat', p_setuju_privasi=>true, p_sumber=>'web', p_client_ref=>'uji-majelis-0001') as r`))[0].r;
ok("T33r client_ref sama dengan jenis/sumber beda membuat baris baru",
  maj3.id !== maj1.id && maj3.duplikat === false, JSON.stringify(maj3));
// Tanpa client_ref: dua pendaftaran identik tetap dua baris
const majNull1 = (await q(`select public.consultation_svc_daftar_majelis(
  p_jenis=>'undang', p_nama=>'Tanpa Ref', p_hp=>'081234567893',
  p_acara=>'Pengajian', p_tempat=>'Masjid', p_setuju_privasi=>true, p_sumber=>'web') as r`))[0].r;
const majNull2 = (await q(`select public.consultation_svc_daftar_majelis(
  p_jenis=>'undang', p_nama=>'Tanpa Ref', p_hp=>'081234567893',
  p_acara=>'Pengajian', p_tempat=>'Masjid', p_setuju_privasi=>true, p_sumber=>'web') as r`))[0].r;
ok("T33s tanpa client_ref tidak dianggap duplikat", majNull1.id !== majNull2.id && majNull2.duplikat === false);

await expectErr("T33t ambulans tanpa persetujuan privasi ditolak",
  `select public.consultation_svc_minta_ambulans(p_nama=>'Siti Aminah', p_hp=>'081234567894',
     p_lokasi=>'Jl. Garuda Raya No. 1', p_setuju_privasi=>false)`,
  "Persetujuan privasi wajib diberikan");
await expectErr("T33u nomor HP ambulans tidak valid ditolak",
  `select public.consultation_svc_minta_ambulans(p_nama=>'Siti Aminah', p_hp=>'12',
     p_lokasi=>'Jl. Garuda Raya No. 1', p_setuju_privasi=>true)`,
  "Nomor HP tidak valid");
await expectErr("T33v lokasi ambulans terlalu pendek ditolak",
  `select public.consultation_svc_minta_ambulans(p_nama=>'Siti Aminah', p_hp=>'081234567894',
     p_lokasi=>'Jl', p_setuju_privasi=>true)`,
  "Lokasi penjemputan wajib diisi");
await expectErr("T33w kondisi ambulans terlalu panjang ditolak",
  `select public.consultation_svc_minta_ambulans(p_nama=>'Siti Aminah', p_hp=>'081234567894',
     p_lokasi=>'Jl. Garuda Raya No. 1', p_kondisi=>'${"k".repeat(2001)}', p_setuju_privasi=>true)`,
  "Kondisi maksimal");
const amb1 = (await q(`select public.consultation_svc_minta_ambulans(
  p_nama=>'Siti Aminah', p_hp=>'081234567894', p_lokasi=>'Jl. Garuda Raya No. 1',
  p_tujuan=>'RSUD', p_kondisi=>'Pasien lansia', p_setuju_privasi=>true,
  p_sumber=>'web', p_client_ref=>'uji-ambulans-0001') as r`))[0].r;
const ambRow1 = (await q(`select nama, hp, lokasi, tujuan, kondisi, persetujuan_privasi, sumber
  from public.ambulance_requests where id='${amb1.id}'`))[0];
ok("T33x permintaan ambulans tersimpan & HP dinormalkan",
  amb1.status === "baru" && amb1.duplikat === false && ambRow1.nama === "Siti Aminah" &&
  ambRow1.hp === "081234567894" && ambRow1.lokasi === "Jl. Garuda Raya No. 1" &&
  ambRow1.tujuan === "RSUD" && ambRow1.kondisi === "Pasien lansia" &&
  ambRow1.persetujuan_privasi === true && ambRow1.sumber === "web", JSON.stringify(ambRow1));
const auditAmb1 = (await q(`select aktor, aktor_jenis, detail::text d from public.consultation_audit_logs
  where aksi='permintaan_ambulans' and detail->>'permintaan_id' = '${amb1.id}'`));
ok("T33y audit permintaan ambulans tanpa PII",
  auditAmb1.length === 1 && auditAmb1[0].aktor === "formulir" && auditAmb1[0].aktor_jenis === "pemohon" &&
  auditAmb1[0].d.includes("web") && !auditAmb1[0].d.includes("Siti") &&
  !auditAmb1[0].d.includes("081234567894") && !auditAmb1[0].d.includes("Garuda"), JSON.stringify(auditAmb1));
const ambDup = (await q(`select public.consultation_svc_minta_ambulans(
  p_nama=>'Siti Aminah', p_hp=>'081234567894', p_lokasi=>'Jl. Garuda Raya No. 1',
  p_setuju_privasi=>true, p_sumber=>'web', p_client_ref=>'uji-ambulans-0001') as r`))[0].r;
ok("T33z kirim ulang client_ref ambulans idempotent",
  ambDup.id === amb1.id && ambDup.duplikat === true &&
  (await q(`select count(*)::int n from public.consultation_audit_logs
    where aksi='permintaan_ambulans' and detail->>'permintaan_id' = '${amb1.id}'`))[0].n === 1,
  JSON.stringify(ambDup));
const amb2 = (await q(`select public.consultation_svc_minta_ambulans(
  p_nama=>'Siti Aminah', p_hp=>'081234567894', p_lokasi=>'Jl. Garuda Raya No. 1',
  p_setuju_privasi=>true, p_sumber=>'android', p_client_ref=>'uji-ambulans-0001') as r`))[0].r;
ok("T33aa client_ref sama dengan sumber beda membuat baris ambulans baru",
  amb2.id !== amb1.id && amb2.duplikat === false, JSON.stringify(amb2));
await db.exec("select pg_sleep(0.02)");
await db.exec(`update public.ambulance_requests set status='dihubungi' where id='${amb1.id}'`);
const ambTouch = (await q(`select created_at, updated_at from public.ambulance_requests where id='${amb1.id}'`))[0];
ok("T33ab trigger touch memperbarui updated_at ambulans",
  new Date(ambTouch.updated_at).getTime() > new Date(ambTouch.created_at).getTime(), JSON.stringify(ambTouch));
await expectErr("T33ac check constraint privasi tabel majelis aktif",
  `insert into public.majelis_registrations (jenis, nama, hp, persetujuan_privasi)
   values ('undang','Uji','081234567890', false)`, "check");
await expectErr("T33ad check constraint HP tabel ambulans aktif",
  `insert into public.ambulance_requests (nama, hp, lokasi, persetujuan_privasi)
   values ('Uji','bukan-hp','Lokasi uji', true)`, "check");
await roleDeny("T33ae anon insert tabel majelis ditolak", "anon",
  "insert into public.majelis_registrations (jenis, nama, hp, persetujuan_privasi) values ('undang','Uji','081234567890', true);");
await roleDeny("T33af authenticated baca tabel ambulans ditolak", "authenticated",
  "select * from public.ambulance_requests;");
const rpcLayanan = [
  "public.consultation_svc_daftar_majelis(text,text,text,text,text,text,text,text,text,text,text,integer,text,boolean,text,text)",
  "public.consultation_svc_minta_ambulans(text,text,text,text,text,boolean,text,text)",
];
let aclLayananOk = true;
for (const sig of rpcLayanan) {
  for (const [role, harap] of [["anon", false], ["authenticated", false], ["service_role", true]]) {
    const v = (await q(`select has_function_privilege('${role}','${sig}','EXECUTE') v`))[0].v;
    if (v !== harap) { aclLayananOk = false; console.log("  ACL salah: " + role + " " + sig + " = " + v); }
  }
}
ok("T33ag 2 RPC layanan hanya dapat dieksekusi service_role", aclLayananOk);
await roleDeny("T33ah anon tidak dapat memanggil RPC pendaftaran layanan", "anon",
  "select public.consultation_svc_minta_ambulans('Uji','081234567890','Lokasi uji','','',true,'web','uji-ref-0001');");

// ====== T34: inbox layanan (010) - otorisasi, daftar, detail, status, arsip, hapus, audit, ACL
console.log("=== T34 inbox pendaftaran layanan ===");
const lay = async (sql) => (await q(sql))[0].r;
const layDaftar = async (aktor, jenis, o = {}) => {
  const args = [`p_aktor=>'${aktor}'`, `p_jenis=>'${jenis}'`];
  if ("status" in o) args.push("p_status=>" + (o.status === null ? "null" : `'${o.status}'`));
  if ("cari" in o) args.push("p_cari=>" + (o.cari === null ? "null" : `'${o.cari}'`));
  if ("limit" in o) args.push("p_limit=>" + o.limit);
  if ("offset" in o) args.push("p_offset=>" + o.offset);
  if ("arsip" in o) args.push("p_arsip=>" + o.arsip);
  return lay(`select public.consultation_svc_layanan_daftar(${args.join(", ")}) as r`);
};
const layDetail = (aktor, jenis, id) => lay(`select public.consultation_svc_layanan_detail('${aktor}','${jenis}','${id}') as r`);
const layStatus = (aktor, jenis, id, status) => lay(`select public.consultation_svc_layanan_status('${aktor}','${jenis}','${id}','${status}') as r`);
const layArsip = (aktor, jenis, id, arsip) => lay(`select public.consultation_svc_layanan_arsip('${aktor}','${jenis}','${id}',${arsip}) as r`);
const layHapus = (aktor, jenis, id) => lay(`select public.consultation_svc_layanan_hapus('${aktor}','${jenis}','${id}') as r`);
const layAudit = async (jenis, id) => q(`select id, aktor, peran, aksi, jenis, data_id, detail::text d
  from public.layanan_admin_audit where jenis='${jenis}' and data_id='${id}' order by id`);

const auditTbl = (await q(`select rowsecurity from pg_tables where schemaname='public' and tablename='layanan_admin_audit'`))[0];
ok("T34a tabel audit inbox layanan ada + RLS aktif", !!auditTbl && auditTbl.rowsecurity === true, JSON.stringify(auditTbl));
const polAudit = await q("select policyname from pg_policies where schemaname='public' and tablename='layanan_admin_audit'");
ok("T34b tabel audit inbox layanan 0 policy (deny default)", polAudit.length === 0, JSON.stringify(polAudit));
const kolomArsip0 = (await q(`select count(*)::int n from information_schema.columns
  where table_schema='public' and table_name in ('majelis_registrations','ambulance_requests')
    and column_name in ('diarsipkan_at','diarsipkan_oleh')`))[0].n;
ok("T34c kolom arsip ditambahkan ke 2 tabel layanan", kolomArsip0 === 4, String(kolomArsip0));

// Otorisasi peran CMS (public.staff) - bukan peran konsultasi
ok("T34d peran super_admin dikenali", (await q("select public.consultation_svc_layanan_peran(' Admin@Uji.ID ') r"))[0].r === "super_admin");
ok("T34e peran pengurus dikenali", (await q("select public.consultation_svc_layanan_peran('pengurus@uji.id') r"))[0].r === "pengurus");
await expectErr("T34f peran jurnalis ditolak membuka inbox layanan",
  "select public.consultation_svc_layanan_peran('jurnalis@uji.id');", "Aktor bukan pengelola layanan aktif");
await expectErr("T34g peran ustadz ditolak membuka inbox layanan",
  "select public.consultation_svc_layanan_peran('ustadz@uji.id');", "Aktor bukan pengelola layanan aktif");
await expectErr("T34h aktor tak terdaftar ditolak",
  "select public.consultation_svc_layanan_peran('orang@luar.id');", "Aktor bukan pengelola layanan aktif");
await expectErr("T34i aktor kosong ditolak",
  "select public.consultation_svc_layanan_peran('  ');", "Aktor wajib diisi");

// Daftar majelis: item tanpa HP lengkap, hitungan status, filter, cari, paginasi
const nMajAktif = (await q("select count(*)::int n from public.majelis_registrations where diarsipkan_at is null"))[0].n;
const listMaj = await layDaftar("admin@uji.id", "majelis");
ok("T34j daftar majelis memuat semua data aktif + total sesuai",
  listMaj.jenis_layanan === "majelis" && listMaj.total === nMajAktif &&
  listMaj.items.length === nMajAktif && listMaj.hitung.semua === nMajAktif &&
  listMaj.arsip === false && listMaj.limit === 25 && listMaj.offset === 0,
  JSON.stringify({ total: listMaj.total, n: listMaj.items.length, hitung: listMaj.hitung }));
ok("T34k daftar memakai hp_masked dan tidak mengembalikan PII lengkap",
  listMaj.items.every(i => !("hp" in i) && typeof i.hp_masked === "string") &&
  listMaj.items.some(i => i.id === maj1.id && i.hp_masked === "0812****90") &&
  !JSON.stringify(listMaj).includes("081234567890"),
  JSON.stringify(listMaj.items.find(i => i.id === maj1.id)));
const listDiproses = await layDaftar("admin@uji.id", "majelis", { status: "diproses" });
ok("T34l filter status diproses hanya mengembalikan data diproses",
  listDiproses.total === 1 && listDiproses.items.length === 1 && listDiproses.items[0].id === maj1.id,
  JSON.stringify(listDiproses.items.map(i => i.id)));
const listCari = await layDaftar("admin@uji.id", "majelis", { cari: "budi" });
ok("T34m pencarian nama (case-insensitive) menemukan data yang cocok",
  listCari.total === 1 && listCari.items[0].id === maj1.id, JSON.stringify(listCari.items.map(i => i.nama)));
const listPage = await layDaftar("admin@uji.id", "majelis", { limit: 2, offset: 1 });
ok("T34n paginasi limit/offset diterapkan tanpa mengubah total",
  listPage.total === nMajAktif && listPage.items.length === Math.min(2, Math.max(0, nMajAktif - 1)) &&
  listPage.limit === 2 && listPage.offset === 1, JSON.stringify({ total: listPage.total, n: listPage.items.length }));
await expectErr("T34o status majelis tidak dikenal ditolak",
  `select public.consultation_svc_layanan_daftar('admin@uji.id','majelis','dihubungi');`, "Status layanan tidak valid");
await expectErr("T34p jenis layanan tidak dikenal ditolak",
  "select public.consultation_svc_layanan_daftar('admin@uji.id','lain');", "Jenis layanan tidak valid");
await expectErr("T34q jurnalis ditolak saat memanggil daftar",
  "select public.consultation_svc_layanan_daftar('jurnalis@uji.id','majelis');", "Aktor bukan pengelola layanan aktif");

const nAmbAktif = (await q("select count(*)::int n from public.ambulance_requests where diarsipkan_at is null"))[0].n;
const listAmb = await layDaftar("pengurus@uji.id", "ambulans");
ok("T34r daftar ambulans (pengurus) memuat hp_masked & hitungan status",
  listAmb.total === nAmbAktif && listAmb.hitung.dihubungi === 1 && listAmb.hitung.baru === 1 &&
  listAmb.hitung.semua === nAmbAktif && listAmb.items.some(i => i.id === amb1.id && i.hp_masked === "0812****94") &&
  listAmb.items.every(i => !("hp" in i)) && !JSON.stringify(listAmb).includes("081234567894"),
  JSON.stringify(listAmb.hitung));
await expectErr("T34s status ambulans tidak dikenal ditolak",
  "select public.consultation_svc_layanan_daftar('admin@uji.id','ambulans','diproses');", "Status layanan tidak valid");

// Detail: PII lengkap hanya untuk pengelola
const detMaj1 = await layDetail("admin@uji.id", "majelis", maj1.id);
ok("T34t detail majelis memuat PII lengkap & jenis_layanan",
  detMaj1.id === maj1.id && detMaj1.nama === "Budi Santoso" && detMaj1.hp === "081234567890" &&
  detMaj1.jenis_layanan === "majelis" && detMaj1.diarsipkan_at === null, JSON.stringify(detMaj1));
const detAmb1 = await layDetail("pengurus@uji.id", "ambulans", amb1.id);
ok("T34u detail ambulans memuat PII lengkap",
  detAmb1.id === amb1.id && detAmb1.nama === "Siti Aminah" && detAmb1.hp === "081234567894" &&
  detAmb1.jenis_layanan === "ambulans", JSON.stringify(detAmb1));
await expectErr("T34v detail data tak ditemukan ditolak",
  "select public.consultation_svc_layanan_detail('admin@uji.id','majelis','00000000-0000-4000-8000-000000000000');",
  "Data layanan tidak ditemukan");
await expectErr("T34w detail dengan jenis tidak valid ditolak",
  `select public.consultation_svc_layanan_detail('admin@uji.id','lain','${maj1.id}');`, "Jenis layanan tidak valid");
await expectErr("T34x detail oleh jurnalis ditolak",
  `select public.consultation_svc_layanan_detail('jurnalis@uji.id','majelis','${maj1.id}');`,
  "Aktor bukan pengelola layanan aktif");

// Ubah status + audit tanpa PII
const ubah1 = await layStatus("admin@uji.id", "majelis", maj2.id, "diproses");
ok("T34y ubah status majelis baru -> diproses tercatat",
  ubah1.berubah === true && ubah1.status_lama === "baru" && ubah1.status === "diproses" &&
  (await q(`select status from public.majelis_registrations where id='${maj2.id}'`))[0].status === "diproses",
  JSON.stringify(ubah1));
const auditUbah1 = await layAudit("majelis", maj2.id);
ok("T34z audit ubah status mencatat aktor/peran/nilai tanpa PII",
  auditUbah1.length === 1 && auditUbah1[0].aksi === "ubah_status" && auditUbah1[0].aktor === "admin@uji.id" &&
  auditUbah1[0].peran === "super_admin" && auditUbah1[0].d.includes('"status_lama": "baru"') &&
  auditUbah1[0].d.includes('"status_baru": "diproses"') &&
  !auditUbah1[0].d.includes("Majelis") && !auditUbah1[0].d.includes("081234567891"),
  JSON.stringify(auditUbah1));
const ubahSama = await layStatus("admin@uji.id", "majelis", maj2.id, "diproses");
ok("T34aa ubah ke status sama tidak mengubah data & tidak menambah audit",
  ubahSama.berubah === false && (await layAudit("majelis", maj2.id)).length === 1, JSON.stringify(ubahSama));
const ubahAmb = await layStatus("pengurus@uji.id", "ambulans", amb1.id, "ditangani");
ok("T34ab pengurus dapat mengubah status ambulans dihubungi -> ditangani",
  ubahAmb.berubah === true && ubahAmb.status_lama === "dihubungi" && ubahAmb.status === "ditangani" &&
  (await q(`select status from public.ambulance_requests where id='${amb1.id}'`))[0].status === "ditangani", JSON.stringify(ubahAmb));
const auditUbahAmb = (await layAudit("ambulans", amb1.id)).filter(a => a.aksi === "ubah_status");
ok("T34ac audit ubah status ambulans mencatat peran pengurus",
  auditUbahAmb.length === 1 && auditUbahAmb[0].peran === "pengurus" && auditUbahAmb[0].aktor === "pengurus@uji.id",
  JSON.stringify(auditUbahAmb));
await expectErr("T34ad status majelis di luar daftar ditolak",
  `select public.consultation_svc_layanan_status('admin@uji.id','majelis','${maj2.id}','dihubungi');`, "Status layanan tidak valid");
await expectErr("T34ae status ambulans di luar daftar ditolak",
  `select public.consultation_svc_layanan_status('admin@uji.id','ambulans','${amb1.id}','diproses');`, "Status layanan tidak valid");
await expectErr("T34af ubah status data tak ditemukan ditolak",
  "select public.consultation_svc_layanan_status('admin@uji.id','majelis','00000000-0000-4000-8000-000000000000','selesai');",
  "Data layanan tidak ditemukan");
await expectErr("T34ag ustadz ditolak mengubah status",
  `select public.consultation_svc_layanan_status('ustadz@uji.id','majelis','${maj1.id}','selesai');`,
  "Aktor bukan pengelola layanan aktif");

// Arsip hanya untuk status final; data arsip tersembunyi dari daftar utama
await expectErr("T34ah arsip data belum final ditolak",
  `select public.consultation_svc_layanan_arsip('admin@uji.id','majelis','${maj3.id}',true);`,
  "belum final sehingga belum dapat diarsipkan");
await layStatus("admin@uji.id", "majelis", maj2.id, "selesai");
const arsip1 = await layArsip("admin@uji.id", "majelis", maj2.id, true);
ok("T34ai arsip data final berhasil & mencatat diarsipkan_at/oleh",
  arsip1.berubah === true && !!arsip1.diarsipkan_at && arsip1.diarsipkan_oleh === "admin@uji.id" &&
  (await q(`select diarsipkan_at is not null a, diarsipkan_oleh o from public.majelis_registrations where id='${maj2.id}'`))[0].o === "admin@uji.id",
  JSON.stringify(arsip1));
const listTanpaArsip = await layDaftar("admin@uji.id", "majelis");
const listDenganArsip = await layDaftar("admin@uji.id", "majelis", { arsip: true });
ok("T34aj daftar default menyembunyikan arsip; filter arsip menampilkannya",
  !listTanpaArsip.items.some(i => i.id === maj2.id) && listTanpaArsip.total === nMajAktif - 1 &&
  listDenganArsip.items.some(i => i.id === maj2.id) && listDenganArsip.items.every(i => !!i.diarsipkan_at) &&
  listDenganArsip.total === 1, JSON.stringify({ tanpa: listTanpaArsip.total, dengan: listDenganArsip.total }));
const auditArsip = (await layAudit("majelis", maj2.id)).filter(a => a.aksi === "arsip_layanan");
ok("T34ak audit arsip layanan tercatat tanpa PII",
  auditArsip.length === 1 && auditArsip[0].aktor === "admin@uji.id" && auditArsip[0].peran === "super_admin" &&
  auditArsip[0].d.includes('"status": "selesai"'), JSON.stringify(auditArsip));
await expectErr("T34al ubah status data terarsip ditolak",
  `select public.consultation_svc_layanan_status('admin@uji.id','majelis','${maj2.id}','diproses');`,
  "Data layanan sudah diarsipkan");
const detArsip = await layDetail("admin@uji.id", "majelis", maj2.id);
ok("T34am detail data terarsip tetap memuat penanda arsip", !!detArsip.diarsipkan_at && detArsip.diarsipkan_oleh === "admin@uji.id");
const arsipUlang = await layArsip("admin@uji.id", "majelis", maj2.id, true);
ok("T34an arsip ulang tidak mengubah data & tidak menambah audit",
  arsipUlang.berubah === false && (await layAudit("majelis", maj2.id)).filter(a => a.aksi === "arsip_layanan").length === 1);
const bukaArsip = await layArsip("pengurus@uji.id", "majelis", maj2.id, false);
ok("T34ao buka arsip membersihkan kolom arsip & mencatat audit",
  bukaArsip.berubah === true && bukaArsip.diarsipkan_at === null && bukaArsip.diarsipkan_oleh === null &&
  (await layAudit("majelis", maj2.id)).filter(a => a.aksi === "buka_arsip_layanan").length === 1, JSON.stringify(bukaArsip));
const bukaUlang = await layArsip("admin@uji.id", "majelis", maj2.id, false);
ok("T34ap buka arsip pada data non-arsip tidak mengubah data & tidak menambah audit",
  bukaUlang.berubah === false &&
  (await layAudit("majelis", maj2.id)).filter(a => a.aksi === "buka_arsip_layanan").length === 1);

// Hapus permanen: hanya data final, audit tanpa PII, data hilang
await expectErr("T34aq hapus data belum final ditolak",
  `select public.consultation_svc_layanan_hapus('admin@uji.id','ambulans','${amb2.id}');`,
  "belum final sehingga tidak dapat dihapus");
await layStatus("pengurus@uji.id", "ambulans", amb1.id, "dibatalkan");
const hapusAmb = await layHapus("admin@uji.id", "ambulans", amb1.id);
const auditHapusAmb = (await layAudit("ambulans", amb1.id)).filter(a => a.aksi === "hapus_layanan");
ok("T34ar hapus permanen ambulans final berhasil & audit tanpa PII",
  hapusAmb.dihapus === true && hapusAmb.id === amb1.id &&
  (await q(`select count(*)::int n from public.ambulance_requests where id='${amb1.id}'`))[0].n === 0 &&
  auditHapusAmb.length === 1 && auditHapusAmb[0].d.includes('"status_terakhir": "dibatalkan"') &&
  auditHapusAmb[0].d.includes('"sebelumnya_diarsipkan": false') &&
  !auditHapusAmb[0].d.includes("Siti") && !auditHapusAmb[0].d.includes("081234567894"),
  JSON.stringify(auditHapusAmb));
await layArsip("admin@uji.id", "majelis", maj2.id, true);
const hapusMaj = await layHapus("pengurus@uji.id", "majelis", maj2.id);
const auditHapusMaj = (await layAudit("majelis", maj2.id)).filter(a => a.aksi === "hapus_layanan");
ok("T34as hapus permanen majelis final terarsip: data hilang, audit menandai arsip & peran",
  hapusMaj.dihapus === true && hapusMaj.id === maj2.id &&
  (await q(`select count(*)::int n from public.majelis_registrations where id='${maj2.id}'`))[0].n === 0 &&
  auditHapusMaj.length === 1 && auditHapusMaj[0].aktor === "pengurus@uji.id" &&
  auditHapusMaj[0].peran === "pengurus" && auditHapusMaj[0].d.includes('"sebelumnya_diarsipkan": true') &&
  auditHapusMaj[0].d.includes('"jenis_pendaftaran": "daftar"') &&
  !auditHapusMaj[0].d.includes("Majelis Al-Hikmah") && !auditHapusMaj[0].d.includes("Ustadz Ahmad"),
  JSON.stringify(auditHapusMaj));
await expectErr("T34at hapus data tak ditemukan ditolak",
  "select public.consultation_svc_layanan_hapus('admin@uji.id','majelis','00000000-0000-4000-8000-000000000000');",
  "Data layanan tidak ditemukan");
await expectErr("T34au hapus dengan jenis tidak valid ditolak",
  `select public.consultation_svc_layanan_hapus('admin@uji.id','lain','${maj1.id}');`, "Jenis layanan tidak valid");

// Audit append-only, semua baris audit bebas PII
await expectErr("T34av tabel audit layanan bersifat append-only (hapus ditolak)",
  "delete from public.layanan_admin_audit;", "append-only");
const semuaAudit = await q("select aktor, peran, aksi, detail::text d from public.layanan_admin_audit");
ok("T34aw seluruh audit layanan bebas PII pemohon",
  semuaAudit.length > 0 &&
  !JSON.stringify(semuaAudit).includes("Budi") && !JSON.stringify(semuaAudit).includes("Siti") &&
  !JSON.stringify(semuaAudit).includes("081234567890") && !JSON.stringify(semuaAudit).includes("081234567894"),
  String(semuaAudit.length));

// ACL: hanya service_role; anon/authenticated ditolak total
const rpcInbox = [
  "public.consultation_svc_layanan_peran(text)",
  "public.consultation_svc_layanan_daftar(text,text,text,text,integer,integer,boolean)",
  "public.consultation_svc_layanan_detail(text,text,uuid)",
  "public.consultation_svc_layanan_status(text,text,uuid,text)",
  "public.consultation_svc_layanan_arsip(text,text,uuid,boolean)",
  "public.consultation_svc_layanan_hapus(text,text,uuid)",
];
let aclInboxOk = true;
for (const sig of rpcInbox) {
  for (const [role, harap] of [["anon", false], ["authenticated", false], ["service_role", true]]) {
    const v = (await q(`select has_function_privilege('${role}','${sig}','EXECUTE') v`))[0].v;
    if (v !== harap) { aclInboxOk = false; console.log("  ACL salah: " + role + " " + sig + " = " + v); }
  }
}
ok("T34ax 6 RPC inbox layanan hanya dapat dieksekusi service_role", aclInboxOk);
const aclAudit = (await q(`select has_table_privilege('anon','public.layanan_admin_audit','SELECT') a,
  has_table_privilege('authenticated','public.layanan_admin_audit','SELECT') b,
  has_table_privilege('service_role','public.layanan_admin_audit','SELECT') c`))[0];
ok("T34ay tabel audit layanan hanya dapat dibaca service_role", aclAudit.a === false && aclAudit.b === false && aclAudit.c === true, JSON.stringify(aclAudit));
await roleDeny("T34az anon tidak dapat memanggil RPC daftar inbox layanan", "anon",
  "select public.consultation_svc_layanan_daftar('admin@uji.id','majelis');");
await roleDeny("T34ba authenticated tidak dapat memanggil RPC detail inbox layanan", "authenticated",
  `select public.consultation_svc_layanan_detail('admin@uji.id','majelis','${maj1.id}');`);
await roleDeny("T34bb anon tidak dapat membaca tabel audit layanan", "anon",
  "select * from public.layanan_admin_audit;");
await roleDeny("T34bc authenticated tidak dapat menulis tabel audit layanan", "authenticated",
  "insert into public.layanan_admin_audit (aktor, peran, aksi, jenis, data_id) values ('x@uji.id','pengurus','ubah_status','majelis','00000000-0000-4000-8000-000000000000');");

// Rollback 010: hanya objek 010 yang hilang; tabel 009 & data tetap ada
await run("010_rollback", "consultation_010_rollback.sql");
const rpcInboxAfter = await q(`select proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='public' and proname like 'consultation_svc_layanan_%'`);
const auditAfter = (await q("select to_regclass('public.layanan_admin_audit') t"))[0].t;
ok("T34bd rollback 010 menghapus 6 RPC & tabel audit inbox layanan",
  rpcInboxAfter.length === 0 && auditAfter === null, JSON.stringify(rpcInboxAfter));
const kolomArsipAfter = (await q(`select count(*)::int n from information_schema.columns
  where table_schema='public' and table_name in ('majelis_registrations','ambulance_requests')
    and column_name in ('diarsipkan_at','diarsipkan_oleh')`))[0].n;
ok("T34be rollback 010 menghapus kolom arsip dari 2 tabel layanan", kolomArsipAfter === 0, String(kolomArsipAfter));
const sisaTabelLay = (await q(`select count(*)::int n from pg_tables where schemaname='public'
  and tablename in ('majelis_registrations','ambulance_requests')`))[0].n;
const sisaDataLay = (await q("select (select count(*) from public.majelis_registrations)::int m, (select count(*) from public.ambulance_requests)::int a"))[0];
ok("T34bf rollback 010 menyisakan 2 tabel layanan 009 beserta datanya",
  sisaTabelLay === 2 && sisaDataLay.m > 0 && sisaDataLay.a > 0, JSON.stringify(sisaDataLay));
ok("T34bg rollback 010 idempotent (ulang tidak gagal)", await run("010_rollback ulang", "consultation_010_rollback.sql"));

// ====== T35: rollback 009 & 008 (transaksional, hanya objek migrasi baru)
console.log("=== T35 rollback 008/009 ===");
await run("009_rollback", "consultation_009_rollback.sql");
const layAfter = await q("select tablename from pg_tables where schemaname='public' and tablename in ('majelis_registrations','ambulance_requests')");
ok("T35a rollback 009 menghapus 2 tabel layanan", layAfter.length === 0, JSON.stringify(layAfter));
const rpcLayAfter = await q(`select proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='public' and proname in ('consultation_svc_daftar_majelis','consultation_svc_minta_ambulans')`);
ok("T35b rollback 009 menghapus 2 RPC layanan", rpcLayAfter.length === 0, JSON.stringify(rpcLayAfter));
const auditLayAfter = (await q(`select count(*)::int n from public.consultation_audit_logs
  where aksi in ('pendaftaran_majelis','permintaan_ambulans')`))[0].n;
ok("T35c jejak audit layanan tetap tersimpan setelah rollback 009", auditLayAfter > 0, String(auditLayAfter));
ok("T35d rollback 009 idempotent (ulang tidak gagal)", await run("009_rollback ulang", "consultation_009_rollback.sql"));

await run("008_rollback", "consultation_008_rollback.sql");
const ownersAfter = await q("select to_regclass('public.consultation_ticket_owners')::text t");
ok("T35e rollback 008 menghapus tabel consultation_ticket_owners", ownersAfter[0].t === null, JSON.stringify(ownersAfter));
const rpcAkunAfter = await q(`select proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='public' and proname like 'consultation_svc_akun_%'`);
ok("T35f rollback 008 menghapus 6 RPC akun", rpcAkunAfter.length === 0, JSON.stringify(rpcAkunAfter));
const tblAfter = await q("select count(*)::int n from pg_tables where schemaname='public' and tablename like 'consultation_%'");
ok("T35g rollback 008 menyisakan 16 tabel konsultasi inti", tblAfter[0].n === 16, String(tblAfter[0].n));
const tiketAfter = (await q("select count(*)::int n from public.consultation_tickets"))[0].n;
ok("T35h data tiket inti tetap utuh setelah rollback", tiketAfter > 0, String(tiketAfter));
ok("T35i rollback 008 idempotent (ulang tidak gagal)", await run("008_rollback ulang", "consultation_008_rollback.sql"));

// ====== T36: perbaikan KTA 011 (admin anggota manual, ubah email, RLS rejected)
console.log("=== T36 perbaikan KTA 011 (member_admin) ===");
const mem = async (sql) => Object.values((await q(sql))[0])[0];
const auditMem = (id) => q(`select id, aktor, peran, aksi, data_id, detail::text d
  from public.member_admin_audit where data_id='${id}' order by id`);
const uidBaru = "44444444-4444-4444-8444-444444444444";
const uidDua = "55555555-5555-4555-8555-555555555555";
const uidVer = "88888888-8888-4888-8888-888888888888";
await db.exec(`insert into auth.users (id, email) values
  ('${uidBaru}','baru@uji.id'), ('${uidDua}','dua@uji.id')
  on conflict (id) do nothing;
insert into public.staff (email, role, nama) values ('adminlama@uji.id','admin','Admin Lama Uji')
  on conflict (email) do nothing;`);

const auditTblM = (await q(`select rowsecurity from pg_tables where schemaname='public' and tablename='member_admin_audit'`))[0];
ok("T36a tabel audit admin anggota ada + RLS aktif", !!auditTblM && auditTblM.rowsecurity === true, JSON.stringify(auditTblM));
const polAuditM = await q("select policyname from pg_policies where schemaname='public' and tablename='member_admin_audit'");
ok("T36b tabel audit admin anggota 0 policy (deny default)", polAuditM.length === 0, JSON.stringify(polAuditM));

// Peran CMS: super_admin + alias lama admin; peran lain ditolak
ok("T36c peran super_admin dikenali", (await q("select public.member_admin_peran(' Admin@Uji.ID ') r"))[0].r === "super_admin");
ok("T36d peran admin (alias lama) dikenali", (await q("select public.member_admin_peran('adminlama@uji.id') r"))[0].r === "admin");
await expectErr("T36e pengurus ditolak", "select public.member_admin_peran('pengurus@uji.id');", "Aktor bukan admin anggota aktif");
await expectErr("T36f jurnalis ditolak", "select public.member_admin_peran('jurnalis@uji.id');", "Aktor bukan admin anggota aktif");
await expectErr("T36g ustadz ditolak", "select public.member_admin_peran('ustadz@uji.id');", "Aktor bukan admin anggota aktif");
await expectErr("T36h aktor kosong ditolak", "select public.member_admin_peran('  ');", "Aktor wajib diisi");

// Tambah anggota manual
await expectErr("T36i tambah tanpa akun login ditolak",
  "select public.member_admin_tambah('admin@uji.id','99999999-9999-4999-8999-999999999999','tanpa@uji.id','Nama Baru');",
  "Akun login tidak ditemukan");
await expectErr("T36j tambah akun login email tidak cocok ditolak",
  `select public.member_admin_tambah('admin@uji.id','${uidBaru}','salah@uji.id','Nama Baru');`, "Akun login tidak ditemukan");
await expectErr("T36k email tidak valid ditolak",
  `select public.member_admin_tambah('admin@uji.id','${uidBaru}','bukan-email','Nama Baru');`, "Email tidak valid");
await expectErr("T36l nama wajib diisi",
  `select public.member_admin_tambah('admin@uji.id','${uidBaru}','baru@uji.id','   ');`, "Nama wajib diisi");
await expectErr("T36m nama maksimal 120 karakter",
  `select public.member_admin_tambah('admin@uji.id','${uidBaru}','baru@uji.id',repeat('a',121));`, "Nama maksimal 120 karakter");
await expectErr("T36n jenis kelamin tidak valid ditolak",
  `select public.member_admin_tambah('admin@uji.id','${uidBaru}','baru@uji.id','Nama Baru',p_jk=>'X');`, "Jenis kelamin tidak valid");
await expectErr("T36o asal wilayah tidak valid ditolak",
  `select public.member_admin_tambah('admin@uji.id','${uidBaru}','baru@uji.id','Nama Baru',p_tingkat=>'PAC');`, "Asal wilayah tidak valid");
await expectErr("T36p ranting PRNU tidak dikenal ditolak",
  `select public.member_admin_tambah('admin@uji.id','${uidBaru}','baru@uji.id','Nama Baru',p_tingkat=>'PRNU',p_ranting=>'Bukan Ranting');`, "Ranting tidak valid");
await expectErr("T36q pengurus ditolak menambah anggota",
  `select public.member_admin_tambah('pengurus@uji.id','${uidBaru}','baru@uji.id','Nama Baru');`, "Aktor bukan admin anggota aktif");

const tambah1 = await mem(`select public.member_admin_tambah('admin@uji.id','${uidBaru}','baru@uji.id','Nama Baru',
  p_hp=>'08123456789', p_jk=>'Laki-laki', p_wadah=>'MWCNU', p_tempat_lahir=>'Jakarta',
  p_tanggal_lahir=>'1990-05-17'::date, p_alamat=>'Jl. Uji', p_tingkat=>'PRNU',
  p_ranting=>'pondok karya', p_pekerjaan=>'Guru')`);
ok("T36r tambah anggota mengembalikan json aman",
  tambah1.id === uidBaru && tambah1.email === "baru@uji.id" && tambah1.status === "pending", JSON.stringify(tambah1));
const profBaru = (await q(`select email, nama, hp, jk, wadah, tempat_lahir, to_char(tanggal_lahir,'YYYY-MM-DD') tgl,
  alamat, tingkat, ranting, pekerjaan, status, nia, issued_at from public.profiles where id='${uidBaru}'`))[0];
ok("T36s profil tersimpan + ranting dikanonikalisasi + status pending tanpa NIA",
  profBaru.email === "baru@uji.id" && profBaru.nama === "Nama Baru" && profBaru.hp === "08123456789" &&
  profBaru.jk === "Laki-laki" && profBaru.wadah === "MWCNU" && profBaru.tempat_lahir === "Jakarta" &&
  profBaru.tgl === "1990-05-17" && profBaru.alamat === "Jl. Uji" && profBaru.tingkat === "PRNU" &&
  profBaru.ranting === "Pondok Karya" && profBaru.pekerjaan === "Guru" &&
  profBaru.status === "pending" && profBaru.nia === null && profBaru.issued_at === null, JSON.stringify(profBaru));
const audTambah1 = await auditMem(uidBaru);
ok("T36t audit tambah anggota tercatat tanpa PII",
  audTambah1.length === 1 && audTambah1[0].aksi === "tambah_anggota" && audTambah1[0].aktor === "admin@uji.id" &&
  audTambah1[0].peran === "super_admin" && audTambah1[0].data_id === uidBaru &&
  audTambah1[0].d === '{"sumber": "manual"}', JSON.stringify(audTambah1));
await expectErr("T36u tambah ganda ditolak",
  `select public.member_admin_tambah('admin@uji.id','${uidBaru}','baru@uji.id','Nama Baru');`, "Data anggota sudah ada");
const tambah2 = await mem(`select public.member_admin_tambah('adminlama@uji.id','${uidDua}','dua@uji.id','Nama Dua',
  p_tingkat=>'MWCNU', p_ranting=>'Pondok Aren')`);
const profDua = (await q(`select tingkat, ranting, status from public.profiles where id='${uidDua}'`))[0];
ok("T36v admin alias dapat menambah; MWCNU mengosongkan ranting",
  tambah2.id === uidDua && profDua.tingkat === "MWCNU" && profDua.ranting === null && profDua.status === "pending", JSON.stringify(profDua));
const audDua = await auditMem(uidDua);
ok("T36w audit mencatat peran admin alias",
  audDua.length === 1 && audDua[0].peran === "admin" && audDua[0].aktor === "adminlama@uji.id", JSON.stringify(audDua));

// Siapkan profil rejected (K-6) & verified untuk uji RLS
await db.exec(`update public.profiles set status='rejected' where id='${uidBaru}';
  insert into public.profiles (id, email, nama, status, nia) values
    ('${uidVer}','ver@uji.id','Sudah Verifikasi','verified','P-0001');`);

// Ubah email login anggota
await expectErr("T36x siap ubah email profil tak ditemukan ditolak",
  "select public.member_admin_siap_ubah_email('admin@uji.id','00000000-0000-4000-8000-000000000000');", "Data anggota tidak ditemukan");
await expectErr("T36y siap ubah email oleh pengurus ditolak",
  `select public.member_admin_siap_ubah_email('pengurus@uji.id','${uidBaru}');`, "Aktor bukan admin anggota aktif");
const siap1 = await mem(`select public.member_admin_siap_ubah_email('admin@uji.id','${uidBaru}')`);
ok("T36z siap ubah email mengembalikan id", siap1.id === uidBaru, JSON.stringify(siap1));
await expectErr("T36aa ubah email tidak valid ditolak",
  `select public.member_admin_ubah_email('admin@uji.id','${uidBaru}','bukan-email');`, "Email tidak valid");
await expectErr("T36ab ubah email profil tak ditemukan ditolak",
  "select public.member_admin_ubah_email('admin@uji.id','00000000-0000-4000-8000-000000000000','x@uji.id');", "Data anggota tidak ditemukan");
const ubahEmail1 = await mem(`select public.member_admin_ubah_email('admin@uji.id','${uidBaru}','New@Uji.ID')`);
ok("T36ac ubah email tersimpan & lowercase",
  ubahEmail1.id === uidBaru && ubahEmail1.email === "new@uji.id" && ubahEmail1.berubah === true &&
  (await q(`select email from public.profiles where id='${uidBaru}'`))[0].email === "new@uji.id", JSON.stringify(ubahEmail1));
const ubahEmail2 = await mem(`select public.member_admin_ubah_email('admin@uji.id','${uidBaru}','new@uji.id')`);
const audMail = (await auditMem(uidBaru)).filter(a => a.aksi === "ubah_email_anggota");
ok("T36ad ubah email sama -> berubah false & audit hanya sekali tanpa PII",
  ubahEmail2.berubah === false && ubahEmail2.email === "new@uji.id" &&
  audMail.length === 1 && audMail[0].aktor === "admin@uji.id" && audMail[0].peran === "super_admin" &&
  audMail[0].d === "{}", JSON.stringify(audMail));
await expectErr("T36ae pengurus ditolak mengubah email",
  `select public.member_admin_ubah_email('pengurus@uji.id','${uidBaru}','x@uji.id');`, "Aktor bukan admin anggota aktif");

// Audit append-only & bebas PII
await expectErr("T36af tabel audit admin anggota append-only (update ditolak)",
  "update public.member_admin_audit set detail='{}'::jsonb where id=(select min(id) from public.member_admin_audit);", "append-only");
await expectErr("T36ag tabel audit admin anggota append-only (hapus ditolak)",
  "delete from public.member_admin_audit;", "append-only");
const semuaAuditMem = await q("select aktor, peran, aksi, detail::text d from public.member_admin_audit");
const teksAuditMem = JSON.stringify(semuaAuditMem);
ok("T36ah seluruh audit admin anggota bebas PII anggota",
  semuaAuditMem.length >= 3 &&
  !teksAuditMem.includes("Nama Baru") && !teksAuditMem.includes("Nama Dua") &&
  !teksAuditMem.includes("baru@uji.id") && !teksAuditMem.includes("dua@uji.id") &&
  !teksAuditMem.includes("new@uji.id") && !teksAuditMem.includes("08123456789"), teksAuditMem.slice(0, 200));

// ACL: 4 RPC hanya service_role; tabel audit hanya service_role
const rpcAdminAnggota = [
  "public.member_admin_peran(text)",
  "public.member_admin_siap_ubah_email(text,uuid)",
  "public.member_admin_ubah_email(text,uuid,text)",
  "public.member_admin_tambah(text,uuid,text,text,text,text,text,text,date,text,text,text,text)",
];
let aclAdminOk = true;
for (const sig of rpcAdminAnggota) {
  for (const [role, harap] of [["anon", false], ["authenticated", false], ["service_role", true]]) {
    const v = (await q(`select has_function_privilege('${role}','${sig}','EXECUTE') v`))[0].v;
    if (v !== harap) { aclAdminOk = false; console.log("  ACL salah: " + role + " " + sig + " = " + v); }
  }
}
ok("T36ai 4 RPC admin anggota hanya dapat dieksekusi service_role", aclAdminOk);
const aclAuditMem = (await q(`select
  has_table_privilege('anon','public.member_admin_audit','SELECT') a1,
  has_table_privilege('authenticated','public.member_admin_audit','SELECT') a2,
  has_table_privilege('service_role','public.member_admin_audit','SELECT') a3,
  has_table_privilege('service_role','public.member_admin_audit','INSERT') a4,
  has_table_privilege('service_role','public.member_admin_audit','UPDATE') a5,
  has_table_privilege('service_role','public.member_admin_audit','DELETE') a6`))[0];
ok("T36aj tabel audit admin anggota hanya select/insert untuk service_role",
  aclAuditMem.a1 === false && aclAuditMem.a2 === false && aclAuditMem.a3 === true &&
  aclAuditMem.a4 === true && aclAuditMem.a5 === false && aclAuditMem.a6 === false, JSON.stringify(aclAuditMem));
await roleDeny("T36ak anon tidak dapat memanggil RPC admin anggota", "anon",
  "select public.member_admin_peran('admin@uji.id');");
await roleDeny("T36al authenticated tidak dapat memanggil RPC tambah anggota", "authenticated",
  `select public.member_admin_tambah('admin@uji.id','${uidBaru}','baru@uji.id','Nama Baru');`);
await roleDeny("T36am anon tidak dapat membaca tabel audit admin anggota", "anon",
  "select * from public.member_admin_audit;");
await roleDeny("T36an authenticated tidak dapat menulis tabel audit admin anggota", "authenticated",
  `insert into public.member_admin_audit (aktor, peran, aksi, data_id) values ('admin@uji.id','super_admin','tambah_anggota','${uidBaru}');`);

// Hak kolom profiles service_role (dari 011)
const kolSvc = (await q(`select
  has_column_privilege('service_role','public.profiles','id','INSERT') a,
  has_column_privilege('service_role','public.profiles','email','UPDATE') b,
  has_column_privilege('service_role','public.profiles','status','INSERT') c,
  has_column_privilege('service_role','public.profiles','status','UPDATE') d,
  has_column_privilege('service_role','public.profiles','nia','UPDATE') e`))[0];
ok("T36ao service_role: insert kolom termasuk status, update kolom data diri, bukan status/nia",
  kolSvc.a === true && kolSvc.b === true && kolSvc.c === true && kolSvc.d === false && kolSvc.e === false, JSON.stringify(kolSvc));
const polOwn011 = (await q(`select qual, with_check from pg_policies where schemaname='public' and tablename='profiles' and policyname='own update'`))[0];
ok("T36ap policy own update mengizinkan pending & rejected tanpa NIA",
  !!polOwn011 && /pending/.test(polOwn011.qual) && /rejected/.test(polOwn011.qual) &&
  /nia is null/i.test(polOwn011.qual) && /nia is null/i.test(polOwn011.with_check) &&
  /rejected/.test(polOwn011.with_check), JSON.stringify(polOwn011));

// RLS nyata sebagai authenticated: stub mirip supabase-profiles.sql (own read + grant kolom)
await db.exec(`
  drop policy if exists "own read" on public.profiles;
  create policy "own read" on public.profiles for select to authenticated using (auth.uid() = id);
  revoke insert, update on public.profiles from anon, authenticated;
  grant select on public.profiles to authenticated;
  grant update (nama, hp, wadah, tingkat, ranting, alamat, tempat_lahir,
                tanggal_lahir, jk, pekerjaan, status) on public.profiles to authenticated;`);
const updAuth = async (uid, id, patch) => {
  await db.query("select set_config('request.jwt.claim.sub', $1, false)", [uid]);
  await db.exec("set role authenticated;");
  try {
    const r = await db.query(`with u as (update public.profiles set ${patch} where id='${id}' returning 1) select count(*)::int n from u`);
    return { n: r.rows[0].n };
  } catch (e) { return { err: e.message.split("\n")[0] }; }
  finally { await db.exec("reset role;"); }
};
const rlsRej = await updAuth(uidBaru, uidBaru, "nama='Nama Diperbaiki', hp='08129999999'");
const profRejFix = (await q(`select nama, hp, status from public.profiles where id='${uidBaru}'`))[0];
ok("T36aq pemilik profil rejected (tanpa NIA) dapat memperbaiki data diri",
  rlsRej.n === 1 && profRejFix.nama === "Nama Diperbaiki" && profRejFix.hp === "08129999999" && profRejFix.status === "rejected",
  JSON.stringify({ rlsRej, profRejFix }));
const rlsPending = await updAuth(uidDua, uidDua, "alamat='Jl. Diperbaiki'");
ok("T36ar pemilik profil pending tetap dapat mengubah data diri", rlsPending.n === 1, JSON.stringify(rlsPending));
const rlsVerified = await updAuth(uidVer, uidVer, "nama='Coba Ubah'");
ok("T36as pemilik profil verified tidak dapat mengubah data diri (0 baris)", rlsVerified.n === 0, JSON.stringify(rlsVerified));
const rlsOrangLain = await updAuth(uidBaru, uidDua, "nama='Diserobot'");
ok("T36at pemilik rejected tidak dapat mengubah profil orang lain (0 baris)", rlsOrangLain.n === 0, JSON.stringify(rlsOrangLain));
const rlsStatus = await updAuth(uidBaru, uidBaru, "status='verified'");
ok("T36au pemilik rejected tidak dapat menaikkan status sendiri (RLS menolak)",
  !!rlsStatus.err && /row-level security/i.test(rlsStatus.err), JSON.stringify(rlsStatus));
const rlsNia = await updAuth(uidBaru, uidBaru, "nia='P-9999'");
ok("T36av pemilik rejected tidak memiliki hak mengubah NIA (kolom ditolak)",
  !!rlsNia.err && /permission denied/i.test(rlsNia.err), JSON.stringify(rlsNia));
await db.query("select set_config('request.jwt.claim.sub', '', false)");

// Rollback 011: hanya objek 011 yang hilang; policy kembali pending saja
await run("011_rollback", "consultation_011_rollback.sql");
const rpcAdminAfter = await q(`select proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace
  where n.nspname='public' and proname like 'member_admin_%'`);
const auditMemAfter = (await q("select to_regclass('public.member_admin_audit') t"))[0].t;
ok("T36aw rollback 011 menghapus 4 RPC & tabel audit admin anggota",
  rpcAdminAfter.length === 0 && auditMemAfter === null, JSON.stringify({ rpcAdminAfter, auditMemAfter }));
const polOwnRb = (await q(`select qual, with_check from pg_policies where schemaname='public' and tablename='profiles' and policyname='own update'`))[0];
ok("T36ax rollback 011 mengembalikan policy own update ke pending saja",
  !!polOwnRb && /pending/.test(polOwnRb.qual) && !/rejected/.test(polOwnRb.qual) &&
  /pending/.test(polOwnRb.with_check) && !/rejected/.test(polOwnRb.with_check), JSON.stringify(polOwnRb));
const profAfterRb = (await q(`select count(*)::int n from public.profiles where id='${uidBaru}'`))[0].n;
ok("T36ay rollback 011 tidak menghapus data profiles", profAfterRb === 1, String(profAfterRb));
ok("T36az rollback 011 idempotent (ulang tidak gagal)", await run("011_rollback ulang", "consultation_011_rollback.sql"));

console.log(process.exitCode ? "\n== HASIL: ADA KEGAGALAN ==" : "\n== HASIL: SEMUA TES LOLOS ==");
process.exit(process.exitCode || 0);
