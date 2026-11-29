import type { AlatMasak, KategoriBahan, RolePengguna, TingkatKesulitan } from "@/lib/types";

export function formatRupiah(nominal: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(nominal);
}

export function formatAngka(angka: number): string {
  return new Intl.NumberFormat("id-ID").format(angka);
}

export const LABEL_ROLE: Record<RolePengguna, string> = {
  umkm: "UMKM",
  petani: "Petani",
  rumah_tangga: "Rumah Tangga",
};

export const LABEL_KATEGORI_BAHAN: Record<KategoriBahan, string> = {
  sayur: "Sayur",
  buah: "Buah",
  protein_hewani: "Protein Hewani",
  protein_nabati: "Protein Nabati",
  karbohidrat: "Karbohidrat",
  bumbu: "Bumbu & Rempah",
  lainnya: "Lainnya",
};

export const LABEL_ALAT: Record<AlatMasak, string> = {
  kompor: "Kompor",
  oven: "Oven",
  air_fryer: "Air Fryer",
  blender: "Blender",
  kukusan: "Kukusan",
  freezer: "Freezer",
  tanpa_alat: "Tanpa Alat",
};

export const LABEL_KESULITAN: Record<TingkatKesulitan, string> = {
  mudah: "Mudah",
  sedang: "Sedang",
  sulit: "Sulit",
};
