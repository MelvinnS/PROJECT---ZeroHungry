"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Clock } from "lucide-react";
import { GlassModal } from "@/components/ui/GlassModal";
import { GlassButton } from "@/components/ui/GlassButton";
import { demoAuthAdapter } from "@/lib/auth/demo-adapter";

const IDLE_LIMIT_MS = 30 * 60 * 1000; // 30 menit
const WARNING_BEFORE_MS = 2 * 60 * 1000; // Peringatan 2 menit sebelum timeout

export function IdleSessionWatcher() {
  const router = useRouter();
  const lastActiveRef = useRef<number>(0);
  const [warningOpen, setWarningOpen] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(120);

  useEffect(() => {
    lastActiveRef.current = Date.now();
    const markActivity = () => {
      if (!warningOpen) {
        lastActiveRef.current = Date.now();
      }
    };

    const events = ["pointerdown", "keydown", "scroll"] as const;
    events.forEach((ev) =>
      window.addEventListener(ev, markActivity, { passive: true })
    );

    const timer = window.setInterval(() => {
      const elapsed = Date.now() - lastActiveRef.current;
      const remaining = IDLE_LIMIT_MS - elapsed;
      if (remaining <= 0) {
        setWarningOpen(false);
        void demoAuthAdapter.keluar().then(() => {
          router.push("/admin/masuk?alasan=idle");
        });
        return;
      }
      if (remaining <= WARNING_BEFORE_MS) {
        setWarningOpen(true);
        setSecondsLeft(Math.max(1, Math.ceil(remaining / 1000)));
      }
    }, 10_000);

    return () => {
      events.forEach((ev) => window.removeEventListener(ev, markActivity));
      window.clearInterval(timer);
    };
  }, [warningOpen, router]);

  return (
    <GlassModal
      isOpen={warningOpen}
      onClose={() => undefined}
      maxWidthClass="max-w-sm"
      title="Sesi Idle Hampir Berakhir"
      description={`Tidak ada aktivitas terdeteksi. Sesi admin akan berakhir otomatis dalam ${secondsLeft} detik.`}
    >
      <div className="space-y-3">
        <div className="flex items-center gap-2 rounded-[10px] bg-[var(--bg-soft)] p-3 text-[12px] text-[var(--text-2)]">
          <Clock className="h-4 w-4 text-[#D97706] shrink-0" aria-hidden="true" />
          <span>
            Timeout sesi idle ditetapkan 30 menit untuk menjaga keamanan panel
            admin.
          </span>
        </div>
        <div className="flex justify-end gap-2">
          <GlassButton
            variant="outline"
            onClick={async () => {
              setWarningOpen(false);
              await demoAuthAdapter.keluar();
              router.push("/admin/masuk");
            }}
            className="h-[34px] px-3 text-[12px]"
          >
            Keluar
          </GlassButton>
          <GlassButton
            variant="primary"
            onClick={async () => {
              lastActiveRef.current = Date.now();
              setWarningOpen(false);
              await demoAuthAdapter.perpanjangSesi();
            }}
            className="h-[34px] px-4 text-[12px]"
          >
            Perpanjang Sesi
          </GlassButton>
        </div>
      </div>
    </GlassModal>
  );
}
