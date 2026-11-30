# Kontrak Data: Konten Edukasi & Video Edukasi (`apps/admin` → `apps/user`)

Dokumen ini menjadi kontrak integrasi antara panel admin dan aplikasi pengguna (`apps/user`). Seluruh tipe TypeScript di [`apps/admin/lib/data/education-types.ts`](../../lib/data/education-types.ts) mengikuti skema ini.

---

## 1. Skema SQL Migrasi (PostgreSQL / Supabase)

```sql
CREATE TYPE education_content_type AS ENUM (
  'Artikel', 'Panduan', 'Infografis', 'Tabel Umur Simpan', 'Video'
);

CREATE TYPE education_status AS ENUM (
  'draft', 'pending_review', 'scheduled', 'published', 'archived'
);

CREATE TABLE public.konten_edukasi (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  title text NOT NULL,
  type education_content_type NOT NULL,
  category text NOT NULL,
  tags text[] NOT NULL DEFAULT '{}',
  summary text NOT NULL DEFAULT '',
  body_html text NOT NULL DEFAULT '',
  cover_url text NOT NULL DEFAULT '',
  status education_status NOT NULL DEFAULT 'draft',
  scheduled_at_wib timestamptz,
  published_at timestamptz,
  author_id uuid REFERENCES auth.users(id),
  author_name text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.video_edukasi (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  konten_id uuid NOT NULL REFERENCES public.konten_edukasi(id) ON DELETE CASCADE,
  source_type text NOT NULL CHECK (source_type IN ('upload', 'embed')),
  storage_path text,
  external_url text,
  embed_url text,
  mime_type text,
  file_size_bytes bigint CHECK (file_size_bytes <= 52428800),
  duration_seconds integer,
  thumbnail_url text,
  vtt_subtitle_text text,
  language text NOT NULL DEFAULT 'id' CHECK (language IN ('id', 'en')),
  transcript text,
  audience text NOT NULL DEFAULT 'Umum',
  related_recipe_title text,
  related_ingredient_name text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Storage Bucket Privat/Publik
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'edukasi-video',
  'edukasi-video',
  false,
  52428800,
  ARRAY['video/mp4', 'video/webm', 'video/quicktime']
)
ON CONFLICT (id) DO NOTHING;
```

---

## 2. Kebijakan Row Level Security (RLS)

```sql
ALTER TABLE public.konten_edukasi ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.video_edukasi ENABLE ROW LEVEL SECURITY;

-- Pengguna umum hanya boleh membaca konten yang berstatus 'published'
CREATE POLICY "User baca konten terbit"
  ON public.konten_edukasi
  FOR SELECT
  USING (status = 'published');

CREATE POLICY "User baca video terbit"
  ON public.video_edukasi
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.konten_edukasi k
      WHERE k.id = video_edukasi.konten_id AND k.status = 'published'
    )
  );

-- Admin (profiles.role = 'admin') boleh CRUD penuh
CREATE POLICY "Admin kelola konten edukasi"
  ON public.konten_edukasi
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.role = 'admin'
    )
  );
```

---

## 3. Contoh Query Sisi `apps/user`

```ts
const { data, error } = await supabase
  .from("konten_edukasi")
  .select("id, slug, title, type, category, tags, summary, cover_url, published_at, video_edukasi(*)")
  .eq("status", "published")
  .order("published_at", { ascending: false });
```

Untuk video berstatus `upload` pada bucket privat, gunakan `createSignedUrl(storage_path, 3600)` agar video draf tidak dapat diakses publik.

---

## 4. Panduan Integrasi Langkah demi Langkah
1. Jalankan SQL migrasi di atas pada Supabase SQL Editor.
2. Ganti implementasi `createLocalStorageAdapter` & `mediaAdapter` di `apps/admin/lib/data/` dengan adapter Supabase tanpa mengubah tipe `EducationContractItem`.
3. Di `apps/user`, tampilkan halaman daftar edukasi & pemutar video aksesibel memakai `embed_url` (`youtube-nocookie.com`) atau signed URL bucket `edukasi-video`.
