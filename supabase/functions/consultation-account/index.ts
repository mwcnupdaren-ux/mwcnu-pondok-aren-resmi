// ============================================================
// Edge Function: consultation-account
// Konsultasi terhubung ke akun warga (Supabase Auth).
//
// Keamanan:
//   * Identitas HANYA dari Bearer JWT yang diverifikasi GoTrue
//     (db.getUser) — TIDAK pernah diambil dari body.
//   * Semua RPC memakai p_user hasil verifikasi; RPC hanya bisa
//     dieksekusi service_role.
//   * Akses tiket milik akun lain dipetakan RPC menjadi
//     "Tiket tidak ditemukan" (tidak membocorkan keberadaan).
//   * Tautan tiket dengan kredensial (nomor + secret) memakai
//     HMAC pepper server — secret plaintext tidak pernah disimpan.
//   * Rate limit dipisah: baca (list/view/lampiran) vs tulis
//     (link/message/consent).
// ============================================================

import { resolveConfig } from '../_shared/bootstrap.ts';
import { Db } from '../_shared/db.ts';
import { clientIp, jsonResponse, readJson, serve } from '../_shared/http.ts';
import { guardRateLimit } from '../_shared/guard.ts';
import { bearerToken } from '../_shared/auth.ts';
import { hashSecret } from '../_shared/secret.ts';
import { logSecurityEvent } from '../_shared/audit.ts';
import { AppError, unauthorized } from '../_shared/errors.ts';
import {
  LIMITS,
  action,
  boolean,
  isUuid,
  nomorTiket,
  secretTiket,
  text,
  uuid,
} from '../_shared/validation.ts';

const BUCKET = 'consultation-private';
const BACA = new Set(['list', 'view', 'lampiran']);

interface MetaLampiran {
  id: string;
  storage_path: string;
  nama_file: string;
  mime: string;
}

async function verifikasiAkun(
  db: Db,
  req: Request,
  akt: string,
): Promise<string> {
  const token = bearerToken(req);
  if (!token) {
    await logSecurityEvent(db, {
      aktor: 'sistem',
      aktorJenis: 'sistem',
      aksi: 'sesi_akun_gagal',
      detail: { endpoint: 'account', aksi: akt, sebab: 'token_tidak_ada' },
    });
    throw unauthorized('Sesi akun diperlukan');
  }

  const user = await db.getUser(token);
  const anon = (user as { is_anonymous?: unknown } | null)?.is_anonymous === true;
  const id = (user?.id ?? '').trim().toLowerCase();
  if (!user || !id || anon || !isUuid(id)) {
    await logSecurityEvent(db, {
      aktor: 'sistem',
      aktorJenis: 'sistem',
      aksi: 'sesi_akun_gagal',
      detail: { endpoint: 'account', aksi: akt, sebab: 'token_tidak_valid' },
    });
    throw unauthorized('Sesi tidak valid atau kedaluwarsa');
  }
  return id;
}

function tiketId(body: Record<string, unknown>): string {
  const raw = body.ticket ?? body.id;
  return uuid(raw, 'Tiket');
}

export default {
  async fetch(req: Request): Promise<Response> {
    const cfg = resolveConfig(Deno.env.toObject());
    if (cfg instanceof Response) return cfg;

    return serve(req, cfg.allowedOrigins, ['POST'], async (ctx) => {
      const db = new Db(cfg.supabaseUrl, cfg.serviceRoleKey, cfg.anonKey);
      const body = await readJson(req);
      const act = action(body.action ?? 'list', [
        'list',
        'link',
        'view',
        'message',
        'consent',
        'lampiran',
      ]);

      await guardRateLimit(
        db,
        cfg,
        clientIp(req),
        BACA.has(act) ? 'akun-baca' : 'akun-tulis',
      );

      const userId = await verifikasiAkun(db, req, act);

      try {
        if (act === 'list') {
          const data = await db.rpc<unknown>('consultation_svc_akun_daftar_tiket', {
            p_user: userId,
          });
          return jsonResponse(200, { ok: true, data }, ctx.headers);
        }

        if (act === 'link') {
          const nomor = nomorTiket(body.nomor);
          const secret = secretTiket(body.secret);
          const hash = await hashSecret(secret, cfg.secretPepper);
          const data = await db.rpc<unknown>('consultation_svc_akun_tautkan_tiket', {
            p_user: userId,
            p_nomor: nomor,
            p_secret_hash: hash,
            // Tautan dari akun selalu kredensial; 'pembuatan' hanya dari server.
            p_linked_via: 'kredensial',
          });
          return jsonResponse(200, { ok: true, data }, ctx.headers);
        }

        const tiket = tiketId(body);

        if (act === 'view') {
          const data = await db.rpc<unknown>('consultation_svc_akun_detail_tiket', {
            p_user: userId,
            p_tiket: tiket,
          });
          return jsonResponse(200, { ok: true, data }, ctx.headers);
        }

        if (act === 'message') {
          const isi = text(body.isi, 'Pesan', 1, LIMITS.pesanMax);
          const data = await db.rpc<unknown>('consultation_svc_akun_pesan', {
            p_user: userId,
            p_tiket: tiket,
            p_isi: isi,
          });
          return jsonResponse(201, { ok: true, data }, ctx.headers);
        }

        if (act === 'consent') {
          const setuju = boolean(body.setuju, 'setuju');
          const data = await db.rpc<unknown>('consultation_svc_akun_persetujuan', {
            p_user: userId,
            p_tiket: tiket,
            p_setuju: setuju,
          });
          return jsonResponse(200, { ok: true, data }, ctx.headers);
        }

        // act === 'lampiran'
        const attachment = uuid(body.attachment, 'Lampiran');
        const meta = await db.rpc<MetaLampiran>('consultation_svc_akun_lampiran_ambil', {
          p_user: userId,
          p_tiket: tiket,
          p_attachment: attachment,
        });
        const url = await db.storageSign(BUCKET, meta.storage_path, 120);
        await logSecurityEvent(db, {
          aktor: userId,
          aktorJenis: 'pemohon',
          aksi: 'lampiran_diunduh',
          ticketId: tiket,
          detail: { attachment_id: meta.id, akun_warga: true },
        });
        return jsonResponse(
          200,
          { ok: true, data: { ...meta, url, expires_in: 120 } },
          ctx.headers,
        );
      } catch (error) {
        // Kredensial tautan salah dicatat tanpa secret / isi pesan.
        if (error instanceof AppError && error.status === 401) {
          await logSecurityEvent(db, {
            aktor: 'sistem',
            aktorJenis: 'sistem',
            aksi: 'akses_tiket_gagal',
            detail: { endpoint: 'account', aksi: act },
          });
        }
        throw error;
      }
    });
  },
};
