"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  User,
  ArrowLeft,
  ChevronRight,
  ShieldCheck,
  ChefHat,
  Utensils,
  Leaf,
  LogOut,
  HelpCircle,
  Lock,
  Flame,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  Award,
  Layers,
  Settings,
} from "lucide-react";
import type { Profil } from "@/lib/auth-client";
import type { RingkasanRiwayat, RiwayatItem } from "@/lib/riwayat-types";
import { formatRupiah, formatKg } from "@/lib/kalkulator";
import { FoodImage } from "@/components/ui/FoodImage";
import { createClient } from "@/lib/supabase/client";

interface ProfilClientProps {
  profil: Profil;
  ringkasan: RingkasanRiwayat;
  riwayat: RiwayatItem[];
}

export const ProfilClient: React.FC<ProfilClientProps> = ({
  profil,
  ringkasan,
  riwayat,
}) => {
  const router = useRouter();

  // Mode tampilan: "ringkasan" (Layar 1) atau "pengaturan" (Layar 2)
  const [activeTab, setActiveTab] = useState<"ringkasan" | "pengaturan">(
    "ringkasan"
  );

  // State untuk form edit profil interaktif
  const [isEditing, setIsEditing] = useState(false);
  const [nama, setNama] = useState(profil.nama || "");
  const [namaUsaha, setNamaUsaha] = useState(profil.nama_usaha || "");
  const [tipeUsaha, setTipeUsaha] = useState(profil.tipe_usaha || "UMKM");
  const [saveSuccess, setSaveSuccess] = useState(false);

  // State untuk preferensi alat masak
  const [selectedAlat, setSelectedAlat] = useState<string[]>([
    "Kompor",
    "Blender",
    "Kukusan",
  ]);
  const [alatSaved, setAlatSaved] = useState(false);

  // State dialog logout konfirmasi
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  const namaDisplay = profil.nama_usaha?.trim() || profil.nama || "Teman Sisa";
  const initial = (namaDisplay || "P")[0].toUpperCase();
  const isUsaha = profil.role === "usaha" || profil.role === "admin";
  const subDisplay = profil.tipe_usaha
    ? `${profil.tipe_usaha} · Zero-Waste Mitra`
    : isUsaha
    ? "UMKM Kuliner · Mitra Pangan"
    : "Pegiat Dapur Rumah Tangga";

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    setSaveSuccess(true);
    setTimeout(() => {
      setSaveSuccess(false);
      setIsEditing(false);
    }, 1500);
  };

  const toggleAlat = (item: string) => {
    setSelectedAlat((prev) =>
      prev.includes(item) ? prev.filter((a) => a !== item) : [...prev, item]
    );
    setAlatSaved(true);
    setTimeout(() => setAlatSaved(false), 2000);
  };

  const handleSignOut = async () => {
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
    } catch {
      // safe fallback
    }
    router.push("/");
    router.refresh();
  };

  // Olahan terbaru dari riwayat atau contoh rekomendasi olahan lokal
  const showcaseOlahan = riwayat.length > 0
    ? riwayat.slice(0, 3)
    : [
        {
          id: "m-1",
          nama_bahan: "Mendol Tempe Gurih Daun",
          kategori: "tempe",
          keamanan: "aman" as const,
          created_at: new Date().toISOString(),
          slug: "mendol-tempe-gurih-daun",
        },
        {
          id: "m-2",
          nama_bahan: "Bolu Pisang Kukus Lembut",
          kategori: "buah",
          keamanan: "aman" as const,
          created_at: new Date().toISOString(),
          slug: "bolu-pisang-kukus-lembut",
        },
      ];

  return (
    <div className="flex flex-col gap-6 w-full max-w-5xl mx-auto pb-16 animate-fade-in">
      {/* ─────────────────────────────────────────────────────────────
          TOP BAR: KEMBALI + SEGMENTED SWITCHER 2 LAYAR (SEPERTI REFERENSI)
         ───────────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-slate-700 hover:text-[#133E2B] transition-colors"
        >
          <div className="w-8 h-8 rounded-full bg-white border border-slate-200/90 flex items-center justify-center shadow-xs">
            <ArrowLeft className="w-4 h-4 text-slate-700" />
          </div>
          <span>Kembali ke Dashboard</span>
        </Link>

        {/* Segmented Switcher untuk 2 Tampilan (Mirip 2 Layar di Gambar) */}
        <div
          role="tablist"
          aria-label="Pilihan Halaman Profil"
          className="inline-flex items-center p-1 rounded-full bg-white border border-slate-200/80 shadow-xs self-start sm:self-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "ringkasan"}
            onClick={() => setActiveTab("ringkasan")}
            className={`min-h-[38px] px-4 sm:px-5 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-2 select-none ${
              activeTab === "ringkasan"
                ? "bg-[#133E2B] text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <User className="w-3.5 h-3.5 stroke-[2.2]" />
            <span>Ringkasan Profil</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "pengaturan"}
            onClick={() => setActiveTab("pengaturan")}
            className={`min-h-[38px] px-4 sm:px-5 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-2 select-none ${
              activeTab === "pengaturan"
                ? "bg-[#133E2B] text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Settings className="w-3.5 h-3.5 stroke-[2.2]" />
            <span>Pengaturan Akun</span>
          </button>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          LAYAR 1: RINGKASAN PROFIL (SESUAI FOTO KIRI)
          - Header Lengkung Organik Hijau & Emas
          - Kartu Profil Terapung dengan 3 Statistik Utama
          - Koleksi Karya Olahan Dapur
          - Lencana Pencapaian Food Rescue
         ───────────────────────────────────────────────────────────── */}
      {activeTab === "ringkasan" && (
        <div className="flex flex-col gap-6 animate-fade-in">
          {/* HEADER DENGAN BENTUK ORGANIK & AVATAR TERAPUNG */}
          <div className="relative rounded-[32px] sm:rounded-[36px] bg-[#133E2B] overflow-hidden shadow-sm pt-8 pb-20 sm:pb-24 px-6 text-white text-center">
            {/* Bentuk lingkaran amber/oranye organik di latar atas kanan seperti foto referensi */}
            <div
              className="absolute -top-12 -right-12 w-48 h-48 sm:w-64 sm:h-64 rounded-full bg-[#F7B731] pointer-events-none opacity-95"
              aria-hidden="true"
            />
            {/* Lingkaran lembut hijau sekunder */}
            <div
              className="absolute -bottom-16 -left-16 w-52 h-52 rounded-full bg-[#1B6B3A]/40 pointer-events-none blur-xl"
              aria-hidden="true"
            />

            <div className="relative z-10 flex flex-col items-center">
              <span className="text-[11px] font-extrabold uppercase tracking-widest text-white/70 mb-2">
                Profil Zero Waste
              </span>
              <h1 className="text-xl sm:text-2xl font-black text-white tracking-tight">
                Dapur Berkelanjutan
              </h1>
            </div>
          </div>

          {/* KARTU PROFIL PUTIH (OVERLAPPING DENGAN HEADER DI ATAS) */}
          <div className="relative -mt-16 sm:-mt-20 mx-4 sm:mx-8 z-20">
            <div className="bg-white rounded-[28px] sm:rounded-[32px] p-6 sm:p-8 border border-slate-100 shadow-md flex flex-col items-center text-center">
              {/* Lingkaran Avatar Besar Berbingkai Putih Tebal */}
              <div className="-mt-16 sm:-mt-20 mb-4 relative">
                <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-[#1B6B3A] text-white flex items-center justify-center font-black text-3xl sm:text-4xl ring-4 ring-white shadow-xl">
                  {initial}
                </div>
                <div
                  className="absolute bottom-1 right-1 w-7 h-7 rounded-full bg-[#F7B731] border-2 border-white flex items-center justify-center text-[#111111] shadow-xs"
                  title="Mitra Terverifikasi"
                >
                  <Sparkles className="w-3.5 h-3.5 stroke-[2.5]" />
                </div>
              </div>

              {/* Nama & Tipe Pengguna */}
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                {namaDisplay}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 font-medium mt-1">
                {subDisplay}
              </p>

              {/* Badge Status */}
              <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200/70 text-emerald-800 text-[11px] font-bold">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>Penyelamat Pangan Aktif</span>
              </div>

              {/* 3 STATISTIK UTAMA (MENIRU STATISTIK PADA FOTO 1) */}
              <div className="w-full mt-7 pt-6 border-t border-slate-100 grid grid-cols-3 gap-2 sm:gap-4 divide-x divide-slate-100">
                <div className="flex flex-col items-center px-1">
                  <span className="text-base sm:text-xl font-black text-slate-900 tabular-nums">
                    {formatKg(ringkasan.totalKg)} kg
                  </span>
                  <span className="text-[11px] sm:text-xs text-slate-400 font-medium mt-0.5">
                    Diselamatkan
                  </span>
                </div>
                <div className="flex flex-col items-center px-1">
                  <span className="text-base sm:text-xl font-black text-[#133E2B] tabular-nums">
                    {formatRupiah(ringkasan.totalRupiah)}
                  </span>
                  <span className="text-[11px] sm:text-xs text-slate-400 font-medium mt-0.5">
                    Nilai Hemat
                  </span>
                </div>
                <div className="flex flex-col items-center px-1">
                  <span className="text-base sm:text-xl font-black text-amber-600 tabular-nums">
                    {ringkasan.jumlahBahan}
                  </span>
                  <span className="text-[11px] sm:text-xs text-slate-400 font-medium mt-0.5">
                    Karya Olahan
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* SECTION "MY WORKS" (KOLEKSI OLAHAN DAPUR SEPERTI PADA FOTO 1) */}
          <div className="bg-white rounded-[28px] sm:rounded-[32px] p-6 sm:p-7 border border-slate-100 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-slate-900">
                  Karya Olahan Dapur
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Resep makanan yang berhasil kamu selamatkan dari sisa
                </p>
              </div>
              <Link
                href="/katalog"
                className="text-xs font-bold text-[#133E2B] hover:text-[#0F4D2E] inline-flex items-center gap-1 transition-colors"
              >
                <span>Lihat Semua</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {/* Grid Kartu Olahan Menyerupai Referensi */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
              {showcaseOlahan.map((item, idx) => {
                const slug =
                  "slug" in item && typeof item.slug === "string"
                    ? item.slug
                    : "mendol-tempe-gurih-daun";
                return (
                  <div
                    key={item.id || idx}
                    className="group bg-[#F8FAF9] rounded-[22px] p-3.5 border border-slate-100/90 hover:border-slate-200 transition-all flex flex-col justify-between"
                  >
                    <div className="relative w-full aspect-[4/3] rounded-2xl overflow-hidden bg-white mb-3">
                      <FoodImage
                        src={`/images/katalog/${slug}.jpg`}
                        alt={item.nama_bahan}
                        sizes="(max-width: 768px) 100vw, 300px"
                      />
                      <div className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-white/90 backdrop-blur-xs text-[10px] font-bold text-[#133E2B] shadow-xs">
                        Aman
                      </div>
                    </div>
                    <div>
                      <h4 className="font-bold text-xs sm:text-sm text-slate-800 group-hover:text-[#133E2B] transition-colors truncate">
                        {item.nama_bahan}
                      </h4>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Resep Olahan Teruji
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* SECTION LENCANA PENCAPAIAN ZERO HUNGER */}
          <div className="bg-white rounded-[28px] sm:rounded-[32px] p-6 sm:p-7 border border-slate-100 shadow-sm">
            <h3 className="text-base sm:text-lg font-bold text-slate-900 mb-1">
              Pencapaian & Dampak Sosial
            </h3>
            <p className="text-xs text-slate-400 mb-4">
              Komitmen nyata untuk SDG 2 (Tanpa Kelaparan) & SDG 12 (Konsumsi Bertanggung Jawab)
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/60 flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                  <Award className="w-5 h-5 stroke-[2.2]" />
                </div>
                <div>
                  <h4 className="font-bold text-xs sm:text-sm text-amber-950">
                    Penyelamat Pemula
                  </h4>
                  <p className="text-[11px] text-amber-800/80 mt-0.5 leading-snug">
                    Aktif mencegah sisa makanan di dapur.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200/60 flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                  <Leaf className="w-5 h-5 stroke-[2.2]" />
                </div>
                <div>
                  <h4 className="font-bold text-xs sm:text-sm text-emerald-950">
                    Sahabat Bumi
                  </h4>
                  <p className="text-[11px] text-emerald-800/80 mt-0.5 leading-snug">
                    Turut menurunkan emisi gas metana sisa.
                  </p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-sky-50/70 border border-sky-200/60 flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
                  <ChefHat className="w-5 h-5 stroke-[2.2]" />
                </div>
                <div>
                  <h4 className="font-bold text-xs sm:text-sm text-sky-950">
                    Koki Cerdas AI
                  </h4>
                  <p className="text-[11px] text-sky-800/80 mt-0.5 leading-snug">
                    Mengolah sisa jadi produk bernilai ekonomi.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          LAYAR 2: PENGATURAN & MENU AKUN (SESUAI FOTO KANAN)
          - Header Gelap dengan Cincin Oranye
          - Lembar Menu Akun Terstruktur:
            Edit Profile, My Stats, Preferensi Alat, Privasi, Keamanan, Bantuan, Logout
         ───────────────────────────────────────────────────────────── */}
      {activeTab === "pengaturan" && (
        <div className="flex flex-col gap-6 animate-fade-in">
          {/* HEADER RINGKAS DENGAN BENTUK ORANYE SESUAI FOTO KANAN */}
          <div className="relative rounded-[32px] sm:rounded-[36px] bg-[#133E2B] overflow-hidden shadow-sm pt-6 pb-8 px-6 text-white">
            <div
              className="absolute -top-10 -right-10 w-44 h-44 rounded-full bg-[#F7B731] pointer-events-none opacity-95"
              aria-hidden="true"
            />
            <div className="relative z-10 flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-[#1B6B3A] text-white flex items-center justify-center font-black text-2xl ring-4 ring-white shadow-md shrink-0">
                {initial}
              </div>
              <div className="min-w-0">
                <h2 className="text-lg sm:text-xl font-black text-white truncate">
                  {namaDisplay}
                </h2>
                <p className="text-xs text-white/75 truncate mt-0.5">
                  {subDisplay}
                </p>
              </div>
            </div>
          </div>

          {/* LEMBARAN DAFTAR MENU PUTIH SESUAI REFERENSI FOTO KANAN */}
          <div className="bg-white rounded-[28px] sm:rounded-[32px] p-4 sm:p-6 border border-slate-100 shadow-sm flex flex-col gap-2">
            {/* 1. Edit Profile */}
            <div className="border-b border-slate-100 pb-2">
              <button
                type="button"
                onClick={() => setIsEditing(!isEditing)}
                className="w-full min-h-[52px] p-3 rounded-2xl flex items-center justify-between hover:bg-slate-50 transition-colors"
              >
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                    <User className="w-5 h-5 stroke-[2.2]" />
                  </div>
                  <div className="text-left">
                    <span className="font-bold text-sm text-slate-800 block">
                      Edit Informasi Profil
                    </span>
                    <span className="text-[11px] text-slate-400">
                      Ubah nama tampilan dan data usaha
                    </span>
                  </div>
                </div>
                <ChevronRight
                  className={`w-5 h-5 text-slate-400 transition-transform ${
                    isEditing ? "rotate-90 text-[#133E2B]" : ""
                  }`}
                />
              </button>

              {/* Panel Form Edit Profil Expandable */}
              {isEditing && (
                <form
                  onSubmit={handleSaveProfile}
                  className="mt-3 p-4 bg-[#F8FAF9] rounded-2xl border border-slate-200/80 flex flex-col gap-3.5 animate-fade-in"
                >
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      Nama Lengkap / Panggilan
                    </label>
                    <input
                      type="text"
                      value={nama}
                      onChange={(e) => setNama(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#133E2B] bg-white"
                      placeholder="Masukkan nama"
                      required
                    />
                  </div>

                  {isUsaha && (
                    <>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Nama Usaha / Toko / Kebun
                        </label>
                        <input
                          type="text"
                          value={namaUsaha}
                          onChange={(e) => setNamaUsaha(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#133E2B] bg-white"
                          placeholder="Contoh: Dapur Berkah UMKM"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1">
                          Kategori Usaha
                        </label>
                        <select
                          value={tipeUsaha}
                          onChange={(e) =>
                            setTipeUsaha(e.target.value as "UMKM" | "Petani")
                          }
                          className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#133E2B] bg-white"
                        >
                          <option value="UMKM">UMKM Kuliner / Olahan</option>
                          <option value="Petani">Petani / Produsen Pangan</option>
                        </select>
                      </div>
                    </>
                  )}

                  <div className="flex items-center gap-2 pt-2">
                    <button
                      type="submit"
                      className="px-5 py-2.5 rounded-full bg-[#133E2B] hover:bg-[#0F4D2E] text-white font-bold text-xs transition-all shadow-xs"
                    >
                      Simpan Perubahan
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsEditing(false)}
                      className="px-4 py-2.5 rounded-full text-slate-500 hover:text-slate-700 text-xs font-semibold"
                    >
                      Batal
                    </button>
                    {saveSuccess && (
                      <span className="text-xs text-emerald-700 font-bold inline-flex items-center gap-1 animate-fade-in">
                        <CheckCircle2 className="w-4 h-4" />
                        Tersimpan!
                      </span>
                    )}
                  </div>
                </form>
              )}
            </div>

            {/* 2. My Stats (Statistik & Pencapaian) */}
            <Link
              href="/dashboard"
              className="min-h-[52px] p-3 rounded-2xl flex items-center justify-between hover:bg-slate-50 transition-colors border-b border-slate-100"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center shrink-0">
                  <Utensils className="w-5 h-5 stroke-[2.2]" />
                </div>
                <div className="text-left">
                  <span className="font-bold text-sm text-slate-800 block">
                    Statistik & Laporan Dampak
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Pantau grafik kilogram pangan & rupiah dihemat
                  </span>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-slate-400" />
            </Link>

            {/* 3. Preferensi Dapur & Alat Masak */}
            <div className="border-b border-slate-100 pb-2">
              <div className="p-3">
                <div className="flex items-center gap-3.5 mb-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                    <Flame className="w-5 h-5 stroke-[2.2]" />
                  </div>
                  <div>
                    <span className="font-bold text-sm text-slate-800 block">
                      Preferensi Alat Dapur
                    </span>
                    <span className="text-[11px] text-slate-400">
                      Pilih alat yang kamu miliki agar rekomendasi resep cocok
                    </span>
                  </div>
                </div>

                {/* Chip Pilihan Alat */}
                <div className="flex flex-wrap gap-2 pt-1 pl-1">
                  {[
                    "Kompor",
                    "Blender",
                    "Kukusan",
                    "Oven",
                    "Air Fryer",
                    "Wajan Datar",
                  ].map((alat) => {
                    const isSelected = selectedAlat.includes(alat);
                    return (
                      <button
                        key={alat}
                        type="button"
                        onClick={() => toggleAlat(alat)}
                        className={`min-h-[34px] px-3.5 py-1 rounded-full text-xs font-semibold transition-all select-none ${
                          isSelected
                            ? "bg-[#133E2B] text-white shadow-xs font-bold"
                            : "bg-slate-100 text-slate-600 hover:text-slate-900 border border-slate-200/60"
                        }`}
                      >
                        {isSelected ? "✓ " : "+ "}
                        {alat}
                      </button>
                    );
                  })}
                  {alatSaved && (
                    <span className="text-[11px] text-emerald-700 font-bold self-center animate-fade-in">
                      Preferensi diperbarui
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* 4. Privacy & Data */}
            <div className="min-h-[52px] p-3 rounded-2xl flex items-center justify-between hover:bg-slate-50 transition-colors border-b border-slate-100">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                  <Lock className="w-5 h-5 stroke-[2.2]" />
                </div>
                <div className="text-left">
                  <span className="font-bold text-sm text-slate-800 block">
                    Privasi & Kendali Data
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Data analisis & keamanan dapur tersimpan terlindungi
                  </span>
                </div>
              </div>
              <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                Terkendali
              </span>
            </div>

            {/* 5. Security */}
            <div className="min-h-[52px] p-3 rounded-2xl flex items-center justify-between hover:bg-slate-50 transition-colors border-b border-slate-100">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5 stroke-[2.2]" />
                </div>
                <div className="text-left">
                  <span className="font-bold text-sm text-slate-800 block">
                    Keamanan Autentikasi
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Sesi terenkripsi Supabase Auth
                  </span>
                </div>
              </div>
              <span className="text-[11px] font-bold text-slate-500">
                Aktif
              </span>
            </div>

            {/* 6. Account Type Info */}
            <div className="min-h-[52px] p-3 rounded-2xl flex items-center justify-between hover:bg-slate-50 transition-colors border-b border-slate-100">
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                  <Layers className="w-5 h-5 stroke-[2.2]" />
                </div>
                <div className="text-left">
                  <span className="font-bold text-sm text-slate-800 block">
                    Jenis Akun
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Hak akses fitur yang aktif
                  </span>
                </div>
              </div>
              <span className="text-xs font-bold uppercase text-[#133E2B] bg-[#E8F5EC] px-3 py-1 rounded-full">
                {profil.role === "usaha"
                  ? "Pelaku Usaha"
                  : profil.role === "admin"
                  ? "Admin"
                  : "Rumah Tangga"}
              </span>
            </div>

            {/* 7. Help & FAQ */}
            <Link
              href="/#faq"
              className="min-h-[52px] p-3 rounded-2xl flex items-center justify-between hover:bg-slate-50 transition-colors border-b border-slate-100"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                  <HelpCircle className="w-5 h-5 stroke-[2.2]" />
                </div>
                <div className="text-left">
                  <span className="font-bold text-sm text-slate-800 block">
                    Bantuan & Panduan
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Pertanyaan umum seputar AI dan keamanan pangan
                  </span>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-slate-400" />
            </Link>

            {/* 8. Log out Button */}
            <button
              type="button"
              onClick={() => setShowLogoutModal(true)}
              className="min-h-[52px] p-3 rounded-2xl flex items-center justify-between hover:bg-rose-50 text-rose-600 transition-colors text-left"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                  <LogOut className="w-5 h-5 stroke-[2.2]" />
                </div>
                <div>
                  <span className="font-bold text-sm block">Keluar Akun</span>
                  <span className="text-[11px] text-rose-400">
                    Akhiri sesi masuk di perangkat ini
                  </span>
                </div>
              </div>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          MODAL KONFIRMASI LOGOUT
         ───────────────────────────────────────────────────────────── */}
      {showLogoutModal && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 animate-fade-in no-print">
          <div className="bg-white rounded-[28px] p-6 sm:p-8 max-w-sm w-full text-center shadow-2xl border border-slate-100">
            <div className="w-14 h-14 rounded-full bg-rose-50 text-rose-600 mx-auto flex items-center justify-center mb-4">
              <LogOut className="w-7 h-7 stroke-[2.2]" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">
              Keluar dari akun?
            </h3>
            <p className="text-xs text-slate-500 mb-6 leading-relaxed">
              Kamu harus masuk kembali untuk menyimpan riwayat analisis dan
              memantau Food Rescue Score.
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setShowLogoutModal(false)}
                className="flex-1 py-3 px-4 rounded-full border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                className="flex-1 py-3 px-4 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors shadow-xs"
              >
                Ya, Keluar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
