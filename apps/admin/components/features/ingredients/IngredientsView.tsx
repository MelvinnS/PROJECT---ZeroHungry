"use client";

import React, { useMemo, useState } from "react";
import {
  Apple,
  Clock,
  Leaf,
  Utensils,
  Search,
  Plus,
  Download,
  Edit3,
  Trash2,
  Thermometer,
  CheckCircle2,
  UtensilsCrossed,
  Snowflake,
  Wind,
  Info,
  ImagePlus,
} from "lucide-react";
import { StatCard } from "@/components/ui/StatCard";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { DataTable } from "@/components/ui/DataTable";
import { Modal } from "@/components/ui/Modal";
import { INITIAL_INGREDIENTS } from "@/lib/mock-core";
import { LABEL_KATEGORI_BAHAN } from "@/lib/format";
import type {
  BahanPangan,
  KategoriBahan,
  StatusKeamanan,
  SuhuPenyimpanan,
} from "@/lib/types";

const EMPTY_FORM: Omit<BahanPangan, "id"> = {
  nama: "",
  kategori: "buah",
  aman_dikonsumsi: "aman",
  urgensi: "segera_olah",
  umurSimpan: {
    suhu_ruang_min: 2,
    suhu_ruang_maks: 3,
    kulkas_min: 5,
    kulkas_maks: 7,
    freezer_min: 30,
    freezer_maks: 60,
  },
  suhuRekomendasi: "kulkas",
  faktorKonversiPorsiPerKg: 3.5,
  jejakKarbonKgCo2PerKg: 1.2,
  risikoJamur: "sedang",
  tipsPenyimpanan: "",
  catatanSop: "",
};

