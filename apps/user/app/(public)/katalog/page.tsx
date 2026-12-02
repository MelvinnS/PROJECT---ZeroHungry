import React from "react";
import type { Metadata } from "next";
import { KatalogClient, type KatalogTab } from "@/components/features/katalog/KatalogClient";
import { OLAHAN, type Olahan } from "@/lib/katalog-data";
import { getFeed } from "@/lib/resep-publik";
import { getCurrentUserProfile } from "@/server/services/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Katalog Olahan | Dari Sisa Jadi Nilai",
  description:
    "Kumpulan resep kreatif dan praktis untuk mengolah bahan pangan sisa rumah tangga menjadi hidangan bernilai.",
};

interface KatalogPageProps {
  searchParams?: Promise<{
    tab?: string;
  }>;
}

function mergeUntukKamu(komunitas: Olahan[], bawaan: Olahan[]): Olahan[] {
  const merged: Olahan[] = [];
  let bIdx = 0;
  for (let i = 0; i < komunitas.length; i++) {
    merged.push(komunitas[i]);
    if ((i + 1) % 2 === 0 && bIdx < bawaan.length) {
      merged.push(bawaan[bIdx++]);
    }
  }
  while (bIdx < bawaan.length) {
    merged.push(bawaan[bIdx++]);
  }
  return merged;
}

export default async function KatalogPage({ searchParams }: KatalogPageProps) {
  const [resolvedParams, currentUser] = await Promise.all([
    searchParams ? searchParams : Promise.resolve({} as { tab?: string }),
    getCurrentUserProfile(),
  ]);

  const rawTab = resolvedParams?.tab;
  const activeTab: KatalogTab =
    rawTab === "mengikuti" || rawTab === "tersimpan" ? rawTab : "untuk-kamu";

  const bawaan: Olahan[] = OLAHAN.map((item) => ({
    ...item,
    sumber: "bawaan",
  }));

  let items: Olahan[] = [];
  if (activeTab === "mengikuti") {
    items = currentUser ? await getFeed("mengikuti") : [];
  } else if (activeTab === "tersimpan") {
    items = currentUser ? await getFeed("tersimpan") : [];
  } else {
    const komunitas = await getFeed("untuk_kamu");
    items = mergeUntukKamu(komunitas, bawaan);
  }

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <KatalogClient
        items={items}
        activeTab={activeTab}
        isLoggedIn={Boolean(currentUser)}
      />
    </div>
  );
}
