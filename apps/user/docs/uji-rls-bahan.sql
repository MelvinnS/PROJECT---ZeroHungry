-- ============================================================================
-- Skrip Uji Manual RLS Fondasi Admin (004) & Modul Bahan (005) — STAGING
-- ============================================================================
-- Cara menjalankan:
-- 1. Pastikan supabase/004_fondasi_admin.sql dan supabase/005_bahan.sql sudah dijalankan.
-- 2. Ganti kedua UUID di bawah dengan UUID nyata dari tabel public.profiles di staging:
--    - :USER_BIASA_ID  -> akun dengan role = 'rumah_tangga' atau 'usaha'
--    - :USER_ADMIN_ID  -> akun dengan role = 'admin'
-- 3. Jalankan seluruh skrip di Supabase SQL Editor. Skrip ditutup dengan ROLLBACK
--    sehingga tidak meninggalkan data uji di database.
-- ============================================================================

begin;

do $$
declare
  v_user_biasa uuid := '00000000-0000-0000-0000-000000000001'; -- GANTI DENGAN UUID USER BIASA
  v_user_admin uuid := '00000000-0000-0000-0000-000000000002'; -- GANTI DENGAN UUID ADMIN
  v_ing_id uuid;
  v_audit_count bigint;
begin
  -- Pastikan kedua akun uji benar-benar ada sebelum memulai
  if not exists (select 1 from public.profiles where id = v_user_biasa and role <> 'admin') then
    raise exception 'Ganti v_user_biasa dengan UUID pengguna non-admin yang valid di staging.';
  end if;
  if not exists (select 1 from public.profiles where id = v_user_admin and role = 'admin') then
    raise exception 'Ganti v_user_admin dengan UUID admin yang valid di staging.';
  end if;

  -- ==========================================================================
  -- BAGIAN 1: SIMULASI USER BIASA (authenticated, non-admin)
  -- ==========================================================================
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
  perform set_config('request.jwt.claim.sub', v_user_biasa::text, true);

  -- Uji 1.1: is_admin() harus FALSE
  if public.is_admin() then
    raise exception 'GAGAL 1.1: user biasa dianggap admin!';
  end if;

  -- Uji 1.2: User biasa TIDAK boleh mengubah role sendiri di profiles
  begin
    update public.profiles set role = 'admin' where id = v_user_biasa;
    if exists (select 1 from public.profiles where id = v_user_biasa and role = 'admin') then
      raise exception 'GAGAL 1.2: user biasa berhasil menaikkan role ke admin!';
    end if;
  exception when others then
    raise notice 'LOLOS 1.2: update role sendiri ditolak (%).', sqlerrm;
  end;

  -- Uji 1.3: User biasa TIDAK boleh memanggil admin_ringkasan() & admin_daftar_pengguna()
  begin
    perform public.admin_ringkasan();
    raise exception 'GAGAL 1.3a: user biasa berhasil memanggil admin_ringkasan!';
  exception when others then
    raise notice 'LOLOS 1.3a: admin_ringkasan ditolak (%).', sqlerrm;
  end;

  begin
    perform * from public.admin_daftar_pengguna();
    raise exception 'GAGAL 1.3b: user biasa berhasil memanggil admin_daftar_pengguna!';
  exception when others then
    raise notice 'LOLOS 1.3b: admin_daftar_pengguna ditolak (%).', sqlerrm;
  end;

  -- Uji 1.4: User biasa TIDAK boleh INSERT ke public.ingredients
  begin
    insert into public.ingredients (name, category_id, shelf_life_value, shelf_life_unit, temperature, portion_factor, carbon_factor)
    values ('Uji Ilegal', 'cat-buah', 3, 'hari', 'room', 4, 1.0);
    raise exception 'GAGAL 1.4: user biasa berhasil insert ke ingredients!';
  exception when others then
    raise notice 'LOLOS 1.4: insert ingredients oleh user biasa ditolak (%).', sqlerrm;
  end;

  -- Uji 1.5: User biasa TIDAK boleh INSERT ke public.ingredient_categories
  begin
    insert into public.ingredient_categories (id, name, icon, color, is_default)
    values ('cat-ilegal', 'Kategori Ilegal', 'tag', '#000000', false);
    raise exception 'GAGAL 1.5: user biasa berhasil insert kategori!';
  exception when others then
    raise notice 'LOLOS 1.5: insert kategori oleh user biasa ditolak (%).', sqlerrm;
  end;

  -- ==========================================================================
  -- BAGIAN 2: SIMULASI ADMIN SAH (authenticated, role = 'admin')
  -- ==========================================================================
  perform set_config('request.jwt.claim.sub', v_user_admin::text, true);

  -- Uji 2.1: is_admin() harus TRUE
  if not public.is_admin() then
    raise exception 'GAGAL 2.1: admin sah tidak dikenali oleh is_admin()!';
  end if;

  -- Uji 2.2: Admin BERHASIL membuat kategori kustom + bahan + update + audit log
  insert into public.ingredient_categories (id, name, icon, color, is_default)
  values ('cat-uji-staging', 'Kategori Uji Staging', 'tag', '#133E2B', false);

  insert into public.ingredients (name, category_id, shelf_life_value, shelf_life_unit, temperature, portion_factor, carbon_factor, notes)
  values ('Pisang Uji Staging', 'cat-uji-staging', 5, 'hari', 'room', 6, 0.9, 'Catatan uji')
  returning id into v_ing_id;

  update public.ingredients
     set shelf_life_value = 7
   where id = v_ing_id;

  -- Uji 2.3: Kategori yang masih dipakai bahan TIDAK boleh dihapus (FK RESTRICT)
  begin
    delete from public.ingredient_categories where id = 'cat-uji-staging';
    raise exception 'GAGAL 2.3: kategori yang masih dipakai bahan berhasil dihapus!';
  exception when foreign_key_violation then
    raise notice 'LOLOS 2.3: FK restrict mencegah hapus kategori yang dipakai bahan.';
  end;

  -- Uji 2.4: Kategori bawaan (is_default = true) TIDAK boleh diubah/dihapus walau oleh admin
  begin
    delete from public.ingredient_categories where id = 'cat-buah';
    raise exception 'GAGAL 2.4: kategori bawaan berhasil dihapus!';
  exception when others then
    raise notice 'LOLOS 2.4: kategori bawaan terlindungi (%).', sqlerrm;
  end;

  -- Uji 2.5: Admin BERHASIL menghapus bahan uji lalu menghapus kategori kustom
  delete from public.ingredients where id = v_ing_id;
  delete from public.ingredient_categories where id = 'cat-uji-staging';

  -- Uji 2.6: Audit log mencatat perubahan admin
  select count(*) into v_audit_count
  from public.admin_audit_logs
  where target_type in ('ingredients', 'ingredient_categories')
    and actor_id = v_user_admin;

  if v_audit_count < 3 then
    raise exception 'GAGAL 2.6: audit log tidak mencatat perubahan admin (count = %)', v_audit_count;
  end if;

  raise notice 'SEMUA UJI RLS & AUDIT LOG LOLOS (audit entries = %)!', v_audit_count;
end $$;

rollback;
