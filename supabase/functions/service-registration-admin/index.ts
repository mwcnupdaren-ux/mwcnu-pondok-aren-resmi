// ============================================================
// Edge Function: service-registration-admin
// Inbox admin untuk pendaftaran majelis taklim & permintaan ambulans.
//
// Keamanan:
//   * Wajib JWT staf (verify_jwt=true + verifikasi ulang via GoTrue).
//   * Peran CMS diambil dari database (public.staff) lewat RPC
//     consultation_svc_layanan_peran — TIDAK pernah dari body.
//   * Hanya super_admin/pengurus (serta alias lama admin/editor) yang
//     berwenang; jurnalis & ustadz ditolak 403.
//   * Akses data hanya lewat RPC service_role; RLS tabel tetap deny-all.
//   * Audit tanpa PII dicatat RPC di layanan_admin_audit.
//   * Rate limit dipisah: baca (list/detail) vs tulis (status/arsip/hapus).
// ============================================================

import { resolveConfig } from '../_shared/bootstrap.ts';
import { Db } from '../_shared/db.ts';
import { clientIp, jsonResponse, readJson, serve } from '../_shared/http.ts';
import { guardRateLimit } from '../_shared/guard.ts';
import { authenticateLayananStaff } from '../_shared/auth.ts';
import {
  action,
  boolean,
  integer,
  jenisLayanan,
  optionalText,
  statusLayanan,
  uuid,
} from '../_shared/validation.ts';

const AKSI = ['list', 'detail', 'status', 'arsip', 'hapus'];
const AKSI_TULIS = ['status', 'arsip', 'hapus'];

export default {
  async fetch(req: Request): Promise<Response> {
    const cfg = resolveConfig(Deno.env.toObject());
    if (cfg instanceof Response) return cfg;

    return serve(req, cfg.allowedOrigins, ['POST'], async (ctx) => {
      const db = new Db(cfg.supabaseUrl, cfg.serviceRoleKey, cfg.anonKey);
      const body = await readJson(req);
      const act = action(body.action, AKSI);

      await guardRateLimit(
        db,
        cfg,
        clientIp(req),
        AKSI_TULIS.includes(act) ? 'layanan-admin-tulis' : 'layanan-admin-baca',
      );

      const staff = await authenticateLayananStaff(req, db);
      const jenis = jenisLayanan(body.jenis);

      if (act === 'list') {
        const status =
          body.status === undefined || body.status === null || body.status === ''
            ? null
            : statusLayanan(jenis, body.status);
        const cari = optionalText(body.cari, 'Kata pencarian', 1, 100);
        const limit = integer(body.limit, 'limit', 1, 100, 25);
        const offset = integer(body.offset, 'offset', 0, 100000, 0);
        const arsip = body.arsip === undefined ? false : boolean(body.arsip, 'arsip');
        const data = await db.rpc<unknown>('consultation_svc_layanan_daftar', {
          p_aktor: staff.email,
          p_jenis: jenis,
          p_status: status,
          p_cari: cari || null,
          p_limit: limit,
          p_offset: offset,
          p_arsip: arsip,
        });
        return jsonResponse(200, { ok: true, data }, ctx.headers);
      }

      const id = uuid(body.id, 'Data layanan');

      if (act === 'detail') {
        const data = await db.rpc<unknown>('consultation_svc_layanan_detail', {
          p_aktor: staff.email,
          p_jenis: jenis,
          p_id: id,
        });
        return jsonResponse(200, { ok: true, data }, ctx.headers);
      }

      if (act === 'status') {
        const status = statusLayanan(jenis, body.status);
        const data = await db.rpc<unknown>('consultation_svc_layanan_status', {
          p_aktor: staff.email,
          p_jenis: jenis,
          p_id: id,
          p_status: status,
        });
        return jsonResponse(200, { ok: true, data }, ctx.headers);
      }

      if (act === 'arsip') {
        const arsip = body.arsip === undefined ? true : boolean(body.arsip, 'arsip');
        const data = await db.rpc<unknown>('consultation_svc_layanan_arsip', {
          p_aktor: staff.email,
          p_jenis: jenis,
          p_id: id,
          p_arsip: arsip,
        });
        return jsonResponse(200, { ok: true, data }, ctx.headers);
      }

      // act === 'hapus'
      const data = await db.rpc<unknown>('consultation_svc_layanan_hapus', {
        p_aktor: staff.email,
        p_jenis: jenis,
        p_id: id,
      });
      return jsonResponse(200, { ok: true, data }, ctx.headers);
    });
  },
};
