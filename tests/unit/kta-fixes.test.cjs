/* Pemeriksaan statis perbaikan audit KTA (K-1 s.d. K-8):
   RLS rejected, member-admin Edge + migrasi 011, panel admin, web/Android. */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..', '..');
let failed = 0;
function cek(label, fn) {
  try {
    fn();
    console.log('OK   ' + label);
  } catch (e) {
    failed++;
    console.log('GAGAL ' + label + ' -> ' + e.message);
  }
}
function read(rel) { return fs.readFileSync(path.join(ROOT, rel), 'utf8'); }

cek('sintaks JS web/admin/Android valid', () => {
  for (const rel of [
    'js/app.js',
    'admin/admin.js',
    'app/www/js/api.js',
    'app/www/js/screens/profil.js',
  ]) {
    const r = spawnSync(process.execPath, ['--check', rel], { cwd: ROOT, encoding: 'utf8' });
    assert.strictEqual(r.status, 0, rel + ': ' + (r.stderr || '') + (r.stdout || ''));
  }
});

cek('web K-1/K-2/K-3/K-7: tombol Simpan data, refresh status, fallback aman', () => {
  const html = read('index.html');
  assert.ok(html.indexOf('id="k-save"') > -1, 'tombol #k-save tidak ada');
  assert.ok(html.indexOf('id="pr-refresh"') > -1, 'tombol #pr-refresh tidak ada');
  assert.ok(html.indexOf('id="pr-ro-note"') > -1, 'catatan #pr-ro-note tidak ada');
  const app = read('js/app.js');
  assert.ok(app.indexOf('function profSave') > -1);
  assert.ok(app.indexOf("select=id") > -1, 'cek baris sebelum POST tidak ada');
  assert.ok(app.indexOf('perubahan data ditolak') > -1, 'pesan perubahan ditolak tidak ada');
  assert.ok(app.indexOf('window.MWC_KARTU={draw:draw,refresh:') > -1, 'refresh kartu tidak diekspos');
  assert.ok(app.indexOf("status === 'rejected'") > -1 || app.indexOf("'rejected'") > -1);
  assert.ok(app.indexOf('fungsi simpanKartu') > -1 || app.indexOf('simpanKartu') > -1);
});

cek('Android K-3/K-6/K-7: profil rejected bisa diedit, cek baris sebelum POST, auto refresh', () => {
  const api = read('app/www/js/api.js');
  assert.ok(api.indexOf('terkunci') > -1, 'pesan data terkunci tidak ada');
  assert.ok(api.indexOf("select=id") > -1, 'cek baris profil sebelum POST tidak ada');
  assert.ok(api.indexOf('signers') > -1 && api.indexOf('created_at') > -1);
  const prof = read('app/www/js/screens/profil.js');
  assert.ok(prof.indexOf('refreshUser') > -1, 'auto refresh status tidak ada');
  assert.ok(prof.indexOf("'rejected'") > -1);
});

cek('admin K-4/K-8: dialog 10 kolom, guard verifikasi/NIA, panggil member-admin', () => {
  const admin = read('admin/admin.js');
  for (const token of [
    'openMemberDialog',
    'memberCheck',
    'memberAdminApi',
    'member-admin',
    "action: 'tambah'",
    "action: 'ubah_email'",
    'data-edit=',
    'id="madd"',
  ]) {
    assert.ok(admin.indexOf(token) > -1, 'token tidak ada di admin.js: ' + token);
  }
  for (const fld of [
    'mem-nama', 'mem-email', 'mem-hp', 'mem-jk', 'mem-wadah',
    'mem-tl', 'mem-tgl', 'mem-al', 'mem-tingkat', 'mem-rt', 'mem-kerja',
  ]) {
    assert.ok(admin.indexOf(fld) > -1, 'kolom dialog tidak ada: ' + fld);
  }
  assert.ok(admin.indexOf('Data belum lengkap untuk verifikasi') > -1, 'guard verifikasi tidak ada');
  assert.ok(admin.indexOf('Data belum lengkap untuk menerbitkan NIA') > -1, 'guard NIA tidak ada');
});

cek('migrasi 011: RLS rejected, audit append-only, ACL service_role, rollback', () => {
  const sql = read('supabase/consultation/consultation_011_member_admin.sql');
  const rb = read('supabase/consultation/consultation_011_rollback.sql');
  assert.match(sql, /status in \('pending', 'rejected'\)/);
  assert.match(sql, /create table if not exists public\.member_admin_audit/);
  assert.match(sql, /enable row level security/);
  assert.match(sql, /consultation_append_only\(\)/);
  assert.match(sql, /from public, anon, authenticated;/);
  assert.match(sql, /to service_role;/);
  assert.match(sql, /create or replace function public\.member_admin_tambah/);
  assert.match(sql, /create or replace function public\.member_admin_ubah_email/);
  assert.ok(!/drop\s+table\s+(if\s+exists\s+)?public\.profiles/i.test(sql), 'migrasi 011 tidak boleh menghapus profiles');
  assert.match(rb, /status = 'pending'/);
  assert.match(rb, /begin;/);
  assert.match(rb, /commit;/);
  for (const fn of [
    'member_admin_peran',
    'member_admin_siap_ubah_email',
    'member_admin_ubah_email',
    'member_admin_tambah',
  ]) {
    assert.ok(sql.indexOf(fn) > -1, 'RPC tidak ada di migrasi 011: ' + fn);
    assert.ok(rb.indexOf(fn) > -1, 'rollback 011 tidak membatalkan: ' + fn);
  }
  assert.match(rb, /to_regprocedure|to_regclass/);
});

cek('Edge member-admin: verify_jwt, auth peran DB, rate limit, GoTrue admin API, RPC service_role', () => {
  const cfg = read('supabase/config.toml');
  assert.match(cfg, /\[functions\.member-admin\]\r?\nverify_jwt\s*=\s*true/);
  const edge = read('supabase/functions/member-admin/index.ts');
  assert.ok(edge.indexOf('authenticateMemberAdmin') > -1, 'auth admin tidak dipakai');
  assert.ok(edge.indexOf('guardRateLimit') > -1, 'rate limit tidak dipakai');
  assert.ok(edge.indexOf('anggota-admin-tulis') > -1, 'kebijakan rate limit tidak dipakai');
  assert.ok(edge.indexOf('createAuthUser') > -1, 'GoTrue create user tidak dipakai');
  assert.ok(edge.indexOf('updateAdminUser') > -1, 'GoTrue update user tidak dipakai');
  assert.ok(edge.indexOf('deleteAdminUser') > -1, 'pembersihan akun gagal tidak ada');
  for (const fn of ['member_admin_tambah', 'member_admin_siap_ubah_email', 'member_admin_ubah_email']) {
    assert.ok(edge.indexOf(fn) > -1, 'Edge tidak memanggil RPC: ' + fn);
  }
  const authTs = read('supabase/functions/_shared/auth.ts');
  assert.ok(authTs.indexOf('member_admin_peran') > -1);
  assert.ok(authTs.indexOf('MEMBER_ADMIN_ROLES') > -1);
  const dbTs = read('supabase/functions/_shared/db.ts');
  assert.ok(dbTs.indexOf('/auth/v1/admin/users') > -1);
  const valTs = read('supabase/functions/_shared/validation.ts');
  assert.ok(valTs.indexOf('anggotaFields') > -1);
  assert.ok(valTs.indexOf('RANTING_PRNU') > -1);
});

if (failed) process.exit(1);
console.log('\nSEMUA UJI KTA LULUS');
