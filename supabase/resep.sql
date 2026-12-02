-- Tabel resep buatan pengguna
create table if not exists public.resep_pengguna (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  slug text not null unique,
  nama text not null check (char_length(nama) between 3 and 80),
  bahan_sumber text not null check (char_length(bahan_sumber) between 2 and 80),
  kategori text not null check (kategori in ('pisang','nasi','tempe','singkong','lainnya')),
  deskripsi text not null check (char_length(deskripsi) between 10 and 300),
  durasi_menit int not null check (durasi_menit between 1 and 4320),
  kesulitan text not null check (kesulitan in ('Sangat Mudah','Mudah','Sedang')),
  porsi int not null check (porsi between 1 and 100),
  bahan jsonb not null check (jsonb_typeof(bahan) = 'array' and jsonb_array_length(bahan) between 1 and 15),
  langkah jsonb not null check (jsonb_typeof(langkah) = 'array' and jsonb_array_length(langkah) between 2 and 10),
  foto_url text check (foto_url is null or char_length(foto_url) <= 500),
  status text not null default 'menunggu' check (status in ('menunggu','disetujui','ditolak')),
  catatan_admin text,
  created_at timestamptz not null default now(),
  disetujui_at timestamptz
);
create index if not exists resep_status_waktu on public.resep_pengguna (status, created_at desc);
create index if not exists resep_user_waktu on public.resep_pengguna (user_id, created_at desc);

alter table public.resep_pengguna enable row level security;

drop policy if exists resep_baca_disetujui on public.resep_pengguna;
create policy resep_baca_disetujui on public.resep_pengguna
  for select to anon, authenticated using (status = 'disetujui');

drop policy if exists resep_baca_sendiri on public.resep_pengguna;
create policy resep_baca_sendiri on public.resep_pengguna
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists resep_tambah on public.resep_pengguna;
create policy resep_tambah on public.resep_pengguna
  for insert to authenticated with check (auth.uid() = user_id and status = 'menunggu');

drop policy if exists resep_ubah on public.resep_pengguna;
create policy resep_ubah on public.resep_pengguna
  for update to authenticated
  using (auth.uid() = user_id and status in ('menunggu','ditolak'))
  with check (auth.uid() = user_id and status = 'menunggu');

drop policy if exists resep_hapus on public.resep_pengguna;
create policy resep_hapus on public.resep_pengguna
  for delete to authenticated using (auth.uid() = user_id);

-- Hak akses (pengguna TIDAK bisa mengubah status disetujui atau catatan admin)
grant usage on schema public to anon, authenticated;
grant select on public.resep_pengguna to anon, authenticated;
grant insert (user_id, slug, nama, bahan_sumber, kategori, deskripsi, durasi_menit, kesulitan, porsi, bahan, langkah, foto_url)
  on public.resep_pengguna to authenticated;
grant update (nama, bahan_sumber, kategori, deskripsi, durasi_menit, kesulitan, porsi, bahan, langkah, foto_url, status)
  on public.resep_pengguna to authenticated;
grant delete on public.resep_pengguna to authenticated;

-- Resep publik + data pembuat (tanpa email)
create or replace function public.resep_publik(p_slug text default null, p_user uuid default null)
returns table (
  id uuid, slug text, nama text, bahan_sumber text, kategori text, deskripsi text,
  durasi_menit int, kesulitan text, porsi int, bahan jsonb, langkah jsonb, foto_url text,
  created_at timestamptz, pembuat_id uuid, pembuat_nama text, pembuat_usaha text, pembuat_tipe text
)
language sql stable security definer set search_path = public as $$
  select r.id, r.slug, r.nama, r.bahan_sumber, r.kategori, r.deskripsi, r.durasi_menit,
         r.kesulitan, r.porsi, r.bahan, r.langkah, r.foto_url, r.created_at,
         p.id, p.nama, p.nama_usaha, p.tipe_usaha
  from public.resep_pengguna r
  join public.profiles p on p.id = r.user_id
  where r.status = 'disetujui'
    and (p_slug is null or r.slug = p_slug)
    and (p_user is null or r.user_id = p_user)
  order by r.disetujui_at desc nulls last, r.created_at desc
  limit 200;
