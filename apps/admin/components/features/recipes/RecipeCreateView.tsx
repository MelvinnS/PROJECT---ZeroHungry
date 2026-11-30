"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ChevronRight,
  Leaf,
  Plus,
  Trash2,
  Upload,
  CheckCircle2,
  Save,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { FoodImage } from "@/components/ui/FoodImage";
import { INITIAL_RECIPES } from "@/lib/mock-core";
import { loadStoredRecipes, saveStoredRecipes } from "@/lib/recipes-store";
import { LABEL_ALAT, LABEL_KATEGORI_BAHAN } from "@/lib/format";
import type {
  AlatMasak,
  KategoriBahan,
  ResepBahanItem,
  ResepOlahan,
  TingkatKesulitan,
} from "@/lib/types";

const PRESET_IMAGES = [
  "/images/katalog/keripik-kulit-pisang-krispi.jpg",
  "/images/katalog/mendol-tempe-pedas-gurih.jpg",
  "/images/katalog/kerupuk-gendar-nasi.jpg",
  "/images/katalog/bolu-pisang-kukus.jpg",
  "/images/katalog/nugget-batang-bayam-tempe.jpg",
  "/images/katalog/tepung-singkong-serbaguna.jpg",
];

const ALL_TOOLS: AlatMasak[] = [
  "kompor",
  "oven",
  "air_fryer",
  "blender",
  "kukusan",
  "freezer",
  "tanpa_alat",
];

