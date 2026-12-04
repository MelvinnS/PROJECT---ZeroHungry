-- ============================================================================
-- Migrasi 006: Undangan Admin & Penguatan Proteksi Peran (Idempotent)
-- Prasyarat: supabase/schema.sql, supabase/004_fondasi_admin.sql
-- Catatan: Dibungkus transaksi (begin; ... commit;). Tanpa DROP/DELETE/TRUNCATE.
-- ============================================================================

begin;

-- 1. Kolom penanda Super Admin pada public.profiles
alter table public.profiles
  add column if not exists is_super_admin boolean not null default false;

-- 2. Perketat helper is_admin(), tambah is_super_admin() & has_other_active_super_admin()
--    Semua helper tetap SECURITY DEFINER dengan search_path = '' agar tidak memicu rekursi RLS.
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
      and p.status = 'aktif'
  );
$$;

create or replace function public.is_super_admin()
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
      and p.is_super_admin = true
      and p.status = 'aktif'
  );
$$;

create or replace function public.has_other_active_super_admin(p_exclude_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.role = 'admin'
      and p.is_super_admin = true
      and p.status = 'aktif'
      and p.id <> p_exclude_id
  );
$$;

revoke all on function public.is_admin() from public;
revoke all on function public.is_super_admin() from public;
revoke all on function public.has_other_active_super_admin(uuid) from public;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.is_super_admin() to authenticated;
grant execute on function public.has_other_active_super_admin(uuid) to authenticated;

-- 3. Perketat trigger proteksi kolom sensitif public.profiles (SECURITY INVOKER!)
--    Dengan SECURITY INVOKER, current_user adalah peran pemanggil aktual
--    ('anon', 'authenticated', atau 'postgres' saat dipanggil SQL Editor / SECURITY DEFINER).
--    Helper is_admin(), is_super_admin(), dan has_other_active_super_admin() tetap SECURITY DEFINER
--    sehingga aman dari rekursi RLS.
create or replace function public.protect_profiles_sensitive_columns()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  -- Bypass HANYA diizinkan bila dipanggil dari fungsi SECURITY DEFINER (current_user bukan anon/authenticated)
  if current_setting('app.bypass_profile_guard', true) = '1'
     and current_user not in ('anon', 'authenticated') then
    return new;
  end if;

  if current_user in ('anon', 'authenticated') then
    if not public.is_admin() then
      if tg_op = 'INSERT' then
        if new.role = 'admin'
           or new.is_super_admin = true
           or new.status is distinct from 'aktif'
           or new.verifikasi_status is distinct from 'belum' then
          raise exception 'forbidden';
        end if;
      elsif tg_op = 'UPDATE' then
        if new.role is distinct from old.role
           or new.is_super_admin is distinct from old.is_super_admin
           or new.status is distinct from old.status
           or new.verifikasi_status is distinct from old.verifikasi_status then
          raise exception 'forbidden';
        end if;
      end if;
    elsif not public.is_super_admin() then
      -- Admin biasa tidak boleh mempromosikan atau mengubah peran siapa pun
      if tg_op = 'INSERT' then
        if new.role = 'admin' or new.is_super_admin = true then
          raise exception 'forbidden';
        end if;
      elsif tg_op = 'UPDATE' then
        if new.role is distinct from old.role
           or new.is_super_admin is distinct from old.is_super_admin then
          raise exception 'forbidden';
        end if;
      end if;
    else
      -- Super Admin tidak boleh mengubah/mencabut perannya sendiri
      if tg_op = 'UPDATE' and old.id = auth.uid() then
        if new.role is distinct from old.role
           or new.is_super_admin is distinct from old.is_super_admin then
          raise exception 'cannot_revoke_own_role';
        end if;
      end if;
    end if;
  end if;

  -- Invariant global: selalu tersisa minimal 1 Super Admin aktif
  if tg_op = 'UPDATE'
     and old.role = 'admin'
     and old.is_super_admin = true
     and old.status = 'aktif'
     and (new.role is distinct from 'admin'
          or new.is_super_admin is distinct from true
          or new.status is distinct from 'aktif') then
    if not public.has_other_active_super_admin(old.id) then
      raise exception 'minimal_satu_super_admin';
    end if;
  end if;

  return new;