$$;

-- Profil publik (tanpa email, admin disembunyikan)
create or replace function public.profil_publik(uid uuid)
returns table (id uuid, nama text, role text, tipe_usaha text, nama_usaha text, created_at timestamptz, jumlah_resep bigint)
language sql stable security definer set search_path = public as $$
  select p.id, p.nama, p.role, p.tipe_usaha, p.nama_usaha, p.created_at,
         (select count(*) from public.resep_pengguna r where r.user_id = p.id and r.status = 'disetujui')
  from public.profiles p
  where p.id = uid and p.role <> 'admin';
$$;

-- Admin: daftar resep per status
create or replace function public.admin_resep_daftar(p_status text default 'menunggu')
returns table (
  id uuid, slug text, nama text, bahan_sumber text, kategori text, deskripsi text,
  durasi_menit int, kesulitan text, porsi int, bahan jsonb, langkah jsonb, foto_url text,
  status text, catatan_admin text, created_at timestamptz, pembuat_nama text, pembuat_usaha text
)
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.profiles a where a.id = auth.uid() and a.role = 'admin') then
    raise exception 'forbidden';
  end if;
  return query
  select r.id, r.slug, r.nama, r.bahan_sumber, r.kategori, r.deskripsi, r.durasi_menit,
         r.kesulitan, r.porsi, r.bahan, r.langkah, r.foto_url, r.status, r.catatan_admin,
         r.created_at, p.nama, p.nama_usaha
  from public.resep_pengguna r
  join public.profiles p on p.id = r.user_id
  where r.status = p_status
  order by r.created_at desc
  limit 200;
end;
$$;

-- Admin: setujui atau tolak
create or replace function public.admin_moderasi_resep(p_id uuid, p_status text, p_catatan text default null)
returns void
language plpgsql security definer set search_path = public as $$
begin
  if not exists (select 1 from public.profiles a where a.id = auth.uid() and a.role = 'admin') then
    raise exception 'forbidden';
  end if;
  if p_status not in ('disetujui','ditolak') then
    raise exception 'status_tidak_valid';
  end if;
  if p_status = 'ditolak' and char_length(coalesce(trim(p_catatan), '')) < 5 then
    raise exception 'catatan_wajib';
  end if;
  update public.resep_pengguna r
     set status = p_status,
         catatan_admin = nullif(trim(p_catatan), ''),
         disetujui_at = case when p_status = 'disetujui' then now() else null end
   where r.id = p_id;
  if not found then
    raise exception 'tidak_ditemukan';
  end if;
end;
$$;

revoke all on function public.resep_publik(text, uuid) from public;
revoke all on function public.profil_publik(uuid) from public;
revoke all on function public.admin_resep_daftar(text) from public;
revoke all on function public.admin_moderasi_resep(uuid, text, text) from public;
grant execute on function public.resep_publik(text, uuid) to anon, authenticated;
grant execute on function public.profil_publik(uuid) to anon, authenticated;
grant execute on function public.admin_resep_daftar(text) to authenticated;
grant execute on function public.admin_moderasi_resep(uuid, text, text) to authenticated;

-- Penyimpanan foto resep (maks 1 MB, hanya gambar, tiap pengguna hanya di foldernya)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('resep-foto', 'resep-foto', true, 1048576, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;

drop policy if exists resep_foto_baca on storage.objects;
create policy resep_foto_baca on storage.objects for select using (bucket_id = 'resep-foto');

drop policy if exists resep_foto_upload on storage.objects;
create policy resep_foto_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'resep-foto' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists resep_foto_hapus on storage.objects;
create policy resep_foto_hapus on storage.objects for delete to authenticated
  using (bucket_id = 'resep-foto' and (storage.foldername(name))[1] = auth.uid()::text);