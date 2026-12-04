-- ============================================================================
-- Migrasi 007: Rate Limit Login Persisten Berbasis Database (Idempotent)
-- Prasyarat: supabase/schema.sql, supabase/004_fondasi_admin.sql
-- Catatan: Dibungkus transaksi (begin; ... commit;). Tanpa DROP/DELETE/TRUNCATE.
--          Tidak menyimpan email atau IP mentah (hanya hash SHA-256).
-- ============================================================================

begin;

-- 1. Tabel pencatatan percobaan login (admin & user)
create table if not exists public.auth_login_attempts (
  id uuid primary key default gen_random_uuid(),
  scope text not null check (scope in ('admin', 'user')),
  email_hash text not null check (email_hash ~ '^[0-9a-f]{64}$'),
  ip_hash text not null default 'unknown',
  berhasil boolean not null default false,
  dibuat_pada timestamptz not null default now()
);

create index if not exists idx_auth_login_attempts_scope_email_time
  on public.auth_login_attempts (scope, email_hash, dibuat_pada desc);
create index if not exists idx_auth_login_attempts_scope_ip_time
  on public.auth_login_attempts (scope, ip_hash, dibuat_pada desc);

alter table public.auth_login_attempts enable row level security;
revoke all on public.auth_login_attempts from public, anon, authenticated;

-- 2. Fungsi SECURITY DEFINER: periksa apakah kombinasi email_hash atau ip_hash dibatasi
--    Admin: maksimal 5 percobaan gagal per email_hash atau ip_hash dalam 15 menit terakhir
--    (dihitung setelah login berhasil terakhir bila ada).
--    User: maksimal 8 percobaan gagal per email_hash atau ip_hash dalam 15 menit terakhir.
create or replace function public.check_login_rate_limit(
  p_scope text,
  p_email_hash text,
  p_ip_hash text default 'unknown'
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_scope text := case when p_scope = 'user' then 'user' else 'admin' end;
  v_limit integer := case when p_scope = 'user' then 8 else 5 end;
  v_ip_hash text := coalesce(nullif(trim(p_ip_hash), ''), 'unknown');
  v_window_start timestamptz := now() - interval '15 minutes';
  v_last_success_email timestamptz;
  v_last_success_ip timestamptz;
  v_fail_email bigint := 0;
  v_fail_ip bigint := 0;
begin
  if p_email_hash is null or p_email_hash !~ '^[0-9a-f]{64}$' then
    return jsonb_build_object('blocked', false);
  end if;

  select max(a.dibuat_pada)
  into v_last_success_email
  from public.auth_login_attempts a
  where a.scope = v_scope
    and a.email_hash = p_email_hash
    and a.berhasil = true
    and a.dibuat_pada >= v_window_start;

  select count(*)
  into v_fail_email
  from public.auth_login_attempts a
  where a.scope = v_scope
    and a.email_hash = p_email_hash
    and a.berhasil = false
    and a.dibuat_pada >= greatest(v_window_start, coalesce(v_last_success_email, v_window_start));

  if v_ip_hash <> 'unknown' then
    select max(a.dibuat_pada)
    into v_last_success_ip
    from public.auth_login_attempts a
    where a.scope = v_scope
      and a.ip_hash = v_ip_hash
      and a.berhasil = true
      and a.dibuat_pada >= v_window_start;

    select count(*)
    into v_fail_ip
    from public.auth_login_attempts a
    where a.scope = v_scope
      and a.ip_hash = v_ip_hash
      and a.berhasil = false
      and a.dibuat_pada >= greatest(v_window_start, coalesce(v_last_success_ip, v_window_start));
  end if;

  return jsonb_build_object(
    'blocked', (v_fail_email >= v_limit or v_fail_ip >= v_limit)
  );
end;
$$;

-- 3. Fungsi SECURITY DEFINER: catat hasil percobaan login (berhasil/gagal)
create or replace function public.record_login_attempt(
  p_scope text,
  p_email_hash text,
  p_ip_hash text default 'unknown',
  p_berhasil boolean default false
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_scope text := case when p_scope = 'user' then 'user' else 'admin' end;
  v_ip_hash text := coalesce(nullif(trim(p_ip_hash), ''), 'unknown');
begin
  if p_email_hash is null or p_email_hash !~ '^[0-9a-f]{64}$' then
    return;
  end if;

  insert into public.auth_login_attempts (scope, email_hash, ip_hash, berhasil)
  values (v_scope, p_email_hash, v_ip_hash, coalesce(p_berhasil, false));
end;
$$;

revoke all on function public.check_login_rate_limit(text, text, text) from public;
revoke all on function public.record_login_attempt(text, text, text, boolean) from public;

grant execute on function public.check_login_rate_limit(text, text, text) to anon, authenticated;
grant execute on function public.record_login_attempt(text, text, text, boolean) to anon, authenticated;

commit;