end;
$$;

-- 4. Tabel Undangan Admin (hanya menyimpan HASH SHA-256, role_target dibatasi 'admin')
create table if not exists public.admin_invites (
  id uuid primary key default gen_random_uuid(),
  code_hash text not null unique check (code_hash ~ '^[0-9a-f]{64}$'),
  role_target text not null default 'admin' check (role_target = 'admin'),
  dibuat_oleh uuid not null references public.profiles(id) on delete restrict,
  dibuat_pada timestamptz not null default now(),
  kedaluwarsa timestamptz not null default (now() + interval '24 hours'),
  dipakai_oleh uuid null references public.profiles(id) on delete set null,
  dipakai_pada timestamptz null,
  dicabut boolean not null default false,
  dicabut_oleh uuid null references public.profiles(id) on delete set null,
  dicabut_pada timestamptz null,
  catatan text null check (catatan is null or char_length(catatan) <= 120)
);

create index if not exists idx_admin_invites_dibuat_pada
  on public.admin_invites (dibuat_pada desc);
create index if not exists idx_admin_invites_kedaluwarsa
  on public.admin_invites (kedaluwarsa);

alter table public.admin_invites enable row level security;
revoke all on public.admin_invites from public, anon, authenticated;

-- 5. Tabel Rate Limit Percobaan Penukaran Kode (maks 5 gagal per akun atau IP per jam)
create table if not exists public.admin_invite_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid null references auth.users(id) on delete cascade,
  ip_hash text not null default 'unknown',
  berhasil boolean not null default false,
  dibuat_pada timestamptz not null default now()
);

create index if not exists idx_admin_invite_attempts_user_time
  on public.admin_invite_attempts (user_id, dibuat_pada desc);
create index if not exists idx_admin_invite_attempts_ip_time
  on public.admin_invite_attempts (ip_hash, dibuat_pada desc);

alter table public.admin_invite_attempts enable row level security;
revoke all on public.admin_invite_attempts from public, anon, authenticated;

