"use client";

import React, { useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { UserPlus, UserCheck } from "lucide-react";
import { toggleFollow } from "@/lib/interaksi";

interface FollowButtonProps {
  userId: string;
  currentUserId: string | null;
  awalMengikuti?: boolean;
  awalJumlah: number;
}

export const FollowButton: React.FC<FollowButtonProps> = ({
  userId,
  currentUserId,
  awalMengikuti = false,
  awalJumlah,
}) => {
  const router = useRouter();
  const pathname = usePathname();

  const [mengikuti, setMengikuti] = useState(awalMengikuti);
  const [jumlah, setJumlah] = useState(awalJumlah);
  const [pending, setPending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (currentUserId && currentUserId === userId) {
    return (
      <span className="text-xs sm:text-sm font-semibold text-[#6B6B6B]">
        {jumlah} pengikut
      </span>
    );
  }

  const redirectLogin = () => {
    router.push(`/masuk?next=${encodeURIComponent(pathname || "/katalog")}`);
  };

  const handleToggle = async () => {
    if (pending) return;
    if (!currentUserId) {
      redirectLogin();
      return;
    }

    setErrorMsg(null);
    const prevAktif = mengikuti;
    const prevJumlah = jumlah;
    const nextAktif = !prevAktif;

    setMengikuti(nextAktif);
    setJumlah(Math.max(0, prevJumlah + (nextAktif ? 1 : -1)));
    setPending(true);

    const res = await toggleFollow(userId);
    setPending(false);

    if (!res.ok) {
      setMengikuti(prevAktif);
      setJumlah(prevJumlah);
      if (res.kode === "login") {
        redirectLogin();
      } else {
        setErrorMsg("Gagal, coba lagi.");
      }
      return;
    }

    setMengikuti(res.aktif);
    setJumlah(res.jumlah);
  };

  return (
    <div className="flex flex-col items-start sm:items-end gap-1">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-xs sm:text-sm font-semibold text-[#6B6B6B]">
          {jumlah} pengikut
        </span>
        <button
          type="button"
          onClick={handleToggle}
          disabled={pending}
          aria-pressed={mengikuti}
          className={`inline-flex items-center gap-1.5 min-h-[44px] px-5 py-2 rounded-full text-xs sm:text-sm font-bold border transition-colors cursor-pointer disabled:opacity-60 ${
            mengikuti
              ? "bg-[#1B6B3A] border-[#1B6B3A] text-white"
              : "bg-white border-[#0F4D2E] text-[#0F4D2E] hover:bg-[#F6F7F6]"
          }`}
        >
          {mengikuti ? (
            <UserCheck className="w-4 h-4" aria-hidden="true" />
          ) : (
            <UserPlus className="w-4 h-4" aria-hidden="true" />
          )}
          <span>{mengikuti ? "Mengikuti" : "Ikuti"}</span>
        </button>
      </div>
      {errorMsg && (
        <p
          role="status"
          aria-live="polite"
          className="text-xs font-semibold text-[#111111]"
        >
          {errorMsg}
        </p>
      )}
    </div>
  );
};
