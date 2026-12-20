// ============================================================
// Edge Function: member-admin
// Tambah anggota manual & ubah email login anggota KTA.
//
// Keamanan:
//   * Wajib JWT admin CMS (verify_jwt=true + verifikasi ulang via GoTrue).
//   * Peran diambil dari database (public.staff) lewat RPC
//     member_admin_peran — TIDAK pernah dari body. Hanya super_admin/admin.
//   * Akun login dibuat/diubah lewat GoTrue Admin API memakai service_role
//     yang hanya hidup di server.
//   * Akses data profil lewat RPC service_role (member_admin_*); RLS tabel
//     tetap berlaku untuk klien. Audit tanpa PII di member_admin_audit.
//   * Bila pembuatan profil gagal setelah akun login dibuat, akun login
//     dibersihkan kembali (best-effort). Perubahan email login dikembalikan
//     bila penyimpanan profil gagal.
//   * Rate limit tulis khusus anggota-admin-tulis.
// ============================================================

import { resolveConfig } from '../_shared/bootstrap.ts';
import { Db } from '../_shared/db.ts';
import { clientIp, jsonResponse, readJson, serve } from '../_shared/http.ts';
import { guardRateLimit } from '../_shared/guard.ts';
import { authenticateMemberAdmin } from '../_shared/auth.ts';
import { action, anggotaFields, email, uuid } from '../_shared/validation.ts';
import { internal, notFound } from '../_shared/errors.ts';
import { logWarn } from '../_shared/audit.ts';

const AKSI = ['tambah', 'ubah_email'];

export default {
  async fetch(req: Request): Promise<Response> {
    const cfg = resolveConfig(Deno.env.toObject());
    if (cfg instanceof Response) return cfg;

    return serve(req, cfg.allowedOrigins, ['POST'], async (ctx) => {
      const db = new Db(cfg.supabaseUrl, cfg.serviceRoleKey, cfg.anonKey);
      const body = await readJson(req);
      const act = action(body.action, AKSI);

      await guardRateLimit(db, cfg, clientIp(req), 'anggota-admin-tulis');

      const staff = await authenticateMemberAdmin(req, db);

      if (act === 'tambah') {
        const emailBaru = email(body.email, false);
        const data = anggotaFields(body);
        let userId = '';
        try {
          const created = await db.createAuthUser({ email: emailBaru });
          userId = created.id ?? '';
          if (!userId) throw internal();
          const out = await db.rpc<unknown>('member_admin_tambah', {
            p_aktor: staff.email,
            p_user_id: userId,
            p_email: emailBaru,
            p_nama: data.nama,
            p_hp: data.hp,
            p_jk: data.jk,
            p_wadah: data.wadah,
            p_tempat_lahir: data.tempat_lahir,
            p_tanggal_lahir: data.tanggal_lahir || null,
            p_alamat: data.alamat,
            p_tingkat: data.tingkat,
            p_ranting: data.ranting,
            p_pekerjaan: data.pekerjaan,
          });
          return jsonResponse(200, { ok: true, data: out }, ctx.headers);
        } catch (error) {
          if (userId) {
            try {
              await db.deleteAdminUser(userId);
            } catch (_e) {
              logWarn('gagal membersihkan akun login anggota', { aksi: 'tambah' });
            }
          }
          throw error;
        }
      }

      // act === 'ubah_email'
      const id = uuid(body.id, 'Anggota');
      const emailBaru = email(body.email, false);

      // Pastikan profil ada & pemanggil berwenang sebelum menyentuh GoTrue.
      await db.rpc<unknown>('member_admin_siap_ubah_email', {
        p_aktor: staff.email,
        p_id: id,
      });

      const target = await db.getAdminUser(id);
      if (!target) throw notFound('Akun login anggota tidak ditemukan');
      const emailLama = (target.email ?? '').trim().toLowerCase();
      const gantiAuth = emailLama !== emailBaru;

      if (gantiAuth) {
        await db.updateAdminUser(id, { email: emailBaru, email_confirm: true });
      }

      try {
        const out = await db.rpc<unknown>('member_admin_ubah_email', {
          p_aktor: staff.email,
          p_id: id,
          p_email: emailBaru,
        });
        return jsonResponse(200, { ok: true, data: out }, ctx.headers);
      } catch (error) {
        if (gantiAuth && emailLama) {
          try {
            await db.updateAdminUser(id, { email: emailLama });
          } catch (_e) {
            logWarn('gagal mengembalikan email akun login anggota', { aksi: 'ubah_email' });
          }
        }
        throw error;
      }
    });
  },
};