-- 6. Fungsi SECURITY DEFINER atomik: redeem_admin_invite(kode, p_ip_hash)
--    Hanya mempromosikan akun dengan status = 'aktif' ke role = 'admin' (bukan super_admin).
create or replace function public.redeem_admin_invite(
  kode text,
  p_ip_hash text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_clean_code text;
  v_hash text;
  v_ip_hash text := coalesce(nullif(trim(p_ip_hash), ''), 'unknown');
  v_fail_user bigint := 0;
  v_fail_ip bigint := 0;
  v_profile_status text;
  v_invite public.admin_invites%rowtype;
begin
  if v_uid is null then
    return jsonb_build_object(
      'ok', false,
      'error', 'Kode tidak valid atau kedaluwarsa'
    );
  end if;

  -- Cek rate limit: maksimal 5 percobaan gagal per akun atau per IP dalam 1 jam
  select count(*)
  into v_fail_user
  from public.admin_invite_attempts a
  where a.user_id = v_uid
    and a.berhasil = false
    and a.dibuat_pada >= now() - interval '1 hour';

  if v_ip_hash <> 'unknown' then
    select count(*)
    into v_fail_ip
    from public.admin_invite_attempts a
    where a.ip_hash = v_ip_hash
      and a.berhasil = false
      and a.dibuat_pada >= now() - interval '1 hour';
  end if;

  if v_fail_user >= 5 or v_fail_ip >= 5 then
    return jsonb_build_object(
      'ok', false,
      'rate_limited', true,
      'error', 'Kode tidak valid atau kedaluwarsa'
    );
  end if;

  -- Pastikan akun pemanggil ada dan berstatus 'aktif'
  select p.status
  into v_profile_status
  from public.profiles p
  where p.id = v_uid
  for update;

  if not found or v_profile_status is distinct from 'aktif' then
    insert into public.admin_invite_attempts (user_id, ip_hash, berhasil)
    values (v_uid, v_ip_hash, false);

    return jsonb_build_object(
      'ok', false,
      'error', 'Kode tidak valid atau kedaluwarsa'
    );
  end if;

  v_clean_code := upper(regexp_replace(coalesce(kode, ''), '[^A-Za-z0-9]', '', 'g'));

  if char_length(v_clean_code) < 16 then
    insert into public.admin_invite_attempts (user_id, ip_hash, berhasil)
    values (v_uid, v_ip_hash, false);

    return jsonb_build_object(
      'ok', false,
      'error', 'Kode tidak valid atau kedaluwarsa'
    );
  end if;

  v_hash := encode(extensions.digest(convert_to(v_clean_code, 'UTF8'), 'sha256'), 'hex');

  -- Kunci baris secara atomik (anti race-condition pemakaian ganda)
  select *
  into v_invite
  from public.admin_invites
  where code_hash = v_hash
  for update;

  if not found
     or v_invite.dicabut = true
     or v_invite.dipakai_oleh is not null
     or v_invite.dipakai_pada is not null
     or v_invite.kedaluwarsa <= now()
     or v_invite.role_target <> 'admin' then
    insert into public.admin_invite_attempts (user_id, ip_hash, berhasil)
    values (v_uid, v_ip_hash, false);

    return jsonb_build_object(
      'ok', false,
      'error', 'Kode tidak valid atau kedaluwarsa'
    );
  end if;

  -- Tandai kode terpakai
  update public.admin_invites
  set dipakai_oleh = v_uid,
      dipakai_pada = now()
  where id = v_invite.id;

  -- Promosikan akun aktif pemanggil ke role 'admin' dalam transaksi yang sama
  perform set_config('app.bypass_profile_guard', '1', true);

  update public.profiles
  set role = 'admin'
  where id = v_uid
    and status = 'aktif';

  if not found then
    raise exception 'profile_not_active';
  end if;

  insert into public.admin_invite_attempts (user_id, ip_hash, berhasil)
  values (v_uid, v_ip_hash, true);

  -- Catat audit pemakaian kode ke public.admin_audit_logs
  insert into public.admin_audit_logs (actor_id, action, target_type, target_id, metadata)
  values (
    v_uid,
    'UPDATE',
    'admin_invites',
    v_invite.id::text,
    jsonb_build_object(
      'event', 'redeem_admin_invite',
      'role_target', v_invite.role_target,
      'dibuat_oleh', v_invite.dibuat_oleh,
      'dipakai_oleh', v_uid,
      'dipakai_pada', now()
    )
  );

  return jsonb_build_object(
    'ok', true,
    'role', 'admin'
  );
end;
$$;

-- 7. Fungsi SECURITY DEFINER (khusus Super Admin): create_admin_invite
--    role_target dibatasi hanya 'admin'.
create or replace function public.create_admin_invite(
  p_code_hash text,
  p_role_target text default 'admin',
  p_expires_hours integer default 24,
  p_catatan text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.admin_invites%rowtype;
  v_hours integer := coalesce(p_expires_hours, 24);
  v_clean_note text := nullif(trim(coalesce(p_catatan, '')), '');
begin
  if not public.is_super_admin() then
    raise exception 'forbidden';
  end if;

  if p_code_hash is null or p_code_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'invalid_code_hash';
  end if;

  if p_role_target is distinct from 'admin' then
    raise exception 'invalid_role_target';
  end if;

  if v_hours < 1 or v_hours > 168 then
    raise exception 'invalid_expires_hours';
  end if;

  if v_clean_note is not null and char_length(v_clean_note) > 120 then
    v_clean_note := left(v_clean_note, 120);
  end if;

  insert into public.admin_invites (
    code_hash,
    role_target,
    dibuat_oleh,
    kedaluwarsa,
    catatan
  )
  values (
    p_code_hash,
    'admin',
    v_uid,
    now() + make_interval(hours => v_hours),
    v_clean_note
  )
  returning * into v_row;

  insert into public.admin_audit_logs (actor_id, action, target_type, target_id, metadata)
  values (
    v_uid,
    'INSERT',
    'admin_invites',
    v_row.id::text,
    jsonb_build_object(
      'event', 'create_admin_invite',
      'role_target', v_row.role_target,
      'dibuat_oleh', v_uid,
      'kedaluwarsa', v_row.kedaluwarsa
    )
  );

  return jsonb_build_object(
    'id', v_row.id,
    'role_target', v_row.role_target,
    'dibuat_oleh', v_row.dibuat_oleh,
    'dibuat_pada', v_row.dibuat_pada,
    'kedaluwarsa', v_row.kedaluwarsa,
    'catatan', v_row.catatan
  );
end;
$$;

-- 8. Fungsi SECURITY DEFINER (khusus Super Admin): list_admin_invites
create or replace function public.list_admin_invites()
returns table (
  id uuid,
  role_target text,
  dibuat_oleh uuid,
  dibuat_oleh_nama text,
  dibuat_pada timestamptz,
  kedaluwarsa timestamptz,
  dipakai_oleh uuid,
  dipakai_oleh_nama text,
  dipakai_pada timestamptz,
  dicabut boolean,
  dicabut_pada timestamptz,
  catatan text,
  status text
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_super_admin() then
    raise exception 'forbidden';
  end if;

  return query
  select
    i.id,
    i.role_target,
    i.dibuat_oleh,
    coalesce(creator.nama, 'Super Admin') as dibuat_oleh_nama,
    i.dibuat_pada,
    i.kedaluwarsa,
    i.dipakai_oleh,
    user_p.nama as dipakai_oleh_nama,
    i.dipakai_pada,
    i.dicabut,
    i.dicabut_pada,
    i.catatan,
    case
      when i.dicabut = true then 'dicabut'
      when i.dipakai_oleh is not null then 'terpakai'
      when i.kedaluwarsa <= now() then 'kedaluwarsa'
      else 'aktif'
    end as status
  from public.admin_invites i
  left join public.profiles creator on creator.id = i.dibuat_oleh
  left join public.profiles user_p on user_p.id = i.dipakai_oleh
  order by i.dibuat_pada desc
  limit 200;
end;
$$;

-- 9. Fungsi SECURITY DEFINER (khusus Super Admin): revoke_admin_invite
create or replace function public.revoke_admin_invite(p_invite_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_row public.admin_invites%rowtype;
begin
  if not public.is_super_admin() then
    raise exception 'forbidden';
  end if;

  update public.admin_invites
  set dicabut = true,
      dicabut_oleh = v_uid,
      dicabut_pada = now()
  where id = p_invite_id
    and dipakai_oleh is null
    and dicabut = false
  returning * into v_row;

  if not found then
    return jsonb_build_object(
      'ok', false,
      'error', 'Undangan tidak ditemukan atau sudah tidak aktif.'
    );
  end if;

  insert into public.admin_audit_logs (actor_id, action, target_type, target_id, metadata)
  values (
    v_uid,
    'UPDATE',
    'admin_invites',
    v_row.id::text,
    jsonb_build_object(
      'event', 'revoke_admin_invite',
      'dicabut_oleh', v_uid,
      'dicabut_pada', v_row.dicabut_pada
    )
  );

  return jsonb_build_object(
    'ok', true,
    'id', v_row.id
  );
end;
$$;

revoke all on function public.redeem_admin_invite(text, text) from public, anon;
revoke all on function public.create_admin_invite(text, text, integer, text) from public, anon;
revoke all on function public.list_admin_invites() from public, anon;
revoke all on function public.revoke_admin_invite(uuid) from public, anon;

grant execute on function public.redeem_admin_invite(text, text) to authenticated;
grant execute on function public.create_admin_invite(text, text, integer, text) to authenticated;
grant execute on function public.list_admin_invites() to authenticated;
grant execute on function public.revoke_admin_invite(uuid) to authenticated;

-- 10. Bootstrap Super Admin pertama (tepat 1 akun: whyuravi.2008@gmail.com)
update public.profiles
set role = 'admin',
    is_super_admin = true
where id = (
  select id from auth.users where lower(email) = 'whyuravi.2008@gmail.com'
);

commit;
