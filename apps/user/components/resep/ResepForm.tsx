"use client";

import React, { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  ImagePlus,
  X,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { createClient } from "@/lib/supabase/client";
import {
  RESEP_KATEGORI,
  RESEP_KESULITAN,
  KATEGORI_LABEL,
  ResepInputSchema,
  type ResepKategori,
  type ResepKesulitan,
  type ResepPenggunaRecord,
} from "@/lib/resep-schema";

interface ResepFormProps {
  mode: "baru" | "ubah";
  userId: string;
  initialData?: ResepPenggunaRecord;
}

type SatuanDurasi = "menit" | "jam" | "hari";

function splitDurasi(menit: number): { nilai: string; satuan: SatuanDurasi } {
  if (menit >= 1440 && menit % 1440 === 0) {
    return { nilai: String(menit / 1440), satuan: "hari" };
  }
  if (menit >= 60 && menit % 60 === 0) {
    return { nilai: String(menit / 60), satuan: "jam" };
  }
  return { nilai: String(menit), satuan: "menit" };
}

async function compressImageToJpeg(file: File): Promise<Blob> {
  const MAX_SIDE = 1280;
  const MAX_BYTES = 900 * 1024;

  const bitmap = await createImageBitmap(file);
  let { width, height } = bitmap;

  if (width > MAX_SIDE || height > MAX_SIDE) {
    if (width >= height) {
      height = Math.round((height * MAX_SIDE) / width);
      width = MAX_SIDE;
    } else {
      width = Math.round((width * MAX_SIDE) / height);
      height = MAX_SIDE;
    }
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close();
    throw new Error("Canvas tidak tersedia");
  }
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const qualities = [0.8, 0.7, 0.6, 0.5, 0.4, 0.3];
  for (const q of qualities) {
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", q)
    );
    if (blob && blob.size <= MAX_BYTES) {
      return blob;
    }
  }

  const fallbackBlob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", 0.25)
  );
  if (!fallbackBlob) {
    throw new Error("Gagal mengompres gambar");
  }
  return fallbackBlob;
}

