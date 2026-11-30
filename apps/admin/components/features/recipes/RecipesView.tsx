"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Search,
  Clock,
  MapPin,
  Wrench,
  Eye,
  Edit3,
  Trash2,
  CheckCircle2,
  Coins,
  UtensilsCrossed,
  ShieldCheck,
  AlertTriangle,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { FoodImage } from "@/components/ui/FoodImage";
import { Modal } from "@/components/ui/Modal";
import { RecipeModerationTab } from "@/components/features/recipes/RecipeModerationTab";
import { INITIAL_RECIPES } from "@/lib/mock-core";
import { loadStoredRecipes, saveStoredRecipes } from "@/lib/recipes-store";
import {
  LABEL_ALAT,
  LABEL_KATEGORI_BAHAN,
  LABEL_KESULITAN,
  formatRupiah,
} from "@/lib/format";
import type { AlatMasak, KategoriBahan, ResepOlahan, TingkatKesulitan } from "@/lib/types";

export const RecipesView: React.FC = () => {
  const [recipes, setRecipes] = useState<ResepOlahan[]>(() =>
    typeof window !== "undefined" ? loadStoredRecipes() : INITIAL_RECIPES
  );
  const [tab, setTab] = useState<"semua" | "moderasi" | "pedoman">("semua");
  const [search, setSearch] = useState("");
  const [kategoriFilter, setKategoriFilter] = useState<"semua" | KategoriBahan>("semua");
  const [alatFilter, setAlatFilter] = useState<"semua" | AlatMasak>("semua");
  const [daerahFilter, setDaerahFilter] = useState<string>("semua");
  const [kesulitanFilter, setKesulitanFilter] = useState<"semua" | TingkatKesulitan>("semua");
  const [previewRecipe, setPreviewRecipe] = useState<ResepOlahan | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const daerahOptions = useMemo(() => {
    const set = new Set(recipes.map((r) => r.asalDaerah));
    return ["semua", ...Array.from(set)];
  }, [recipes]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return recipes.filter((r) => {
      if (kategoriFilter !== "semua" && r.kategoriBahan !== kategoriFilter) return false;
      if (alatFilter !== "semua" && !r.alat.includes(alatFilter)) return false;
      if (daerahFilter !== "semua" && r.asalDaerah !== daerahFilter) return false;
      if (kesulitanFilter !== "semua" && r.tingkatKesulitan !== kesulitanFilter) return false;
      if (!q) return true;
      return (
        r.nama.toLowerCase().includes(q) ||
        r.bahanUtama.toLowerCase().includes(q) ||
        r.asalDaerah.toLowerCase().includes(q)
      );
    });
  }, [recipes, search, kategoriFilter, alatFilter, daerahFilter, kesulitanFilter]);

  const handleDelete = (id: string, nama: string) => {
    const updated = recipes.filter((r) => r.id !== id);
    setRecipes(updated);
    saveStoredRecipes(updated);
    notify(`Resep "${nama}" dihapus dari katalog.`);
  };

  const pendingCount = recipes.filter((r) => r.status === "menunggu_kurasi").length;

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-20 lg:bottom-6 right-6 z-50 bg-[#14532D] text-white px-4 py-3 rounded-xl shadow-lg text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#A6F4BC]" />
          <span>{toast}</span>
        </div>
      )}

      {/* Header */}
      {tab === "moderasi" ? (
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="text-[#64748B] dark:text-emerald-200/70 font-medium">
                Resep &amp; Olahan &gt;{" "}
                <strong className="text-[#111827] dark:text-white">Antrean Moderasi</strong>
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#DCFCE7] dark:bg-emerald-950/80 text-[#14532D] dark:text-emerald-300 font-semibold">
                <ShieldCheck className="w-3.5 h-3.5 text-[#15803D]" />
                SDG 12.3: Validasi Food Safety &amp; Kurasi Organik
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827] dark:text-white">
              Antrean Moderasi Resep
            </h1>
            <p className="text-sm text-[#64748B] dark:text-emerald-200/75 max-w-2xl">
              Verifikasi resep pemanfaatan bahan pangan sisa kiriman komunitas relawan dan mitra
              kuliner sebelum tayang di aplikasi publik.
            </p>
          </div>

          <div className="rounded-2xl bg-white dark:bg-[#112419] border border-[#E2E8F0] dark:border-emerald-900/50 px-4 py-2.5 flex items-center gap-3 shrink-0 self-start md:self-auto shadow-2xs">
            <Clock className="w-4 h-4 text-[#15803D] dark:text-emerald-400" />
            <div className="text-xs leading-tight">
              <p className="text-[#64748B] dark:text-emerald-200/70">Rata-rata Review</p>
              <p className="font-bold text-[#15803D] dark:text-emerald-300">
                &lt; 6 Jam (SLA Hijau)
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#DCFCE7] dark:bg-emerald-950/80 text-[#14532D] dark:text-emerald-300 font-semibold">
                Katalog Kuliner Zero-Waste
              </span>
              <span className="text-[#64748B] dark:text-emerald-200/70">
                · {recipes.length} Resep Terdaftar
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827] dark:text-white">
              Manajemen Resep &amp; Olahan
            </h1>
            <p className="text-sm text-[#64748B] dark:text-emerald-200/75 max-w-2xl">
              Kelola katalog resep olahan pangan lokal, estimasi HPP UMKM, kebutuhan alat masak,
              serta kiriman komunitas.
            </p>
          </div>

          <Button variant="primary" href="/admin/recipes/create">
            <Plus className="w-4 h-4" />
            Tambah Resep Baru
          </Button>
        </div>
      )}

      {/* 3-Tab Underline Navigation (Figma 1:1) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E2E8F0] dark:border-emerald-900/50">
        <div className="flex items-center gap-6 overflow-x-auto">
          <button
            type="button"
            onClick={() => setTab("semua")}
            className={`pb-3 text-xs sm:text-sm font-semibold whitespace-nowrap border-b-2 transition-colors cursor-pointer inline-flex items-center gap-2 ${
              tab === "semua"
                ? "border-[#14532D] text-[#14532D] dark:border-emerald-400 dark:text-emerald-300"
                : "border-transparent text-[#64748B] dark:text-emerald-200/70 hover:text-[#111827]"
            }`}
          >
            <span>Semua Resep</span>
            <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-emerald-950 text-[#64748B] dark:text-emerald-200 text-[11px] font-bold">
              {recipes.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setTab("moderasi")}
            className={`pb-3 text-xs sm:text-sm font-semibold whitespace-nowrap border-b-2 transition-colors cursor-pointer inline-flex items-center gap-2 ${
              tab === "moderasi"
                ? "border-[#14532D] text-[#14532D] dark:border-emerald-400 dark:text-emerald-300"
                : "border-transparent text-[#64748B] dark:text-emerald-200/70 hover:text-[#111827]"
            }`}
          >
            <span>Moderasi Kiriman</span>
            <span className="px-2 py-0.5 rounded-full bg-[#14532D] text-white text-[11px] font-bold">
              {8 + pendingCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setTab("pedoman")}
            className={`pb-3 text-xs sm:text-sm font-semibold whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
              tab === "pedoman"
                ? "border-[#14532D] text-[#14532D] dark:border-emerald-400 dark:text-emerald-300"
                : "border-transparent text-[#64748B] dark:text-emerald-200/70 hover:text-[#111827]"
            }`}
          >
            Pedoman Kurasi &amp; Standar Sanitasi
          </button>
        </div>

        <span className="pb-2 sm:pb-3 text-xs text-[#64748B] dark:text-emerald-200/70 whitespace-nowrap">
          Prioritas Kurasi:{" "}
          <strong className="text-[#111827] dark:text-white">Surplus Cepat Busuk</strong>
        </span>
      </div>

      {tab === "moderasi" ? (
        <RecipeModerationTab onNotify={notify} />
      ) : tab === "pedoman" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <Card className="p-6 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-[#DCFCE7] dark:bg-emerald-950 text-[#14532D] dark:text-emerald-300 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h2 className="text-base font-bold text-[#111827] dark:text-white">
              1. Standar Keamanan &amp; Sanitasi Pangan
            </h2>
            <p className="text-xs text-[#64748B] dark:text-emerald-200/75 leading-relaxed">
              Setiap resep olahan bahan sisa wajib mencantumkan langkah pencucian higienis, batas
              suhu penyimpanan aman, serta pembuangan bagian yang berjamur, berlendir, atau
              mengandung senyawa toksik alami (seperti tanin pada biji nangka mentah).
            </p>
          </Card>

          <Card className="p-6 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-[#FEF6E7] dark:bg-amber-950/60 text-[#B87A00] dark:text-amber-300 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <h2 className="text-base font-bold text-[#111827] dark:text-white">
              2. Verifikasi Takaran &amp; Estimasi HPP
            </h2>
            <p className="text-xs text-[#64748B] dark:text-emerald-200/75 leading-relaxed">
              Pastikan takaran bahan pendukung ditulis dalam satuan jelas (gram, ml, sdt, sdm) dan
              biaya tambahan tetap terjangkau bagi dapur rumah tangga maupun UMKM lokal.
            </p>
          </Card>
        </div>
      ) : (
        <>

      {/* Filter Toolbar */}
      <Card className="p-4 sm:p-5 space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari judul olahan, bahan utama, atau asal daerah..."
            className="w-full h-11 pl-11 pr-4 rounded-full bg-[#F8FAFC] dark:bg-[#0B1911] border border-[#E2E8F0] dark:border-emerald-900/60 text-sm focus:outline-none focus:ring-2 focus:ring-[#15803D]/30"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-[#E2E8F0] dark:border-emerald-900/40">
          <select
            value={kategoriFilter}
            onChange={(e) => setKategoriFilter(e.target.value as "semua" | KategoriBahan)}
            aria-label="Filter kategori bahan utama"
            className="h-10 px-3.5 rounded-full bg-[#F8FAFC] dark:bg-[#0B1911] border border-[#E2E8F0] dark:border-emerald-900/60 text-xs font-semibold"
          >
            <option value="semua">Bahan Utama: Semua</option>
            {(Object.keys(LABEL_KATEGORI_BAHAN) as KategoriBahan[]).map((k) => (
              <option key={k} value={k}>
                {LABEL_KATEGORI_BAHAN[k]}
              </option>
            ))}
          </select>

          <select
            value={alatFilter}
            onChange={(e) => setAlatFilter(e.target.value as "semua" | AlatMasak)}
            aria-label="Filter alat produksi"
            className="h-10 px-3.5 rounded-full bg-[#F8FAFC] dark:bg-[#0B1911] border border-[#E2E8F0] dark:border-emerald-900/60 text-xs font-semibold"
          >
            <option value="semua">Alat Produksi: Semua</option>
            {(Object.keys(LABEL_ALAT) as AlatMasak[]).map((a) => (
              <option key={a} value={a}>
                {LABEL_ALAT[a]}
              </option>
            ))}
          </select>

          <select
            value={daerahFilter}
            onChange={(e) => setDaerahFilter(e.target.value)}
            aria-label="Filter asal daerah"
            className="h-10 px-3.5 rounded-full bg-[#F8FAFC] dark:bg-[#0B1911] border border-[#E2E8F0] dark:border-emerald-900/60 text-xs font-semibold"
          >
            {daerahOptions.map((d) => (
              <option key={d} value={d}>
                {d === "semua" ? "Daerah: Semua Provinsi" : d}
              </option>
            ))}
          </select>

          <select
            value={kesulitanFilter}
            onChange={(e) => setKesulitanFilter(e.target.value as "semua" | TingkatKesulitan)}
            aria-label="Filter tingkat kesulitan"
            className="h-10 px-3.5 rounded-full bg-[#F8FAFC] dark:bg-[#0B1911] border border-[#E2E8F0] dark:border-emerald-900/60 text-xs font-semibold"
          >
            <option value="semua">Kesulitan: Semua</option>
            <option value="mudah">Mudah</option>
            <option value="sedang">Sedang</option>
            <option value="sulit">Sulit</option>
          </select>
        </div>
      </Card>

      {/* 3-Column Recipe Card Grid */}
      {filtered.length === 0 ? (
        <Card className="p-12 text-center space-y-3">
          <UtensilsCrossed className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-sm font-semibold text-[#111827] dark:text-white">
            Tidak ada resep yang sesuai filter saat ini.
          </p>
          <Button variant="secondary" href="/admin/recipes/create">
            <Plus className="w-4 h-4" />
            Buat Resep Baru
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((r) => (
            <Card key={r.id} className="overflow-hidden flex flex-col justify-between group">
              <div>
                {/* Photo Header */}
                <div className="relative h-48 w-full overflow-hidden bg-slate-100 dark:bg-emerald-950">
                  <FoodImage
                    src={r.gambar}
                    alt={r.nama}
                    className="group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                    <span className="px-2.5 py-1 rounded-full bg-white/95 dark:bg-[#0B1911]/90 text-[#14532D] dark:text-emerald-300 text-[11px] font-bold shadow-xs inline-flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      {r.asalDaerah}
                    </span>
                  </div>
                  <div className="absolute top-3 right-3">
                    <Badge
                      variant={
                        r.tingkatKesulitan === "mudah"
                          ? "success"
                          : r.tingkatKesulitan === "sedang"
                          ? "warning"
                          : "danger"
                      }
                    >
                      {LABEL_KESULITAN[r.tingkatKesulitan]}
                    </Badge>
                  </div>
                </div>

                {/* Body */}
                <div className="p-5 space-y-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#15803D] dark:text-emerald-400">
                      Bahan: {r.bahanUtama}
                    </p>
                    <h2 className="text-base font-bold text-[#111827] dark:text-white mt-0.5 line-clamp-1">
                      {r.nama}
                    </h2>
                    <p className="text-xs text-[#64748B] dark:text-emerald-200/70 mt-1 line-clamp-2 leading-relaxed">
                      {r.deskripsi}
                    </p>
                  </div>

                  {/* Specs Row */}
                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#E2E8F0] dark:border-emerald-900/40 text-xs">
                    <div>
                      <span className="text-[11px] text-[#64748B] dark:text-emerald-200/60 flex items-center gap-1">
                        <Clock className="w-3 h-3" /> Durasi
                      </span>
                      <p className="font-bold text-[#111827] dark:text-white mt-0.5">
                        {r.durasiMenit} mnt
                      </p>
                    </div>
                    <div>
                      <span className="text-[11px] text-[#64748B] dark:text-emerald-200/60 flex items-center gap-1">
                        <Coins className="w-3 h-3" /> Biaya
                      </span>
                      <p className="font-bold text-[#111827] dark:text-white mt-0.5">
                        {formatRupiah(r.estimasiBiayaRp)}
                      </p>
                    </div>
                    <div>
                      <span className="text-[11px] text-[#64748B] dark:text-emerald-200/60">
                        Potensi Jual
                      </span>
                      <p className="font-bold text-[#15803D] dark:text-emerald-300 mt-0.5">
                        {formatRupiah(r.potensiJualRp)}
                      </p>
                    </div>
                  </div>

                  {/* Alat Chips */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Wrench className="w-3.5 h-3.5 text-slate-400 mr-0.5" />
                    {r.alat.map((a) => (
                      <span
                        key={a}
                        className="px-2 py-0.5 rounded-full bg-[#F8FAFC] dark:bg-[#0B1911] border border-[#E2E8F0] dark:border-emerald-900/50 text-[11px] font-medium text-[#64748B] dark:text-emerald-200/80"
                      >
                        {LABEL_ALAT[a]}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Card Footer Actions */}
              <div className="px-5 py-3.5 border-t border-[#E2E8F0] dark:border-emerald-900/40 bg-[#F8FAFC]/70 dark:bg-[#0E1F15] flex items-center justify-between gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setPreviewRecipe(r)}
                >
                  <Eye className="w-3.5 h-3.5" />
                  Preview
                </Button>

                <div className="flex items-center gap-1.5">
                  <Link
                    href={`/admin/recipes/create?edit=${r.id}`}
                    className="h-8 px-3 rounded-full border border-[#E2E8F0] dark:border-emerald-900/60 bg-white dark:bg-[#112419] text-xs font-semibold text-[#111827] dark:text-emerald-100 hover:bg-slate-50 inline-flex items-center gap-1"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    Edit
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleDelete(r.id, r.nama)}
                    aria-label={`Hapus ${r.nama}`}
                    className="w-8 h-8 rounded-full border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
        </>
      )}

      {/* Modal Preview Detail Resep */}
      <Modal
        open={Boolean(previewRecipe)}
        onClose={() => setPreviewRecipe(null)}
        title={previewRecipe?.nama ?? "Detail Resep"}
        subtitle={
          previewRecipe
            ? `${previewRecipe.asalDaerah} · ${previewRecipe.estimasiPorsi} Porsi · ${previewRecipe.durasiMenit} Menit`
            : undefined
        }
        footer={
          previewRecipe && (
            <>
              <Button variant="outline" onClick={() => setPreviewRecipe(null)}>
                Tutup
              </Button>
              <Button variant="primary" href={`/admin/recipes/create?edit=${previewRecipe.id}`}>
                <Edit3 className="w-4 h-4" />
                Edit Resep
              </Button>
            </>
          )
        }
      >
        {previewRecipe && (
          <div className="space-y-5">
            <div className="relative h-52 w-full rounded-xl overflow-hidden">
              <FoodImage src={previewRecipe.gambar} alt={previewRecipe.nama} />
            </div>
            <p className="text-sm text-[#64748B] dark:text-emerald-200/80 leading-relaxed">
              {previewRecipe.deskripsi}
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1911] border border-[#E2E8F0] dark:border-emerald-900/50">
                <p className="text-[#64748B]">Biaya Produksi</p>
                <p className="font-bold text-sm mt-0.5">
                  {formatRupiah(previewRecipe.estimasiBiayaRp)}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1911] border border-[#E2E8F0] dark:border-emerald-900/50">
                <p className="text-[#64748B]">Potensi Jual</p>
                <p className="font-bold text-sm text-[#15803D] dark:text-emerald-300 mt-0.5">
                  {formatRupiah(previewRecipe.potensiJualRp)}
                </p>
              </div>
              <div className="p-3 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1911] border border-[#E2E8F0] dark:border-emerald-900/50">
                <p className="text-[#64748B]">Umur Simpan Jadi</p>
                <p className="font-bold text-sm mt-0.5">{previewRecipe.umurSimpanHari} Hari</p>
              </div>
              <div className="p-3 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1911] border border-[#E2E8F0] dark:border-emerald-900/50">
                <p className="text-[#64748B]">Pangan Diselamatkan</p>
                <p className="font-bold text-sm mt-0.5">{previewRecipe.skorDampakKg} kg</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#64748B] mb-2">
                  Bahan & Takaran
                </h3>
                <ul className="space-y-1.5 text-xs">
                  {previewRecipe.bahan.map((b, idx) => (
                    <li
                      key={idx}
                      className="flex items-center justify-between p-2 rounded-lg bg-[#F8FAFC] dark:bg-[#0B1911]"
                    >
                      <span className="font-medium">{b.nama}</span>
                      <span className="font-bold text-[#14532D] dark:text-emerald-300">
                        {b.takaran}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#64748B] mb-2">
                  Langkah Pengolahan
                </h3>
                <ol className="space-y-2 text-xs list-decimal list-inside">
                  {previewRecipe.langkah.map((step, idx) => (
                    <li key={idx} className="leading-relaxed text-[#111827] dark:text-emerald-100">
                      {step}
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