export const RecipeCreateView: React.FC = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("edit");

  const existingRecipe = editId
    ? (typeof window !== "undefined" ? loadStoredRecipes() : INITIAL_RECIPES).find(
        (r) => r.id === editId
      )
    : undefined;

  const [nama, setNama] = useState(existingRecipe?.nama ?? "");
  const [deskripsi, setDeskripsi] = useState(existingRecipe?.deskripsi ?? "");
  const [bahanUtama, setBahanUtama] = useState(existingRecipe?.bahanUtama ?? "");
  const [kategoriBahan, setKategoriBahan] = useState<KategoriBahan>(
    existingRecipe?.kategoriBahan ?? "buah"
  );
  const [asalDaerah, setAsalDaerah] = useState(existingRecipe?.asalDaerah ?? "Jawa Barat");
  const [tingkatKesulitan, setTingkatKesulitan] = useState<TingkatKesulitan>(
    existingRecipe?.tingkatKesulitan ?? "mudah"
  );
  const [durasiMenit, setDurasiMenit] = useState<number>(existingRecipe?.durasiMenit ?? 30);
  const [estimasiPorsi, setEstimasiPorsi] = useState<number>(existingRecipe?.estimasiPorsi ?? 4);
  const [estimasiBiayaRp, setEstimasiBiayaRp] = useState<number>(
    existingRecipe?.estimasiBiayaRp ?? 12500
  );
  const [potensiJualRp, setPotensiJualRp] = useState<number>(
    existingRecipe?.potensiJualRp ?? 30000
  );
  const [umurSimpanHari, setUmurSimpanHari] = useState<number>(
    existingRecipe?.umurSimpanHari ?? 7
  );
  const [gambar, setGambar] = useState<string>(existingRecipe?.gambar ?? PRESET_IMAGES[0]);
  const [alat, setAlat] = useState<AlatMasak[]>(existingRecipe?.alat ?? ["kompor"]);
  const [bahanList, setBahanList] = useState<ResepBahanItem[]>(
    existingRecipe?.bahan ?? [
      { nama: "Kulit pisang kepok bersih", takaran: "400 gram" },
      { nama: "Tepung beras", takaran: "100 gram" },
    ]
  );
  const [langkahList, setLangkahList] = useState<string[]>(
    existingRecipe?.langkah ?? [
      "Cuci bersih bahan surplus lalu tiriskan.",
      "Campurkan bumbu halus dan olah sesuai teknik pemanasan aman.",
    ]
  );
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const toggleAlat = (item: AlatMasak) => {
    setAlat((prev) =>
      prev.includes(item) ? prev.filter((t) => t !== item) : [...prev, item]
    );
  };

  const handleFilePreview = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setGambar(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const persistRecipe = (status: "published" | "draft") => {
    if (!nama.trim()) return;
    const current = loadStoredRecipes();
    const id = existingRecipe?.id ?? `RSP-${String(current.length + 1).padStart(3, "0")}`;
    const slug = nama
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    const payload: ResepOlahan = {
      id,
      slug: slug || id.toLowerCase(),
      nama: nama.trim(),
      deskripsi: deskripsi.trim() || "Kreasi olahan pangan surplus bernilai tambah.",
      bahanUtama: bahanUtama.trim() || bahanList[0]?.nama || "Bahan Surplus",
      kategoriBahan,
      asalDaerah: asalDaerah.trim() || "Nusantara",
      tingkatKesulitan,
      durasiMenit,
      estimasiPorsi,
      estimasiBiayaRp,
      potensiJualRp,
      umurSimpanHari,
      alat: alat.length > 0 ? alat : ["kompor"],
      bahan: bahanList.filter((b) => b.nama.trim()),
      langkah: langkahList.filter((l) => l.trim()),
      gambar,
      status: status === "draft" ? "menunggu_kurasi" : "published",
      pengirim: "Tim Kurasi SIRKULA",
      skorDampakKg: 0.5,
    };

    const next = existingRecipe
      ? current.map((item) => (item.id === existingRecipe.id ? payload : item))
      : [payload, ...current];

    saveStoredRecipes(next);
    setSavedNotice(
      status === "published"
        ? `Resep "${payload.nama}" berhasil disimpan ke katalog!`
        : `Draft resep "${payload.nama}" tersimpan.`
    );
    setTimeout(() => {
      router.push("/admin/recipes");
    }, 800);
  };

  return (
    <div className="space-y-6 pb-20">
      {savedNotice && (
        <div className="fixed bottom-20 lg:bottom-6 right-6 z-50 bg-[#14532D] text-white px-4 py-3 rounded-xl shadow-lg text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#A6F4BC]" />
          <span>{savedNotice}</span>
        </div>
      )}

      {/* Breadcrumb & Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2">
          <nav className="flex items-center gap-1.5 text-xs text-[#64748B] dark:text-emerald-200/70">
            <Link href="/admin/recipes" className="hover:text-[#14532D] dark:hover:text-white font-medium">
              Resep & Olahan
            </Link>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="font-semibold text-[#111827] dark:text-white">
              {existingRecipe ? "Edit Resep" : "Tambah Resep Baru"}
            </span>
          </nav>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827] dark:text-white">
            {existingRecipe ? `Edit: ${existingRecipe.nama}` : "Tambah Resep & Olahan Baru"}
          </h1>
        </div>

        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#DCFCE7] dark:bg-emerald-950/80 text-[#14532D] dark:text-emerald-300 text-xs font-bold self-start">
          <Leaf className="w-4 h-4" />
          <span>Estimasi Dampak: ~1.5 kg CO₂e / Resep</span>
        </div>
      </div>

      {/* Asymmetric Two-Column Form (Figma 379:4212) */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          persistRecipe("published");
        }}
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
      >
        {/* LEFT COLUMN (5 Cols): Media Upload + Info Pokok + Metrik */}
        <div className="lg:col-span-5 space-y-6">
          {/* Upload Foto Hidangan */}
          <Card className="p-5 space-y-4">
            <h2 className="text-sm font-bold text-[#111827] dark:text-white">
              Foto Hidangan Olahan
            </h2>
            <div className="relative h-52 w-full rounded-xl overflow-hidden border border-[#E2E8F0] dark:border-emerald-900/60 bg-slate-100 dark:bg-[#0B1911]">
              {gambar.startsWith("data:") ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={gambar} alt="Preview hidangan" className="w-full h-full object-cover" />
              ) : (
                <FoodImage src={gambar} alt="Preview hidangan" />
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-[#F0FDF4] dark:bg-emerald-950 text-[#14532D] dark:text-emerald-300 border border-[#DCFCE7] dark:border-emerald-800/50 text-xs font-semibold cursor-pointer hover:bg-[#DCFCE7]">
                <Upload className="w-3.5 h-3.5" />
                <span>Unggah Foto Lokal</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFilePreview}
                  className="hidden"
                />
              </label>
              <span className="text-[11px] text-[#64748B] dark:text-emerald-200/60">
                Atau pilih preset katalog:
              </span>
            </div>

            <div className="grid grid-cols-6 gap-2">
              {PRESET_IMAGES.map((src, i) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => setGambar(src)}
                  className={`relative h-12 rounded-lg overflow-hidden border-2 cursor-pointer ${
                    gambar === src
                      ? "border-[#14532D] dark:border-emerald-400"
                      : "border-transparent opacity-70 hover:opacity-100"
                  }`}
                >
                  <FoodImage src={src} alt={`Preset ${i + 1}`} />
                </button>
              ))}
            </div>
          </Card>

          {/* Informasi Pokok */}
          <Card className="p-5 space-y-4">
            <h2 className="text-sm font-bold text-[#111827] dark:text-white">
              Informasi Produk Olahan
            </h2>

            <div>
              <label className="block text-xs font-semibold mb-1.5">Nama Produk Olahan *</label>
              <input
                type="text"
                required
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                placeholder="Contoh: Keripik Kulit Pisang Krispi"
                className="w-full h-10 px-3.5 rounded-xl border border-[#E2E8F0] dark:border-emerald-900/60 bg-white dark:bg-[#0B1911] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">Deskripsi Singkat *</label>
              <textarea
                rows={3}
                value={deskripsi}
                onChange={(e) => setDeskripsi(e.target.value)}
                placeholder="Jelaskan keunikan olahan dan bahan sisa yang diselamatkan..."
                className="w-full p-3 rounded-xl border border-[#E2E8F0] dark:border-emerald-900/60 bg-white dark:bg-[#0B1911] text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1.5">Bahan Surplus Utama</label>
                <input
                  type="text"
                  value={bahanUtama}
                  onChange={(e) => setBahanUtama(e.target.value)}
                  placeholder="Misal: Kulit Pisang"
                  className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] dark:border-emerald-900/60 bg-white dark:bg-[#0B1911] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Kategori Bahan</label>
                <select
                  value={kategoriBahan}
                  onChange={(e) => setKategoriBahan(e.target.value as KategoriBahan)}
                  className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] dark:border-emerald-900/60 bg-white dark:bg-[#0B1911] text-sm"
                >
                  {(Object.keys(LABEL_KATEGORI_BAHAN) as KategoriBahan[]).map((k) => (
                    <option key={k} value={k}>
                      {LABEL_KATEGORI_BAHAN[k]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">Asal Tradisi / Daerah</label>
              <input
                type="text"
                value={asalDaerah}
                onChange={(e) => setAsalDaerah(e.target.value)}
                placeholder="Contoh: Jawa Barat"
                className="w-full h-10 px-3.5 rounded-xl border border-[#E2E8F0] dark:border-emerald-900/60 bg-white dark:bg-[#0B1911] text-sm"
              />
            </div>
          </Card>

          {/* Atribut Metrik Masak */}
          <Card className="p-5 space-y-4">
            <h2 className="text-sm font-bold text-[#111827] dark:text-white">
              Metrik Produksi & Rendemen
            </h2>

            <div>
              <label className="block text-xs font-semibold mb-1.5">Tingkat Kesulitan</label>
              <div className="grid grid-cols-3 gap-2">
                {(["mudah", "sedang", "sulit"] as TingkatKesulitan[]).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setTingkatKesulitan(lvl)}
                    className={`h-9 rounded-full text-xs font-semibold capitalize transition-colors cursor-pointer ${
                      tingkatKesulitan === lvl
                        ? "bg-[#14532D] text-white dark:bg-[#15803D]"
                        : "bg-[#F8FAFC] dark:bg-[#0B1911] border border-[#E2E8F0] dark:border-emerald-900/60 text-[#64748B]"
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1.5">Estimasi Waktu (menit)</label>
                <input
                  type="number"
                  min={5}
                  value={durasiMenit}
                  onChange={(e) => setDurasiMenit(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] dark:border-emerald-900/60 bg-white dark:bg-[#0B1911] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Estimasi Porsi</label>
                <input
                  type="number"
                  min={1}
                  value={estimasiPorsi}
                  onChange={(e) => setEstimasiPorsi(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] dark:border-emerald-900/60 bg-white dark:bg-[#0B1911] text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1.5">Biaya (Rp)</label>
                <input
                  type="number"
                  min={0}
                  step={500}
                  value={estimasiBiayaRp}
                  onChange={(e) => setEstimasiBiayaRp(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] dark:border-emerald-900/60 bg-white dark:bg-[#0B1911] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Potensi Jual (Rp)</label>
                <input
                  type="number"
                  min={0}
                  step={500}
                  value={potensiJualRp}
                  onChange={(e) => setPotensiJualRp(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] dark:border-emerald-900/60 bg-white dark:bg-[#0B1911] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5">Simpan (hari)</label>
                <input
                  type="number"
                  min={1}
                  value={umurSimpanHari}
                  onChange={(e) => setUmurSimpanHari(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-xl border border-[#E2E8F0] dark:border-emerald-900/60 bg-white dark:bg-[#0B1911] text-sm"
                />
              </div>
            </div>
          </Card>
        </div>

        {/* RIGHT COLUMN (7 Cols): Alat + Dynamic Bahan + Dynamic Langkah */}
        <div className="lg:col-span-7 space-y-6">
          {/* Multi-select Alat */}
          <Card className="p-5 space-y-3">
            <h2 className="text-sm font-bold text-[#111827] dark:text-white">
              Alat yang Dibutuhkan
            </h2>
            <p className="text-xs text-[#64748B] dark:text-emerald-200/70">
              Pilih satu atau lebih alat masak untuk pencocokan AI personalisasi pengguna.
            </p>
            <div className="flex flex-wrap gap-2">
              {ALL_TOOLS.map((tool) => {
                const selected = alat.includes(tool);
                return (
                  <button
                    key={tool}
                    type="button"
                    onClick={() => toggleAlat(tool)}
                    className={`px-3.5 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                      selected
                        ? "bg-[#14532D] text-white dark:bg-[#15803D]"
                        : "bg-[#F8FAFC] dark:bg-[#0B1911] border border-[#E2E8F0] dark:border-emerald-900/60 text-[#64748B] dark:text-emerald-200/75"
                    }`}
                  >
                    {LABEL_ALAT[tool]}
                  </button>
                );
              })}
            </div>
          </Card>

          {/* Dynamic List Bahan & Takaran */}
          <Card className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-[#111827] dark:text-white">
                  Daftar Bahan & Takaran
                </h2>
                <p className="text-xs text-[#64748B] dark:text-emerald-200/70">
                  Masukkan bahan utama surplus dan bahan tambahan pendukung.
                </p>
              </div>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setBahanList((prev) => [...prev, { nama: "", takaran: "" }])}
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah Baris
              </Button>
            </div>

            <div className="space-y-2.5">
              {bahanList.map((item, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2.5 items-center">
                  <input
                    type="text"
                    value={item.nama}
                    onChange={(e) =>
                      setBahanList((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, nama: e.target.value } : row))
                      )
                    }
                    placeholder="Nama bahan (misal: Tepung tapioka)"
                    className="col-span-6 h-10 px-3 rounded-xl border border-[#E2E8F0] dark:border-emerald-900/60 bg-white dark:bg-[#0B1911] text-sm"
                  />
                  <input
                    type="text"
                    value={item.takaran}
                    onChange={(e) =>
                      setBahanList((prev) =>
                        prev.map((row, i) =>
                          i === idx ? { ...row, takaran: e.target.value } : row
                        )
                      )
                    }
                    placeholder="Takaran (misal: 100 gr)"
                    className="col-span-5 h-10 px-3 rounded-xl border border-[#E2E8F0] dark:border-emerald-900/60 bg-white dark:bg-[#0B1911] text-sm"
                  />
                  <button
                    type="button"
                    disabled={bahanList.length <= 1}
                    onClick={() => setBahanList((prev) => prev.filter((_, i) => i !== idx))}
                    aria-label="Hapus baris bahan"
                    className="col-span-1 h-10 rounded-xl border border-rose-200 dark:border-rose-900/60 text-rose-500 flex items-center justify-center disabled:opacity-30 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </Card>

          {/* Dynamic List Langkah Pengolahan */}
          <Card className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-[#111827] dark:text-white">
                  Langkah Pengolahan Berurutan
                </h2>
                <p className="text-xs text-[#64748B] dark:text-emerald-200/70">
                  Sertakan instruksi kebersihan/sanitasi bahan surplus bila relevan.
                </p>
              </div>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setLangkahList((prev) => [...prev, ""])}
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah Langkah
              </Button>
            </div>

            <div className="space-y-3">
              {langkahList.map((step, idx) => (
                <div key={idx} className="flex items-start gap-2.5">
                  <span className="w-7 h-7 rounded-full bg-[#DCFCE7] dark:bg-emerald-950 text-[#14532D] dark:text-emerald-300 text-xs font-bold flex items-center justify-center shrink-0 mt-1.5">
                    {idx + 1}
                  </span>
                  <textarea
                    rows={2}
                    value={step}
                    onChange={(e) =>
                      setLangkahList((prev) =>
                        prev.map((row, i) => (i === idx ? e.target.value : row))
                      )
                    }
                    placeholder={`Tuliskan langkah ke-${idx + 1}...`}
                    className="flex-1 p-3 rounded-xl border border-[#E2E8F0] dark:border-emerald-900/60 bg-white dark:bg-[#0B1911] text-sm"
                  />
                  <button
                    type="button"
                    disabled={langkahList.length <= 1}
                    onClick={() => setLangkahList((prev) => prev.filter((_, i) => i !== idx))}
                    aria-label={`Hapus langkah ${idx + 1}`}
                    className="w-9 h-9 mt-1 rounded-xl border border-rose-200 dark:border-rose-900/60 text-rose-500 flex items-center justify-center disabled:opacity-30 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </Card>

          {/* Footer Action Bar */}
          <Card className="p-4 flex flex-col sm:flex-row items-center justify-between gap-3 sticky bottom-4 shadow-lg">
            <div className="flex items-center gap-2 text-xs text-[#64748B] dark:text-emerald-200/70">
              <Save className="w-4 h-4 text-[#15803D]" />
              <span>Perubahan siap disimpan ke Katalog SIRKULA</span>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto justify-end">
              <Button variant="outline" href="/admin/recipes">
                Batal
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => persistRecipe("draft")}
              >
                Simpan Draft
              </Button>
              <Button type="submit" variant="primary">
                <CheckCircle2 className="w-4 h-4" />
                Simpan Resep
              </Button>
            </div>
          </Card>
        </div>
      </form>
    </div>
  );
};
