// ============================================================
// Edge Function: service-registration
// Pendaftaran publik layanan MWCNU Pondok Aren:
//   * action "majelis"  -> undang ustadz / daftar majelis taklim
//   * action "ambulans" -> permintaan ambulans
//
// Keamanan:
//   * Tanpa JWT (formulir publik), dilindungi rate-limit per IP,
//     honeypot `website`, validasi ketat, dan CORS allowlist.
//   * Persetujuan privasi WAJIB true sebelum data dikirim.
//   * Akses database hanya lewat RPC service_role (RLS deny-all).
//   * Idempotensi aman-retry melalui `client_ref` unik.
//   * Data pribadi tidak pernah dicatat ke log/audit.
// ============================================================

import { resolveConfig } from '../_shared/bootstrap.ts';
import { Db } from '../_shared/db.ts';
import { clientIp, jsonResponse, readJson, serve } from '../_shared/http.ts';
import { guardRateLimit } from '../_shared/guard.ts';
import { badRequest } from '../_shared/errors.ts';
import { action, optionalText, text } from '../_shared/validation.ts';

const HP_RE = /^\+?[0-9]{8,15}$/;
const REF_RE = /^[A-Za-z0-9_.:-]{8,80}$/;
const TGL_RE = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;

interface PendaftaranHasil {
  id: string;
  status: string;
  created_at: string;
  duplikat: boolean;
}

function nomorHp(value: unknown): string {
  const s = typeof value === 'string' ? value.replace(/[\s().-]/g, '').trim() : '';
  if (!HP_RE.test(s)) throw badRequest('Nomor HP tidak valid');
  return s;
}

function referensi(value: unknown): string | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'string') throw badRequest('Referensi pendaftaran tidak valid');
  const s = value.trim();
  if (s === '') return null;
  if (!REF_RE.test(s)) throw badRequest('Referensi pendaftaran tidak valid');
  return s;
}

function tanggal(value: unknown): string | null {
  if (value === undefined || value === null) return null;
  if (typeof value !== 'string') throw badRequest('Tanggal tidak valid');
  const s = value.trim();
  if (s === '') return null;
  if (!TGL_RE.test(s)) throw badRequest('Tanggal tidak valid');
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    throw badRequest('Tanggal tidak valid');
  }
  return s;
}

function jumlahJamaah(value: unknown): number | null {
  if (value === undefined || value === null) return null;
  if (typeof value === 'string' && value.trim() === '') return null;
  const n =
    typeof value === 'number'
      ? value
      : typeof value === 'string'
        ? Number(value.trim())
        : Number.NaN;
  if (!Number.isInteger(n) || n < 1 || n > 100000) {
    throw badRequest('Jumlah jamaah tidak valid');
  }
  return n;
}

export default {
  async fetch(req: Request): Promise<Response> {
    const cfg = resolveConfig(Deno.env.toObject());
    if (cfg instanceof Response) return cfg;

    return serve(req, cfg.allowedOrigins, ['POST'], async (ctx) => {
      const db = new Db(cfg.supabaseUrl, cfg.serviceRoleKey, cfg.anonKey);
      const body = await readJson(req);

      // Honeypot: field tersembunyi yang hanya diisi bot.
      if (typeof body.website === 'string' && body.website.trim() !== '') {
        throw badRequest('Permintaan tidak dapat diproses');
      }

      const act = action(body.action, ['majelis', 'ambulans']);
      await guardRateLimit(
        db,
        cfg,
        clientIp(req),
        act === 'majelis' ? 'layanan-daftar' : 'layanan-ambulans',
      );

      if (body.persetujuan_privasi !== true) {
        throw badRequest('Persetujuan privasi wajib diberikan');
      }
      const sumber = body.sumber === 'android' ? 'android' : 'web';
      const ref = referensi(body.client_ref);

      if (act === 'ambulans') {
        const nama = text(body.nama, 'Nama', 2, 120);
        const hp = nomorHp(body.hp);
        const lokasi = text(body.lokasi, 'Lokasi penjemputan', 3, 500);
        const tujuan = optionalText(body.tujuan, 'Tujuan', 1, 300);
        const kondisi = optionalText(body.kondisi, 'Kondisi', 1, 2000);

        const hasil = await db.rpc<PendaftaranHasil>('consultation_svc_minta_ambulans', {
          p_nama: nama,
          p_hp: hp,
          p_lokasi: lokasi,
          p_tujuan: tujuan || null,
          p_kondisi: kondisi || null,
          p_setuju_privasi: true,
          p_sumber: sumber,
          p_client_ref: ref,
        });
        return jsonResponse(
          201,
          {
            ok: true,
            data: {
              id: hasil.id,
              status: hasil.status,
              created_at: hasil.created_at,
              duplikat: hasil.duplikat,
            },
          },
          ctx.headers,
        );
      }

      // act === 'majelis'
      const jenisRaw = typeof body.jenis === 'string' ? body.jenis.trim().toLowerCase() : '';
      if (jenisRaw !== 'undang' && jenisRaw !== 'daftar') {
        throw badRequest('Jenis pendaftaran tidak valid');
      }
      const nama = text(body.nama, 'Nama', 2, 150);
      const hp = nomorHp(body.hp);
      const cat = optionalText(body.cat, 'Catatan', 1, 1000);

      let hasil: PendaftaranHasil;
      if (jenisRaw === 'undang') {
        const acara = text(body.acara, 'Nama kegiatan', 2, 150);
        const tempat = text(body.tempat, 'Tempat', 2, 300);
        const ranting = optionalText(body.ranting, 'Ranting', 2, 120);
        const tema = optionalText(body.tema, 'Tema', 1, 300);
        const tgl = tanggal(body.tgl);

        hasil = await db.rpc<PendaftaranHasil>('consultation_svc_daftar_majelis', {
          p_jenis: 'undang',
          p_nama: nama,
          p_hp: hp,
          p_ranting: ranting || null,
          p_acara: acara,
          p_tgl: tgl,
          p_tempat: tempat,
          p_tema: tema || null,
          p_asuh: null,
          p_hari: null,
          p_jam: null,
          p_jml: null,
          p_cat: cat || null,
          p_setuju_privasi: true,
          p_sumber: sumber,
          p_client_ref: ref,
        });
      } else {
        const asuh = text(body.asuh, 'Pengasuh', 2, 150);
        const ranting = text(body.ranting, 'Ranting', 2, 120);
        const tempat = text(body.tempat, 'Tempat', 2, 300);
        const hari = text(body.hari, 'Hari', 2, 80);
        const jam = optionalText(body.jam, 'Jam', 1, 30);
        const jml = jumlahJamaah(body.jml);

        hasil = await db.rpc<PendaftaranHasil>('consultation_svc_daftar_majelis', {
          p_jenis: 'daftar',
          p_nama: nama,
          p_hp: hp,
          p_ranting: ranting,
          p_acara: null,
          p_tgl: null,
          p_tempat: tempat,
          p_tema: null,
          p_asuh: asuh,
          p_hari: hari,
          p_jam: jam || null,
          p_jml: jml,
          p_cat: cat || null,
          p_setuju_privasi: true,
          p_sumber: sumber,
          p_client_ref: ref,
        });
      }

      return jsonResponse(
        201,
        {
          ok: true,
          data: {
            id: hasil.id,
            status: hasil.status,
            created_at: hasil.created_at,
            duplikat: hasil.duplikat,
          },
        },
        ctx.headers,
      );
    });
  },
};
