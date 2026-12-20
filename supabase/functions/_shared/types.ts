// ============================================================
// Tipe bersama Edge Functions konsultasi.
// ============================================================

export type Role = 'admin_konsultasi' | 'konsultan' | 'reviewer';

export const ROLES: Role[] = ['admin_konsultasi', 'konsultan', 'reviewer'];

export interface StaffContext {
  /** Email hasil verifikasi JWT (auth.getUser) — bukan dari body. */
  email: string;
  /** Role dari tabel consultation_staff_roles — bukan dari body. */
  role: Role;
}

/** Peran CMS (public.staff) yang boleh membuka inbox pendaftaran layanan. */
export type LayananRole = 'super_admin' | 'admin' | 'pengurus' | 'editor';

export const LAYANAN_ROLES: LayananRole[] = ['super_admin', 'admin', 'pengurus', 'editor'];

export interface LayananStaffContext {
  email: string;
  role: LayananRole;
}

/** Kredensial tiket pemohon: nomor publik + secret (hanya hash disimpan). */
export interface TicketCredential {
  nomor: string;
  secret: string;
}

export interface AuditEvent {
  aktor: string;
  aktorJenis: 'pemohon' | 'staf' | 'sistem';
  aksi: string;
  ticketId?: string | null;
  detail?: Record<string, unknown>;
}

export interface RateResult {
  allowed: boolean;
  retry_after?: number;
  sisa?: number;
}