export const ResepForm: React.FC<ResepFormProps> = ({
  mode,
  userId,
  initialData,
}) => {
  const router = useRouter();
  const initialDurasi = initialData
    ? splitDurasi(initialData.durasi_menit)
    : { nilai: "30", satuan: "menit" as SatuanDurasi };

  const [nama, setNama] = useState(initialData?.nama ?? "");
  const [bahanSumber, setBahanSumber] = useState(
    initialData?.bahan_sumber ?? ""
  );
  const [kategori, setKategori] = useState<ResepKategori>(
    initialData?.kategori ?? "pisang"
  );
  const [deskripsi, setDeskripsi] = useState(initialData?.deskripsi ?? "");
  const [durasiNilai, setDurasiNilai] = useState(initialDurasi.nilai);
  const [durasiSatuan, setDurasiSatuan] = useState<SatuanDurasi>(
    initialDurasi.satuan
  );
  const [kesulitan, setKesulitan] = useState<ResepKesulitan>(
    initialData?.kesulitan ?? "Mudah"
  );
  const [porsi, setPorsi] = useState(
    initialData ? String(initialData.porsi) : "2"
  );
  const [bahanList, setBahanList] = useState<string[]>(
    initialData && initialData.bahan.length > 0 ? initialData.bahan : [""]
  );
  const [langkahList, setLangkahList] = useState<string[]>(
    initialData && initialData.langkah.length >= 2
      ? initialData.langkah
      : ["", ""]
  );
  const [fotoUrl, setFotoUrl] = useState<string | null>(
    initialData?.foto_url ?? null
  );
  const [fotoPreview, setFotoPreview] = useState<string | null>(
    initialData?.foto_url ?? null
  );
  const [isUploadingFoto, setIsUploadingFoto] = useState(false);
  const [fotoWarning, setFotoWarning] = useState<string | null>(null);
  const [isAmanChecked, setIsAmanChecked] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Refs untuk fokus otomatis ke field pertama yang error
  const namaRef = useRef<HTMLInputElement>(null);
  const bahanSumberRef = useRef<HTMLInputElement>(null);
  const deskripsiRef = useRef<HTMLTextAreaElement>(null);
  const durasiRef = useRef<HTMLInputElement>(null);
  const porsiRef = useRef<HTMLInputElement>(null);
  const bahanRefs = useRef<(HTMLInputElement | null)[]>([]);
  const langkahRefs = useRef<(HTMLTextAreaElement | null)[]>([]);
  const amanRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowed = ["image/jpeg", "image/png", "image/webp"];
    if (!allowed.includes(file.type)) {
      setFotoWarning("Format foto harus JPG, PNG, atau WebP.");
      return;
    }

    setFotoWarning(null);
    setIsUploadingFoto(true);

    try {
      const compressed = await compressImageToJpeg(file);
      const localPreview = URL.createObjectURL(compressed);
      setFotoPreview(localPreview);

      const supabase = createClient();
      const fileName = `${crypto.randomUUID()}.jpg`;
      const path = `${userId}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from("resep-foto")
        .upload(path, compressed, {
          contentType: "image/jpeg",
          upsert: false,
        });

      if (uploadError) {
        setFotoUrl(null);
        setFotoPreview(null);
        setFotoWarning("Foto gagal diunggah, kamu bisa kirim tanpa foto.");
      } else {
        const { data: pubData } = supabase.storage
          .from("resep-foto")
          .getPublicUrl(path);
        setFotoUrl(pubData.publicUrl);
      }
    } catch {
      setFotoUrl(null);
      setFotoPreview(null);
      setFotoWarning("Foto gagal diunggah, kamu bisa kirim tanpa foto.");
    } finally {
      setIsUploadingFoto(false);
    }
  };

  const handleRemoveFoto = () => {
    setFotoUrl(null);
    setFotoPreview(null);
    setFotoWarning(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const moveLangkah = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= langkahList.length) return;
    const next = [...langkahList];
    const temp = next[index];
    next[index] = next[target];
    next[target] = temp;
    setLangkahList(next);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);

    const multiplier =
      durasiSatuan === "hari" ? 1440 : durasiSatuan === "jam" ? 60 : 1;
    const parsedDurasi = Math.round(Number(durasiNilai) * multiplier);
    const parsedPorsi = Math.round(Number(porsi));

    const payload = {
      nama,
      bahan_sumber: bahanSumber,
      kategori,
      deskripsi,
      durasi_menit: Number.isFinite(parsedDurasi) ? parsedDurasi : 0,
      kesulitan,
      porsi: Number.isFinite(parsedPorsi) ? parsedPorsi : 0,
      bahan: bahanList,
      langkah: langkahList,
      foto_url: fotoUrl,
    };

    const parsed = ResepInputSchema.safeParse(payload);
    const nextErrors: Record<string, string> = {};

    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
    }

    if (!isAmanChecked) {
      nextErrors.aman =
        "Centang pernyataan keamanan bahan pangan sebelum mengirim.";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      if (nextErrors.nama) namaRef.current?.focus();
      else if (nextErrors.bahan_sumber) bahanSumberRef.current?.focus();
      else if (nextErrors.deskripsi) deskripsiRef.current?.focus();
      else if (nextErrors.durasi_menit) durasiRef.current?.focus();
      else if (nextErrors.porsi) porsiRef.current?.focus();
      else if (nextErrors.bahan) bahanRefs.current[0]?.focus();
      else if (nextErrors.langkah) langkahRefs.current[0]?.focus();
      else if (nextErrors.aman) amanRef.current?.focus();
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      const endpoint =
        mode === "ubah" && initialData
          ? `/api/resep?id=${encodeURIComponent(initialData.id)}`
          : "/api/resep";

      const res = await fetch(endpoint, {
        method: mode === "ubah" ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setServerError(
          typeof json.error === "string"
            ? json.error
            : "Gagal mengirim resep. Coba lagi."
        );
        setIsSubmitting(false);
        return;
      }

      router.push("/dashboard/resep?kirim=ok");
      router.refresh();
    } catch {
      setServerError("Terjadi gangguan jaringan. Silakan coba lagi.");
      setIsSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="bg-white rounded-[28px] border border-black/[0.08] p-5 sm:p-8 shadow-sm flex flex-col gap-6"
    >
      {/* Pesan Error Server */}
      {serverError && (
        <div
          role="alert"
          aria-live="polite"
          className="p-4 rounded-2xl border border-[#111111] bg-white text-[#111111] flex items-start gap-3"
        >
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-[#111111]" />
          <p className="text-sm font-semibold">{serverError}</p>
        </div>
      )}

      {/* 1. Nama & Bahan Sumber */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
        <Input
          ref={namaRef}
          label="Nama olahan"
          placeholder="contoh: Bolu Pisang Kukus Praktis"
          value={nama}
          onChange={(e) => setNama(e.target.value)}
          maxLength={80}
          error={errors.nama}
          className="text-base sm:text-sm"
        />
        <Input
          ref={bahanSumberRef}
          label="Bahan sisa yang dipakai"
          placeholder="contoh: Pisang kepok sisa"
          value={bahanSumber}
          onChange={(e) => setBahanSumber(e.target.value)}
          maxLength={80}
          error={errors.bahan_sumber}
          className="text-base sm:text-sm"
        />
      </div>

      {/* 2. Kategori, Durasi, Porsi */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <Select
          label="Kategori"
          value={kategori}
          onChange={(e) => setKategori(e.target.value as ResepKategori)}
          options={RESEP_KATEGORI.map((k) => ({
            value: k,
            label: KATEGORI_LABEL[k],
          }))}
          error={errors.kategori}
          className="text-base sm:text-sm"
        />

        <div>
          <label
            htmlFor="durasi-nilai"
            className="block text-sm font-semibold text-ink mb-2"
          >
            Durasi
          </label>
          <div className="flex gap-2">
            <input
              id="durasi-nilai"
              ref={durasiRef}
              type="number"
              min={1}
              value={durasiNilai}
              onChange={(e) => setDurasiNilai(e.target.value)}
              className={`w-24 rounded-2xl bg-surface px-4 py-3.5 text-ink text-base sm:text-sm border transition-all focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                errors.durasi_menit
                  ? "border-[#111111]"
                  : "border-transparent focus:border-primary/20"
              }`}
            />
            <Select
              aria-label="Satuan durasi"
              value={durasiSatuan}
              onChange={(e) =>
                setDurasiSatuan(e.target.value as SatuanDurasi)
              }
              options={[
                { value: "menit", label: "Menit" },
                { value: "jam", label: "Jam" },
                { value: "hari", label: "Hari" },
              ]}
              className="text-base sm:text-sm"
            />
          </div>
          {errors.durasi_menit && (
            <p className="mt-1.5 text-xs text-[#111111] font-semibold">
              {errors.durasi_menit}
            </p>
          )}
        </div>

        <Input
          ref={porsiRef}
          label="Porsi"
          type="number"
          min={1}
          max={100}
          value={porsi}
          onChange={(e) => setPorsi(e.target.value)}
          error={errors.porsi}
          className="text-base sm:text-sm"
        />
      </div>

      {/* 3. Tingkat Kesulitan */}
      <div>
        <span className="block text-sm font-semibold text-ink mb-2">
          Tingkat kesulitan
        </span>
        <div
          role="radiogroup"
          aria-label="Tingkat kesulitan"
          className="flex flex-wrap gap-2.5"
        >
          {RESEP_KESULITAN.map((item) => {
            const active = kesulitan === item;
            return (
              <button
                key={item}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setKesulitan(item)}
                className={`min-h-[44px] px-5 py-2.5 rounded-full text-sm font-bold transition-all border ${
                  active
                    ? "bg-[#133E2B] text-white border-[#133E2B]"
                    : "bg-white text-[#111111] border-black/15 hover:border-[#133E2B]"
                }`}
              >
                {item}
              </button>
            );
          })}
        </div>
        {errors.kesulitan && (
          <p className="mt-1.5 text-xs text-[#111111] font-semibold">
            {errors.kesulitan}
          </p>
        )}
      </div>

      {/* 4. Deskripsi Singkat */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <label
            htmlFor="resep-deskripsi"
            className="block text-sm font-semibold text-ink"
          >
            Deskripsi singkat
          </label>
          <span className="text-xs text-muted font-medium">
            {deskripsi.length}/300
          </span>
        </div>
        <textarea
          id="resep-deskripsi"
          ref={deskripsiRef}
          rows={3}
          maxLength={300}
          value={deskripsi}
          onChange={(e) => setDeskripsi(e.target.value)}
          placeholder="Ceritakan singkat olahan ini dan mengapa cocok untuk menyelamatkan bahan sisa."
          className={`w-full rounded-2xl bg-surface px-4 py-3.5 text-ink text-base sm:text-sm placeholder:text-muted/60 border transition-all focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 ${
            errors.deskripsi
              ? "border-[#111111]"
              : "border-transparent focus:border-primary/20"
          }`}
        />
        {errors.deskripsi && (
          <p className="mt-1.5 text-xs text-[#111111] font-semibold">
            {errors.deskripsi}
          </p>
        )}
      </div>

      {/* 5. Daftar Bahan Dinamis */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-semibold text-ink">
            Daftar bahan ({bahanList.length}/15)
          </span>
        </div>
        <div className="flex flex-col gap-2.5">
          {bahanList.map((item, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <input
                ref={(el) => {
                  bahanRefs.current[idx] = el;
                }}
                type="text"
                value={item}
                maxLength={120}
                placeholder={`Bahan ${idx + 1}, misal: 3 buah pisang kepok matang`}
                aria-label={`Bahan ke-${idx + 1}`}
                onChange={(e) => {
                  const next = [...bahanList];
                  next[idx] = e.target.value;
                  setBahanList(next);
                }}
                className="flex-1 rounded-2xl bg-surface px-4 py-3 text-ink text-base sm:text-sm placeholder:text-muted/60 border border-transparent focus:border-primary/20 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
              {bahanList.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setBahanList(bahanList.filter((_, i) => i !== idx))
                  }
                  aria-label={`Hapus bahan ke-${idx + 1}`}
                  className="w-11 h-11 rounded-full border border-black/15 text-[#111111] hover:bg-black/5 flex items-center justify-center shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
            </div>
          ))}
        </div>
        {errors.bahan && (
          <p className="mt-1.5 text-xs text-[#111111] font-semibold">
            {errors.bahan}
          </p>
        )}
        {bahanList.length < 15 && (
          <button
            type="button"
            onClick={() => setBahanList([...bahanList, ""])}
            className="mt-3 inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-full border border-[#133E2B] text-[#133E2B] text-sm font-bold hover:bg-[#E8F5EC] transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>+ Tambah bahan</span>
          </button>
        )}
      </div>

      {/* 6. Langkah-langkah Dinamis */}
      <div>
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-semibold text-ink">
            Langkah pembuatan ({langkahList.length}/10)
          </span>
        </div>
        <div className="flex flex-col gap-3">
          {langkahList.map((step, idx) => (
            <div key={idx} className="flex items-start gap-2">
              <span className="w-8 h-11 flex items-center justify-center font-extrabold text-sm text-[#133E2B] shrink-0">
                {idx + 1}.
              </span>
              <textarea
                ref={(el) => {
                  langkahRefs.current[idx] = el;
                }}
                rows={2}
                value={step}
                maxLength={400}
                placeholder={`Langkah ${idx + 1}...`}
                aria-label={`Langkah ke-${idx + 1}`}
                onChange={(e) => {
                  const next = [...langkahList];
                  next[idx] = e.target.value;
                  setLangkahList(next);
                }}
                className="flex-1 rounded-2xl bg-surface px-4 py-3 text-ink text-base sm:text-sm placeholder:text-muted/60 border border-transparent focus:border-primary/20 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
              <div className="flex flex-col sm:flex-row gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => moveLangkah(idx, -1)}
                  disabled={idx === 0}
                  aria-label={`Naikkan langkah ke-${idx + 1}`}
                  className="w-11 h-11 rounded-full border border-black/15 text-[#111111] hover:bg-black/5 flex items-center justify-center disabled:opacity-30"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => moveLangkah(idx, 1)}
                  disabled={idx === langkahList.length - 1}
                  aria-label={`Turunkan langkah ke-${idx + 1}`}
                  className="w-11 h-11 rounded-full border border-black/15 text-[#111111] hover:bg-black/5 flex items-center justify-center disabled:opacity-30"
                >
                  <ArrowDown className="w-4 h-4" />
                </button>
                {langkahList.length > 2 && (
                  <button
                    type="button"
                    onClick={() =>
                      setLangkahList(langkahList.filter((_, i) => i !== idx))
                    }
                    aria-label={`Hapus langkah ke-${idx + 1}`}
                    className="w-11 h-11 rounded-full border border-black/15 text-[#111111] hover:bg-black/5 flex items-center justify-center"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
        {errors.langkah && (
          <p className="mt-1.5 text-xs text-[#111111] font-semibold">
            {errors.langkah}
          </p>
        )}
        {langkahList.length < 10 && (
          <button
            type="button"
            onClick={() => setLangkahList([...langkahList, ""])}
            className="mt-3 inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-full border border-[#133E2B] text-[#133E2B] text-sm font-bold hover:bg-[#E8F5EC] transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>+ Tambah langkah</span>
          </button>
        )}
      </div>

      {/* 7. Foto (Opsional) */}
      <div>
        <span className="block text-sm font-semibold text-ink mb-2">
          Foto olahan (opsional)
        </span>
        {fotoPreview ? (
          <div className="relative w-full max-w-sm rounded-2xl overflow-hidden border border-black/10 bg-surface">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={fotoPreview}
              alt="Pratinjau foto resep"
              className="w-full h-48 object-cover"
            />
            <button
              type="button"
              onClick={handleRemoveFoto}
              aria-label="Hapus foto"
              className="absolute top-2.5 right-2.5 w-11 h-11 rounded-full bg-white/95 text-[#111111] border border-black/15 flex items-center justify-center shadow-sm hover:bg-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        ) : (
          <label className="flex flex-col items-center justify-center gap-2 border-2 border-dashed border-black/15 rounded-2xl p-6 cursor-pointer hover:border-[#133E2B] transition-colors min-h-[120px]">
            {isUploadingFoto ? (
              <>
                <Loader2 className="w-6 h-6 text-[#133E2B] animate-spin" />
                <span className="text-sm font-semibold text-ink">
                  Mengompres &amp; mengunggah foto…
                </span>
              </>
            ) : (
              <>
                <ImagePlus className="w-6 h-6 text-[#133E2B]" />
                <span className="text-sm font-semibold text-ink">
                  Pilih foto (JPG, PNG, atau WebP)
                </span>
                <span className="text-xs text-muted">
                  Otomatis dikompres di perangkatmu sebelum diunggah
                </span>
              </>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFotoChange}
              disabled={isUploadingFoto}
              className="sr-only"
            />
          </label>
        )}
        {fotoWarning && (
          <p
            role="status"
            aria-live="polite"
            className="mt-2 text-xs font-semibold text-[#111111]"
          >
            {fotoWarning}
          </p>
        )}
      </div>

      {/* 8. Checkbox Keamanan Pangan Wajib */}
      <div className="pt-2 border-t border-black/[0.06]">
        <label className="flex items-start gap-3 cursor-pointer min-h-[44px]">
          <input
            ref={amanRef}
            type="checkbox"
            checked={isAmanChecked}
            onChange={(e) => setIsAmanChecked(e.target.checked)}
            className="mt-1 w-5 h-5 accent-[#133E2B] shrink-0 rounded"
          />
          <span className="text-sm text-ink leading-relaxed font-medium">
            Saya memastikan resep ini aman dan dibuat dari bahan yang layak
            dikonsumsi.
          </span>
        </label>
        {errors.aman && (
          <p className="mt-1.5 text-xs text-[#111111] font-semibold">
            {errors.aman}
          </p>
        )}
      </div>

      {/* 9. Tombol Kirim & Teks Bantu */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
        <p className="text-xs text-muted">
          Resep akan ditinjau admin sebelum tampil di katalog.
        </p>
        <Button
          type="submit"
          variant="primary"
          size="lg"
          disabled={isSubmitting || isUploadingFoto}
          className="!bg-[#133E2B] hover:!bg-[#0F4D2E] !text-white w-full sm:w-auto"
        >
          {isSubmitting
            ? "Mengirim…"
            : mode === "ubah"
            ? "Simpan dan Kirim Ulang"
            : "Kirim untuk Ditinjau"}
        </Button>
      </div>
    </form>
  );
};
