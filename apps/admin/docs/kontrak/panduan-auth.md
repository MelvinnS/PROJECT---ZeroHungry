# Kontrak Integrasi Autentikasi & Keamanan (Supabase Auth + Next.js)

Dokumen ini menjadi panduan migrasi dari `demoAuthAdapter` (`apps/admin/lib/auth/demo-adapter.ts`) ke autentikasi produksi berbasis Supabase Auth / server-side session tanpa mengubah kontrak komponen UI.

## 1. Pemetaan Method `AuthAdapter` → Supabase Auth

| Method `AuthAdapter` | Implementasi Demo (Saat Ini) | Implementasi Produksi (Supabase Auth) |
|---|---|---|
| `masuk(email, sandi)` | Cek `localStorage` + lockout 5× gagal (60 dtk) | `supabase.auth.signInWithPassword({ email, password })` + cek `supabase.auth.mfa.getAuthenticatorAssuranceLevel()` untuk `aal2` |
| `keluar()` | Hapus status login di `localStorage` | `supabase.auth.signOut({ scope: "local" })` |
| `ubahSandi(...)` | Validasi NIST 800-63B + step-up 5 menit | `supabase.auth.updateUser({ password })` (wajib AAL2 / reauthentication) |
| `daftarkan2FA(email)` | `generateBase32Secret()` + `otpauth://` + QR SVG | `supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: "Authenticator" })` |
| `verifikasi2FA(kode)` | Web Crypto RFC 6238 (`HMAC-SHA1`, 30 dtk, ±1 window) | `supabase.auth.mfa.challengeAndVerify({ factorId, code })` |
| `nonaktifkan2FA()` | Cek step-up & kebijakan Super Admin | `supabase.auth.mfa.unenroll({ factorId })` setelah step-up AAL2 |
| `kodePemulihan(kode?)` | 10 kode sekali pakai di `localStorage` | Tabel `admin_recovery_codes` ter-hash (`argon2id` / `bcrypt`), verifikasi via Edge Function / RPC `consume_recovery_code` |
| `sesi()` | Snapshot `AuthStateSnapshot` | `supabase.auth.getUser()` + `supabase.auth.mfa.listFactors()` + tabel `admin_sessions` |
| `stepUp(...)` | Token TTL 5 menit di state | `supabase.auth.reauthenticate()` / `mfa.challengeAndVerify()` |
| `keluarPerangkatLain()` | Hapus sesi non-current di store | `supabase.auth.signOut({ scope: "others" })` |

## 2. Cookie `httpOnly`, Header Keamanan & Rate Limit
1. **Cookie `httpOnly`**: Gunakan `@supabase/ssr` pada Next.js Route Handler / Middleware agar access & refresh token disimpan di cookie `HttpOnly; Secure; SameSite=Lax`, **bukan** di `localStorage`.
2. **Header Keamanan (`next.config.ts` / Reverse Proxy)**:
   - `Content-Security-Policy` (ketat untuk `script-src`, `frame-src` hanya `youtube-nocookie.com` & `player.vimeo.com`).
   - `Strict-Transport-Security: max-age=31536000; includeSubDomains`
   - `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`.
3. **Rate Limit & Lockout**: Terapkan rate limit di Edge/API Gateway (mis. Upstash Redis / Cloudflare WAF: maks 5 percobaan login gagal per IP/email per menit) dan audit log ke tabel `admin_audit_logs` (immutable).

## 3. Matriks Kepatuhan OWASP ASVS Level 1 (Ringkasan)

| Area ASVS L1 | Status Saat Ini (UI Demo) | Kebutuhan Backend Produksi |
|---|---|---|
| V2.1 Password Security (NIST 800-63B) | **Terpenuhi di UI** (min 8/12+, tanpa aturan komposisi memaksa, cek sandi umum & identitas, `autocomplete="new-password"`) | Hash Argon2id/bcrypt + cek HaveIBeenPwned k-anonymity di server |
| V2.2 General Authenticator (Lockout & Error Generik) | **Terpenuhi di UI** (error generik + lockout 5× simulasi) | Rate-limiting & lockout terpusat di server/Redis |
| V2.8 One-Time Verifier (TOTP RFC 6238) | **Terpenuhi di UI** (Web Crypto HMAC-SHA1, QR + manual + 10 kode pemulihan) | Enkripsi & verifikasi TOTP secret di Supabase Auth MFA (server) |
| V3.3 Session Logout & Idle Timeout | **Terpenuhi di UI** (idle 30 mnt + `"Keluar dari perangkat lain"`) | Revokasi refresh token & cookie `httpOnly` di server |
| V4.3 Step-Up Auth untuk Aksi Sensitif | **Terpenuhi di UI** (`StepUpModal` 5 menit pada ubah sandi, 2FA, ekspor data) | Validasi `aal2` / `amr` JWT claim di RLS & API server |
