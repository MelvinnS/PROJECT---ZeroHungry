-- ============================================================================
-- Migrasi 004: Fondasi Admin Sirkula (Idempotent)
-- Prasyarat: supabase/schema.sql, supabase/riwayat.sql, supabase/resep.sql
-- ============================================================================

-- 1a. Fungsi helper otorisasi admin (membaca public.profiles di server)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- 1b. Kolom status akun & verifikasi mitra pada public.profiles
alter table public.profiles
  add column if not exists status text not null default 'aktif';

alter table public.profiles
  drop constraint if exists profiles_status_check;
alter table public.profiles
  add constraint profiles_status_check
  check (status in ('aktif', 'ditangguhkan', 'nonaktif'));

alter table public.profiles
  add column if not exists verifikasi_status text not null default 'belum';

alter table public.profiles
  drop constraint if exists profiles_verifikasi_status_check;
alter table public.profiles
  add constraint profiles_verifikasi_status_check
  check (verifikasi_status in ('belum', 'menunggu', 'terverifikasi', 'ditolak'));

-- 1c. Proteksi kolom sensitif pada public.profiles (role, status, verifikasi_status)
-- Logika pengujian:
-- - Jika pemanggil adalah klien API (current_user in ('anon', 'authenticated')) dan bukan public.is_admin():
--   * INSERT: menolak jika mencoba mengisi role = 'admin', status <> 'aktif', atau verifikasi_status <> 'belum'.
--   * UPDATE: menolak jika mencoba mengubah nilai role, status, atau verifikasi_status.
-- - Jika dijalankan oleh peran SQL Editor / superuser (misal postgres) untuk promosi admin manual, tetap diizinkan.
-- - Jika pemanggil adalah public.is_admin() yang sah, perubahan diizinkan.
create or replace function public.protect_profiles_sensitive_columns()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if current_user in ('anon', 'authenticated') and not public.is_admin() then
    if tg_op = 'INSERT' then
      if new.role = 'admin'
         or new.status is distinct from 'aktif'
         or new.verifikasi_status is distinct from 'belum' then
        raise exception 'forbidden';
      end if;
    elsif tg_op = 'UPDATE' then
      if new.role is distinct from old.role
         or new.status is distinct from old.status
         or new.verifikasi_status is distinct from old.verifikasi_status then
        raise exception 'forbidden';
      end if;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_profiles_protect_sensitive on public.profiles;
create trigger trg_profiles_protect_sensitive
  before insert or update on public.profiles
  for each row execute function public.protect_profiles_sensitive_columns();

-- 1d. Tabel Audit Log Admin + trigger generik log_admin_change()
create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null check (action in ('INSERT', 'UPDATE', 'DELETE')),
  target_type text not null,
  target_id text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_admin_audit_logs_created_at
  on public.admin_audit_logs (created_at desc);
create index if not exists idx_admin_audit_logs_actor_id
  on public.admin_audit_logs (actor_id);

alter table public.admin_audit_logs enable row level security;

drop policy if exists "admin_audit_logs_select_admin" on public.admin_audit_logs;
create policy "admin_audit_logs_select_admin"
  on public.admin_audit_logs
  for select
  to authenticated
  using (public.is_admin());

-- Sengaja TANPA policy INSERT/UPDATE/DELETE untuk klien agar log tidak bisa dipalsukan
revoke insert, update, delete on public.admin_audit_logs from anon, authenticated;

create or replace function public.log_admin_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_target_id text;
  v_meta jsonb;
begin
  if tg_op = 'INSERT' then
    v_target_id := coalesce(to_jsonb(new)->>'id', '-');
    v_meta := jsonb_build_object(
      'op', 'INSERT',
      'new', to_jsonb(new)
    );
  elsif tg_op = 'UPDATE' then
    v_target_id := coalesce(to_jsonb(new)->>'id', to_jsonb(old)->>'id', '-');
    v_meta := jsonb_build_object(
      'op', 'UPDATE',
      'changed_keys', (
        select coalesce(jsonb_agg(n.key), '[]'::jsonb)
        from jsonb_each(to_jsonb(new)) as n(key, val)
        where to_jsonb(old)->n.key is distinct from n.val
      )
    );
  else
    v_target_id := coalesce(to_jsonb(old)->>'id', '-');
    v_meta := jsonb_build_object(
      'op', 'DELETE',
      'old', to_jsonb(old)
    );
  end if;

  insert into public.admin_audit_logs (actor_id, action, target_type, target_id, metadata)
  values (auth.uid(), tg_op, tg_table_name, v_target_id, coalesce(v_meta, '{}'::jsonb));

  return coalesce(new, old);
end;
$$;

-- 1e. Fungsi generik set_updated_at()
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- 1f. Perketat RPC admin_ringkasan & admin_daftar_pengguna dengan public.is_admin()
create or replace function public.admin_ringkasan()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_total_pengguna bigint;
  v_rumah_tangga bigint;
  v_usaha bigint;
  v_admin bigint;
  v_total_analisis bigint;
  v_total_kg numeric;
  v_total_rupiah numeric;
  v_mingguan jsonb;
begin
  if not public.is_admin() then
    raise exception 'forbidden';
  end if;

  select
    count(*),
    count(*) filter (where role = 'rumah_tangga'),
    count(*) filter (where role = 'usaha'),
    count(*) filter (where role = 'admin')
  into v_total_pengguna, v_rumah_tangga, v_usaha, v_admin
  from public.profiles;

  select
    count(*),
    coalesce(sum(kg_diselamatkan), 0),
    coalesce(sum(rupiah_dihemat), 0)
  into v_total_analisis, v_total_kg, v_total_rupiah
  from public.riwayat_analisis;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'label', to_char(w.minggu, 'DD Mon'),
        'jumlah', w.jumlah
      )
      order by w.minggu asc
    ),
    '[]'::jsonb
  )
  into v_mingguan
  from (
    select
      date_trunc('week', r.created_at) as minggu,
      count(*)::int as jumlah
    from public.riwayat_analisis r
    where r.created_at >= now() - interval '8 weeks'
    group by 1
  ) w;

  return jsonb_build_object(
    'total_pengguna', coalesce(v_total_pengguna, 0),
    'rumah_tangga', coalesce(v_rumah_tangga, 0),
    'usaha', coalesce(v_usaha, 0),
    'admin', coalesce(v_admin, 0),
    'total_analisis', coalesce(v_total_analisis, 0),
    'total_kg', coalesce(v_total_kg, 0),
    'total_rupiah', coalesce(v_total_rupiah, 0),
    'mingguan', v_mingguan
  );
end;
$$;

create or replace function public.admin_daftar_pengguna()
returns table (
  id uuid,
  nama text,
  role text,
  tipe_usaha text,
  nama_usaha text,
  created_at timestamptz,
  jumlah_analisis bigint
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'forbidden';
  end if;

  return query
  select
    p.id,
    p.nama,
    p.role,
    p.tipe_usaha,
    p.nama_usaha,
    p.created_at,
    (
      select count(*)
      from public.riwayat_analisis r
      where r.user_id = p.id
    ) as jumlah_analisis
  from public.profiles p
  order by p.created_at desc
  limit 500;
end;
$$;

revoke all on function public.admin_ringkasan() from public;
revoke all on function public.admin_daftar_pengguna() from public;
grant execute on function public.admin_ringkasan() to authenticated;
grant execute on function public.admin_daftar_pengguna() to authenticated;