export const IngredientsView: React.FC = () => {
  const [items, setItems] = useState<BahanPangan[]>(INITIAL_INGREDIENTS);
  const [search, setSearch] = useState("");
  const [kategoriFilter, setKategoriFilter] = useState<"semua" | KategoriBahan>("semua");
  const [safetyFilter, setSafetyFilter] = useState<"semua" | StatusKeamanan>("semua");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<BahanPangan, "id">>(EMPTY_FORM);
  const [toast, setToast] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((b) => {
      if (kategoriFilter !== "semua" && b.kategori !== kategoriFilter) return false;
      if (safetyFilter !== "semua" && b.aman_dikonsumsi !== safetyFilter) return false;
      if (!q) return true;
      return (
        b.nama.toLowerCase().includes(q) ||
        b.tipsPenyimpanan.toLowerCase().includes(q) ||
        b.catatanSop.toLowerCase().includes(q)
      );
    });
  }, [items, search, kategoriFilter, safetyFilter]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (item: BahanPangan) => {
    setEditingId(item.id);
    const { id: _ignored, ...rest } = item;
    void _ignored;
    setForm(rest);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nama.trim()) return;
    if (editingId) {
      setItems((prev) =>
        prev.map((item) => (item.id === editingId ? { id: editingId, ...form } : item))
      );
      notify(`Data bahan "${form.nama}" berhasil diperbarui.`);
    } else {
      const id = `BHN-${String(items.length + 1).padStart(3, "0")}`;
      setItems((prev) => [{ id, ...form }, ...prev]);
      notify(`Bahan baru "${form.nama}" ditambahkan ke database.`);
    }
    setModalOpen(false);
  };

  const handleDelete = (id: string, nama: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
    notify(`Bahan "${nama}" dihapus dari daftar.`);
  };

  const handleExport = () => {
    const csv = [
      "ID,Nama,Kategori,Keamanan,Urgensi,Suhu Ruang (hr),Kulkas (hr),Freezer (hr),Porsi/kg,CO2e/kg",
      ...filtered.map(
        (b) =>
          `${b.id},"${b.nama}",${b.kategori},${b.aman_dikonsumsi},${b.urgensi},${b.umurSimpan.suhu_ruang_min}-${b.umurSimpan.suhu_ruang_maks},${b.umurSimpan.kulkas_min}-${b.umurSimpan.kulkas_maks},${b.umurSimpan.freezer_min}-${b.umurSimpan.freezer_maks},${b.faktorKonversiPorsiPerKg},${b.jejakKarbonKgCo2PerKg}`
      ),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "database-bahan-sirkula.csv";
    a.click();
    URL.revokeObjectURL(url);
    notify("Database bahan pangan berhasil diekspor (CSV).");
  };

  return (
    <div className="space-y-6">
      {toast && (
        <div className="fixed bottom-20 lg:bottom-6 right-6 z-50 bg-[#14532D] text-white px-4 py-3 rounded-xl shadow-lg text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#A6F4BC]" />
          <span>{toast}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#DCFCE7] dark:bg-emerald-950/80 text-[#14532D] dark:text-emerald-300 text-xs font-semibold">
            Standar Teknologi Pangan & SOP Konversi
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111827] dark:text-white">
            Database Bahan Pangan
          </h1>
          <p className="text-sm text-[#64748B] dark:text-emerald-200/75 max-w-2xl">
            Atur umur simpan suhu ruang/kulkas/freezer, faktor konversi kg ke porsi, jejak karbon,
            dan indikator keamanan pangan SIRKULA.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Button variant="outline" onClick={handleExport}>
            <Download className="w-4 h-4 text-[#14532D] dark:text-emerald-300" />
            Ekspor Tabel
          </Button>
          <Button variant="primary" onClick={openCreateModal}>
            <Plus className="w-4 h-4" />
            Tambah Bahan Baru
          </Button>
        </div>
      </div>

      {/* 4 Summary Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Komoditas Terdaftar"
          value={`${items.length} Jenis`}
          trend="Aktif di AI Parser"
          subtitle="Mencakup sayur, buah, protein & karbohidrat"
          icon={<Apple className="w-5 h-5" />}
        />
        <StatCard
          title="Rata-rata Umur Simpan Chiller"
          value="5,4 Hari"
          trend="Standar SOP"
          subtitle="Dengan penyimpanan suhu optimal"
          icon={<Clock className="w-5 h-5" />}
        />
        <StatCard
          title="Rata-rata Jejak Karbon"
          value="2,84 kg"
          unit="CO₂e/kg"
          trend="-48% Emisi"
          subtitle="Potensi metana yang dicegah"
          icon={<Leaf className="w-5 h-5" />}
        />
        <StatCard
          title="Rata-rata Konversi Porsi"
          value="3,8 Porsi"
          unit="/ kg"
          trend="Kalkulator HPP"
          subtitle="Acuan Food Rescue Score"
          icon={<Utensils className="w-5 h-5" />}
        />
      </section>

      {/* Search & Filter Controls */}
      <Card className="p-4 sm:p-5 space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari nama bahan pangan, tips penyimpanan, atau catatan SOP..."
            className="w-full h-11 pl-11 pr-4 rounded-full bg-[#F8FAFC] dark:bg-[#0B1911] border border-[#E2E8F0] dark:border-emerald-900/60 text-sm focus:outline-none focus:ring-2 focus:ring-[#15803D]/30"
          />
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-2 border-t border-[#E2E8F0] dark:border-emerald-900/40">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-[#64748B] dark:text-emerald-200/70 mr-1">
              Kategori:
            </span>
            {(
              ["semua", "sayur", "buah", "protein_hewani", "protein_nabati", "karbohidrat"] as const
            ).map((kat) => (
              <button
                key={kat}
                type="button"
                onClick={() => setKategoriFilter(kat)}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  kategoriFilter === kat
                    ? "bg-[#14532D] text-white dark:bg-[#15803D]"
                    : "bg-[#F8FAFC] dark:bg-[#0B1911] text-[#64748B] dark:text-emerald-200/75 border border-[#E2E8F0] dark:border-emerald-900/50 hover:bg-[#F0FDF4]"
                }`}
              >
                {kat === "semua" ? "Semua" : LABEL_KATEGORI_BAHAN[kat]}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-[#64748B] dark:text-emerald-200/70 mr-1">
              Keamanan:
            </span>
            {(["semua", "aman", "waspada", "tidak_aman"] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setSafetyFilter(st)}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  safetyFilter === st
                    ? "bg-[#14532D] text-white dark:bg-[#15803D]"
                    : "bg-[#F8FAFC] dark:bg-[#0B1911] text-[#64748B] dark:text-emerald-200/75 border border-[#E2E8F0] dark:border-emerald-900/50"
                }`}
              >
                {st === "semua"
                  ? "Semua"
                  : st === "aman"
                  ? "Aman"
                  : st === "waspada"
                  ? "Waspada"
                  : "Tidak Aman"}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {/* Data Table */}
      <DataTable
        footerText={
          <span>
            Menampilkan <strong>{filtered.length}</strong> dari <strong>{items.length}</strong>{" "}
            komoditas bahan pangan
          </span>
        }
      >
        <table className="w-full text-left border-collapse min-w-[920px]">
          <thead>
            <tr className="border-b border-[#E2E8F0] dark:border-emerald-900/50 bg-[#F8FAFC] dark:bg-[#0E1F15] text-xs font-semibold text-[#64748B] dark:text-emerald-200/70">
              <th className="py-3.5 px-5">Nama Bahan</th>
              <th className="py-3.5 px-4">Kategori</th>
              <th className="py-3.5 px-4">Umur Simpan (Ruang / Kulkas / Freezer)</th>
              <th className="py-3.5 px-4">Konversi & Jejak Karbon</th>
              <th className="py-3.5 px-4">Keamanan & Urgensi</th>
              <th className="py-3.5 px-5 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0] dark:divide-emerald-900/40 text-sm">
            {filtered.map((item) => (
              <tr
                key={item.id}
                className="hover:bg-[#F0FDF4]/40 dark:hover:bg-emerald-950/30 transition-colors"
              >
                <td className="py-4 px-5">
                  <p className="font-bold text-[#111827] dark:text-white">{item.nama}</p>
                  <p className="text-xs text-[#64748B] dark:text-emerald-200/70 mt-0.5 line-clamp-1 max-w-xs">
                    {item.tipsPenyimpanan}
                  </p>
                </td>
                <td className="py-4 px-4">
                  <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-semibold bg-[#F0FDF4] dark:bg-emerald-950 text-[#14532D] dark:text-emerald-300 border border-[#DCFCE7] dark:border-emerald-800/50">
                    {LABEL_KATEGORI_BAHAN[item.kategori]}
                  </span>
                </td>
                <td className="py-4 px-4 text-xs">
                  <div className="space-y-1 text-[#111827] dark:text-emerald-100 tabular-nums">
                    <p>
                      Ruang: <strong>{item.umurSimpan.suhu_ruang_min}-{item.umurSimpan.suhu_ruang_maks} hr</strong> ·
                      Kulkas: <strong>{item.umurSimpan.kulkas_min}-{item.umurSimpan.kulkas_maks} hr</strong>
                    </p>
                    <p className="text-[#64748B] dark:text-emerald-200/70">
                      Freezer: {item.umurSimpan.freezer_min}-{item.umurSimpan.freezer_maks} hr · Risiko
                      jamur: <span className="capitalize font-semibold">{item.risikoJamur}</span>
                    </p>
                  </div>
                </td>
                <td className="py-4 px-4 text-xs tabular-nums">
                  <p className="font-semibold text-[#111827] dark:text-white">
                    1 kg = {item.faktorKonversiPorsiPerKg} porsi
                  </p>
                  <p className="text-[#15803D] dark:text-emerald-300 mt-0.5">
                    {item.jejakKarbonKgCo2PerKg} kg CO₂e / kg
                  </p>
                </td>
                <td className="py-4 px-4">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <StatusBadge status={item.aman_dikonsumsi} showIcon />
                    <StatusBadge status={item.urgensi} />
                  </div>
                </td>
                <td className="py-4 px-5">
                  <div className="flex items-center justify-end gap-2">
                    <Button size="sm" variant="outline" onClick={() => openEditModal(item)}>
                      <Edit3 className="w-3.5 h-3.5" />
                      Edit
                    </Button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id, item.nama)}
                      aria-label={`Hapus ${item.nama}`}
                      className="w-9 h-9 rounded-full border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </DataTable>

      {/* Modal Tambah / Edit Bahan Pangan (Figma 379:2330) */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Edit Bahan Pangan" : "+ Tambah Bahan Pangan Baru"}
        subtitle="Masukkan data komoditas pangan untuk standardisasi takaran resep dan audit emisi karbon dapur komunitas."
        maxWidthClass="max-w-2xl"
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" form="ingredient-form" variant="primary">
              {editingId ? "Simpan Perubahan" : "Simpan Bahan"}
            </Button>
          </>
        }
      >
        <form id="ingredient-form" onSubmit={handleSave} className="space-y-5">
          {/* Photo Upload Row */}
          <div className="flex items-center gap-4 p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1911] border border-[#E2E8F0] dark:border-emerald-900/50">
            <div className="w-16 h-16 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/40 flex items-center justify-center text-3xl shrink-0 select-none">
              🥦
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-[#111827] dark:text-white">Foto Komoditas Standar</p>
              <p className="text-xs text-[#64748B] dark:text-emerald-200/60 mt-0.5">
                Format JPG/PNG maks. 2MB. Resolusi minimal 400×400 px.
              </p>
            </div>
            <button
              type="button"
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full border border-[#E2E8F0] dark:border-emerald-900/60 bg-white dark:bg-[#112419] text-xs font-semibold text-[#14532D] dark:text-emerald-300 hover:bg-[#F0FDF4] dark:hover:bg-emerald-950/60 transition-colors cursor-pointer"
            >
              <ImagePlus className="w-3.5 h-3.5" />
              Ganti Foto
            </button>
          </div>

          {/* Row 1: Nama + Kategori */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#111827] dark:text-emerald-100 mb-1.5">
                Nama Bahan Pangan *
              </label>
              <input
                type="text"
                required
                value={form.nama}
                onChange={(e) => setForm({ ...form, nama: e.target.value })}
                placeholder="Misal: Pisang Cavendish Matang"
                className="w-full h-10 px-3.5 rounded-xl border border-[#E2E8F0] dark:border-emerald-900/60 bg-white dark:bg-[#0B1911] text-sm dark:text-white focus:outline-none focus:ring-2 focus:ring-[#15803D]/30"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#111827] dark:text-emerald-100 mb-1.5">
                Kategori Komoditas
              </label>
              <select
                value={form.kategori}
                onChange={(e) => setForm({ ...form, kategori: e.target.value as KategoriBahan })}
                className="w-full h-10 px-3.5 rounded-xl border border-[#E2E8F0] dark:border-emerald-900/60 bg-white dark:bg-[#0B1911] text-sm dark:text-white focus:outline-none focus:ring-2 focus:ring-[#15803D]/30"
              >
                {(Object.keys(LABEL_KATEGORI_BAHAN) as KategoriBahan[]).map((kat) => (
                  <option key={kat} value={kat}>
                    {LABEL_KATEGORI_BAHAN[kat]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Row 2: Umur Simpan Higenis + Rekomendasi Kondisi Suhu */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#111827] dark:text-emerald-100 mb-1.5">
                Umur Simpan Higenis (SOP)
              </label>
              <input
                type="text"
                value={`${form.umurSimpan.kulkas_maks} Hari (Maksimal)`}
                onChange={(e) => {
                  const val = parseInt(e.target.value.replace(/\D/g, "")) || 0;
                  setForm({
                    ...form,
                    umurSimpan: {
                      ...form.umurSimpan,
                      kulkas_min: Math.max(1, val - 2),
                      kulkas_maks: val,
                    },
                  });
                }}
                placeholder="Contoh: 5 Hari (Maksimal)"
                className="w-full h-10 px-3.5 rounded-xl border border-[#E2E8F0] dark:border-emerald-900/60 bg-white dark:bg-[#0B1911] text-sm dark:text-white focus:outline-none focus:ring-2 focus:ring-[#15803D]/30"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#111827] dark:text-emerald-100 mb-1.5">
                Rekomendasi Kondisi Suhu
              </label>
              <div className="flex items-center gap-2">
                {(
                  [
                    { value: "suhu_ruang", label: "Suhu Ruang", icon: Wind },
                    { value: "kulkas", label: "Kulkas (4°C)", icon: Thermometer },
                    { value: "freezer", label: "Freezer", icon: Snowflake },
                  ] as { value: SuhuPenyimpanan; label: string; icon: React.ComponentType<{ className?: string }> }[]
                ).map(({ value, label, icon: Icon }) => {
                  const active = form.suhuRekomendasi === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setForm({ ...form, suhuRekomendasi: value })}
                      className={`flex-1 flex flex-col items-center gap-1 py-2.5 px-1 rounded-xl border text-[10px] font-semibold transition-all cursor-pointer ${
                        active
                          ? "bg-[#DCFCE7] border-[#15803D] text-[#14532D] dark:bg-emerald-950/80 dark:border-emerald-500 dark:text-emerald-300"
                          : "bg-white border-[#E2E8F0] text-[#64748B] hover:bg-[#F0FDF4] hover:border-[#15803D]/40 dark:bg-[#0B1911] dark:border-emerald-900/60 dark:text-emerald-200/60"
                      }`}
                    >
                      <Icon className={`w-4 h-4 ${active ? "text-[#15803D] dark:text-emerald-400" : "text-[#94A3B8] dark:text-emerald-200/40"}`} />
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Row 3: Faktor Konversi Porsi + Faktor Jejak Karbon */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#111827] dark:text-emerald-100 mb-1.5">
                Faktor Konversi Porsi
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#94A3B8] dark:text-emerald-200/40 pointer-events-none">
                  <UtensilsCrossed className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  value={`1 kg = ${form.faktorKonversiPorsiPerKg} porsi layak makan`}
                  onChange={(e) => {
                    const match = e.target.value.match(/[\d.]+/);
                    if (match) setForm({ ...form, faktorKonversiPorsiPerKg: parseFloat(match[0]) || 0 });
                  }}
                  placeholder="1 kg = 3.5 porsi layak makan"
                  className="w-full h-10 pl-9 pr-3.5 rounded-xl border border-[#E2E8F0] dark:border-emerald-900/60 bg-white dark:bg-[#0B1911] text-sm dark:text-white focus:outline-none focus:ring-2 focus:ring-[#15803D]/30"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#111827] dark:text-emerald-100 mb-1.5">
                Faktor Jejak Karbon (CO2e)
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={`${form.jejakKarbonKgCo2PerKg} kg CO2e per kg bahan`}
                  onChange={(e) => {
                    const match = e.target.value.match(/[\d.]+/);
                    if (match) setForm({ ...form, jejakKarbonKgCo2PerKg: parseFloat(match[0]) || 0 });
                  }}
                  placeholder="1.2 kg CO2e per kg bahan"
                  className="w-full h-10 px-3.5 pr-10 rounded-xl border border-[#E2E8F0] dark:border-emerald-900/60 bg-white dark:bg-[#0B1911] text-sm dark:text-white focus:outline-none focus:ring-2 focus:ring-[#15803D]/30"
                />
                <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#94A3B8] dark:text-emerald-200/40 pointer-events-none">
                  <Info className="w-4 h-4" />
                </span>
              </div>
            </div>
          </div>

          {/* Row 4: Catatan SOP full width */}
          <div>
            <label className="block text-xs font-semibold text-[#111827] dark:text-emerald-100 mb-1.5">
              Catatan SOP Penanganan &amp; Uji Kelayakan Sensorik
            </label>
            <textarea
              rows={3}
              value={form.catatanSop}
              onChange={(e) => setForm({ ...form, catatanSop: e.target.value })}
              placeholder="Periksa aroma manis alami tanpa bau fermentasi alkoholik. Tekstur kulit berfreckie normal namun tidak berlendir cair. Simpan terpisah dari sayuran daun berpori tinggi."
              className="w-full p-3.5 rounded-xl border border-[#E2E8F0] dark:border-emerald-900/60 bg-white dark:bg-[#0B1911] text-sm dark:text-white focus:outline-none focus:ring-2 focus:ring-[#15803D]/30 resize-none"
            />
          </div>
        </form>
      </Modal>
    </div>
  );
};
