"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Award, Eye, Flame, Leaf, Plus, ShieldCheck, Trophy } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { GlassButton } from "@/components/ui/GlassButton";
import { GlassModal } from "@/components/ui/GlassModal";
import {
  FilterBar,
  FormField,
  MetricCard,
  SectionCard,
  SemanticBadge,
} from "@/components/ui/AdminSystem";
import { createLocalStorageAdapter } from "@/lib/data/local-adapter";
import { useAdminStore } from "@/lib/admin-store";
import { useToast } from "@/components/ui/ToastProvider";
import { formatNumberID } from "@/lib/format";

interface ChallengeItem {
  id: string;
  title: string;
  targetKg: number;
  period: string;
  reward: string;
  participants: number;
  status: "Aktif" | "Terjadwal" | "Selesai";
}

interface BadgeItem {
  id: string;
  name: string;
  criteria: string;
  color: string;
  awardedCount: number;
}

const INITIAL_CHALLENGES: ChallengeItem[] = [
  {
    id: "chg-1",
    title: "Pekan Nol Limbah Sayur Pasar",
    targetKg: 500,
    period: "1–14 Des 2026",
    reward: "Lencana Pelopor Hijau + 250 Poin",
    participants: 342,
    status: "Aktif",
  },
  {
    id: "chg-2",
    title: "Kreasi Roti Sisa Bakery Nusantara",
    targetKg: 300,
    period: "15–30 Des 2026",
    reward: "Lencana Koki Sirkular + 200 Poin",
    participants: 189,
    status: "Terjadwal",
  },
  {
    id: "chg-3",
    title: "Tantangan Dapur Komunitas Q4",
    targetKg: 1200,
    period: "1–30 Nov 2026",
    reward: "Piagam SDG 12.3 + 500 Poin",
    participants: 618,
    status: "Selesai",
  },
];

const INITIAL_BADGES: BadgeItem[] = [
  { id: "bdg-1", name: "Pelopor ZeroWaste", criteria: "Selamatkan minimal 25 kg bahan surplus", color: "#1E6B43", awardedCount: 412 },
  { id: "bdg-2", name: "Koki Sirkular", criteria: "Terbitkan minimal 5 resep olahan terverifikasi", color: "#0284C7", awardedCount: 238 },
  { id: "bdg-3", name: "Mitra Higienis", criteria: "Skor kepatuhan SOP >= 90% selama 3 bulan", color: "#D97706", awardedCount: 94 },
  { id: "bdg-4", name: "Duta Pangan Daerah", criteria: "Kontribusi olahan khas dari 3+ kabupaten/kota", color: "#7C3AED", awardedCount: 61 },
];

const LEADERBOARD_SEED = [
  { rank: 1, name: "Dapur Berkah Surabaya", province: "Jawa Timur", savedKg: 428, points: 2450 },
  { rank: 2, name: "Komunitas Pangan Bandung", province: "Jawa Barat", savedKg: 386, points: 2180 },
  { rank: 3, name: "Bakery Sinar Pagi", province: "DKI Jakarta", savedKg: 312, points: 1920 },
  { rank: 4, name: "Relawan Lestari Denpasar", province: "Bali", savedKg: 274, points: 1680 },
  { rank: 5, name: "Katering Amanah Makassar", province: "Sulawesi Selatan", savedKg: 239, points: 1510 },
];

const challengesAdapter = createLocalStorageAdapter<ChallengeItem>(
  "food-rescue-challenges-v1",
  INITIAL_CHALLENGES
);
const badgesAdapter = createLocalStorageAdapter<BadgeItem>(
  "food-rescue-badges-v1",
  INITIAL_BADGES
);

export default function AdminGamificationPage() {
  const { showToast } = useToast();
  const { addAuditLog } = useAdminStore();

  const [tab, setTab] = useState<"tantangan" | "lencana" | "peringkat">("tantangan");
  const [challenges, setChallenges] = useState<ChallengeItem[]>(INITIAL_CHALLENGES);
  const [badges, setBadges] = useState<BadgeItem[]>(INITIAL_BADGES);
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [badgeModalOpen, setBadgeModalOpen] = useState(false);
  const [previewItem, setPreviewItem] = useState<ChallengeItem | null>(null);

  // Form Tantangan
  const [title, setTitle] = useState("");
  const [targetKg, setTargetKg] = useState("250");
  const [period, setPeriod] = useState("1–15 Jan 2027");
  const [reward, setReward] = useState("Lencana Sahabat Pangan + 200 Poin");

  // Form Lencana
  const [badgeName, setBadgeName] = useState("");
  const [badgeCriteria, setBadgeCriteria] = useState("");
  const [badgeColor, setBadgeColor] = useState("#1E6B43");

  useEffect(() => {
    let active = true;
    Promise.all([challengesAdapter.list(), badgesAdapter.list()]).then(
      ([cList, bList]) => {
        if (!active) return;
        setChallenges(cList);
        setBadges(bList);
      }
    );
    return () => {
      active = false;
    };
  }, []);

  const filteredChallenges = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return challenges;
    return challenges.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.reward.toLowerCase().includes(q) ||
        c.status.toLowerCase().includes(q)
    );
  }, [challenges, search]);

  const handleCreateChallenge = (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 4) {
      showToast({ message: "Judul tantangan minimal 4 karakter.", tone: "warning" });
      return;
    }
    const created: ChallengeItem = {
      id: `chg-${Date.now()}`,
      title: title.trim(),
      targetKg: Math.max(10, Number(targetKg) || 100),
      period: period.trim() || "Periode Aktif",
      reward: reward.trim() || "150 Poin",
      participants: 0,
      status: "Aktif",
    };
    const next = [created, ...challenges];
    setChallenges(next);
    void challengesAdapter.save(next);
    addAuditLog("Membuat tantangan baru", created.title, "system");
    setCreateOpen(false);
    setTitle("");
    showToast({ message: `Tantangan "${created.title}" diterbitkan.`, tone: "success" });
  };

  const handleCreateBadge = (e: React.FormEvent) => {
    e.preventDefault();
    if (badgeName.trim().length < 3 || badgeCriteria.trim().length < 5) {
      showToast({ message: "Lengkapi nama dan kriteria lencana.", tone: "warning" });
      return;
    }
    const created: BadgeItem = {
      id: `bdg-${Date.now()}`,
      name: badgeName.trim(),
      criteria: badgeCriteria.trim(),
      color: badgeColor,
      awardedCount: 0,
    };
    const next = [created, ...badges];
    setBadges(next);
    void badgesAdapter.save(next);
    addAuditLog("Menambah lencana baru", created.name, "system");
    setBadgeModalOpen(false);
    setBadgeName("");
    setBadgeCriteria("");
    showToast({ message: `Lencana "${created.name}" disimpan.`, tone: "success" });
  };

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumb="Dasbor › Tantangan & Lencana"
        sdgBadge="Gamifikasi Komunitas • Data contoh"
        title="Tantangan & Lencana Komunitas"
        description="Kelola tantangan penyelamatan pangan, kriteria lencana kontributor, dan papan peringkat nasional."
        rightSlot={
          <>
            <GlassButton
              variant="outline"
              onClick={() => setBadgeModalOpen(true)}
              className="h-[34px] px-3 text-[12.5px]"
            >
              <Award className="h-3.5 w-3.5" />
              Tambah Lencana
            </GlassButton>
            <GlassButton
              variant="primary"
              onClick={() => setCreateOpen(true)}
              className="h-[34px] px-3.5 text-[12.5px]"
            >
              <Plus className="h-3.5 w-3.5" />
              Buat Tantangan
            </GlassButton>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <MetricCard
          label="Tantangan Aktif"
          value={String(challenges.filter((c) => c.status === "Aktif").length)}
          unit="program"
          periodLabel="Periode berjalan"
          tooltip="Jumlah program tantangan komunitas yang sedang berlangsung (Data contoh)."
        />
        <MetricCard
          label="Total Peserta"
          value={formatNumberID(challenges.reduce((s, c) => s + c.participants, 0))}
          unit="akun"
          trend="+18,4%"
          periodLabel="vs 30 hari lalu"
          tooltip="Akumulasi relawan dan mitra yang bergabung dalam tantangan (Data contoh)."
        />
        <MetricCard
          label="Lencana Tersedia"
          value={String(badges.length)}
          unit="jenis"
          periodLabel="Aktif otomatis"
          tooltip="Jumlah jenis lencana penghargaan dengan kriteria terukur."
          tone="info"
        />
        <MetricCard
          label="Target Penyelamatan"
          value={formatNumberID(challenges.reduce((s, c) => s + c.targetKg, 0))}
          unit="kg"
          periodLabel="Total seluruh tantangan"
          tooltip="Akumulasi target penyelamatan pangan dari seluruh tantangan aktif & terjadwal."
        />
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {(
          [
            { id: "tantangan", label: `Tantangan (${challenges.length})` },
            { id: "lencana", label: `Kelola Lencana (${badges.length})` },
            { id: "peringkat", label: "Papan Peringkat" },
          ] as const
        ).map((t) => (
          <GlassButton
            key={t.id}
            variant={tab === t.id ? "primary" : "outline"}
            onClick={() => setTab(t.id)}
            className="h-[32px] px-3.5 text-[12px]"
          >
            {t.label}
          </GlassButton>
        ))}
      </div>

      {tab === "tantangan" ? (
        <div className="space-y-3">
          <FilterBar
            search={search}
            onSearchChange={setSearch}
            searchPlaceholder="Cari judul tantangan, hadiah, atau status..."
            onReset={() => setSearch("")}
          />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredChallenges.map((c) => (
              <SectionCard
                key={c.id}
                title={c.title}
                description={`Periode: ${c.period}`}
                rightSlot={
                  <SemanticBadge
                    tone={
                      c.status === "Aktif"
                        ? "success"
                        : c.status === "Terjadwal"
                        ? "info"
                        : "neutral"
                    }
                  >
                    {c.status}
                  </SemanticBadge>
                }
              >
                <div className="space-y-1.5 text-[12px] text-[var(--text-2)]">
                  <p className="flex items-center gap-1.5">
                    <Leaf className="h-3.5 w-3.5 text-[#1E6B43]" />
                    Target: <strong className="text-ink tabular-nums">{formatNumberID(c.targetKg)} kg</strong>
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Trophy className="h-3.5 w-3.5 text-[#D97706]" />
                    Hadiah: <span className="text-ink">{c.reward}</span>
                  </p>
                  <p className="text-[11px] text-muted tabular-nums">
                    {formatNumberID(c.participants)} peserta bergabung (Data contoh)
                  </p>
                </div>
                <div className="flex items-center justify-between gap-2 pt-1">
                  <GlassButton
                    variant="outline"
                    onClick={() => setPreviewItem(c)}
                    className="h-[28px] px-2.5 text-[11px]"
                  >
                    <Eye className="h-3 w-3" />
                    Pratinjau Pengguna
                  </GlassButton>
                  <button
                    type="button"
                    onClick={() => {
                      const nextStatus: ChallengeItem["status"] =
                        c.status === "Aktif" ? "Selesai" : "Aktif";
                      const next = challenges.map((item) =>
                        item.id === c.id ? { ...item, status: nextStatus } : item
                      );
                      setChallenges(next);
                      void challengesAdapter.save(next);
                      showToast({
                        message: `Status "${c.title}" diubah ke ${nextStatus}.`,
                        tone: "info",
                      });
                    }}
                    className="text-[11.5px] font-semibold text-[#1E6B43] hover:underline cursor-pointer"
                  >
                    {c.status === "Aktif" ? "Selesaikan" : "Aktifkan"}
                  </button>
                </div>
              </SectionCard>
            ))}
          </div>
        </div>
      ) : tab === "lencana" ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {badges.map((b) => (
            <SectionCard key={b.id}>
              <div className="flex items-center gap-2.5">
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white"
                  style={{ backgroundColor: b.color }}
                >
                  <ShieldCheck className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-[13px] font-bold text-ink truncate">{b.name}</p>
                  <p className="text-[11px] text-muted tabular-nums">
                    {formatNumberID(b.awardedCount)} penerima
                  </p>
                </div>
              </div>
              <p className="text-[12px] text-[var(--text-2)]">{b.criteria}</p>
            </SectionCard>
          ))}
        </div>
      ) : (
        <SectionCard
          title="Papan Peringkat Penyelamat Pangan"
          description="Peringkat komunitas berdasarkan total kg pangan diselamatkan (Data contoh)"
        >
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[12.5px]">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--bg-soft)] text-[11px] text-muted">
                  <th className="py-2 px-3">Peringkat</th>
                  <th className="py-2 px-3">Komunitas / Mitra</th>
                  <th className="py-2 px-3">Provinsi</th>
                  <th className="py-2 px-3 text-right">Diselamatkan</th>
                  <th className="py-2 px-3 text-right">Poin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {LEADERBOARD_SEED.map((row) => (
                  <tr key={row.rank} className="hover:bg-[var(--bg-soft)]/60">
                    <td className="py-2.5 px-3 font-bold text-[#1E6B43] tabular-nums">
                      #{row.rank}
                    </td>
                    <td className="py-2.5 px-3 font-semibold text-ink">{row.name}</td>
                    <td className="py-2.5 px-3 text-muted">{row.province}</td>
                    <td className="py-2.5 px-3 text-right font-semibold text-ink tabular-nums">
                      {formatNumberID(row.savedKg)} kg
                    </td>
                    <td className="py-2.5 px-3 text-right font-bold text-[#1E6B43] tabular-nums">
                      {formatNumberID(row.points)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>
      )}

      {/* Modal Buat Tantangan */}
      <GlassModal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        maxWidthClass="max-w-md"
        title="Buat Tantangan Baru"
        description="Tantangan tersimpan di peramban (Mode demo)."
      >
        <form onSubmit={handleCreateChallenge} className="space-y-3">
          <FormField label="Judul Tantangan" required>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Gerakan Olah Nasi Sisa Nusantara"
              className="h-[34px] w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] px-3 text-[12.5px] text-ink"
            />
          </FormField>
          <div className="grid grid-cols-2 gap-2.5">
            <FormField label="Target (kg)" required>
              <input
                type="number"
                min={10}
                value={targetKg}
                onChange={(e) => setTargetKg(e.target.value)}
                className="h-[34px] w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] px-3 text-[12.5px] text-ink tabular-nums"
              />
            </FormField>
            <FormField label="Periode" required>
              <input
                type="text"
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                className="h-[34px] w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] px-3 text-[12.5px] text-ink"
              />
            </FormField>
          </div>
          <FormField label="Hadiah / Insentif" required>
            <input
              type="text"
              value={reward}
              onChange={(e) => setReward(e.target.value)}
              className="h-[34px] w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] px-3 text-[12.5px] text-ink"
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-1">
            <GlassButton type="button" variant="outline" onClick={() => setCreateOpen(false)} className="h-[34px] px-3.5 text-[12px]">
              Batal
            </GlassButton>
            <GlassButton type="submit" variant="primary" className="h-[34px] px-4 text-[12px]">
              Terbitkan Tantangan
            </GlassButton>
          </div>
        </form>
      </GlassModal>

      {/* Modal Tambah Lencana */}
      <GlassModal
        isOpen={badgeModalOpen}
        onClose={() => setBadgeModalOpen(false)}
        maxWidthClass="max-w-md"
        title="Tambah Lencana Baru"
      >
        <form onSubmit={handleCreateBadge} className="space-y-3">
          <FormField label="Nama Lencana" required>
            <input
              type="text"
              required
              value={badgeName}
              onChange={(e) => setBadgeName(e.target.value)}
              placeholder="Contoh: Penjaga Dapur Hijau"
              className="h-[34px] w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] px-3 text-[12.5px] text-ink"
            />
          </FormField>
          <FormField label="Kriteria Pencapaian" required>
            <input
              type="text"
              required
              value={badgeCriteria}
              onChange={(e) => setBadgeCriteria(e.target.value)}
              placeholder="Contoh: Selamatkan minimal 10 kg bahan surplus dalam 1 bulan"
              className="h-[34px] w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] px-3 text-[12.5px] text-ink"
            />
          </FormField>
          <FormField label="Warna Lencana">
            <div className="flex gap-2">
              {["#1E6B43", "#0284C7", "#D97706", "#7C3AED", "#DC2626"].map((clr) => (
                <button
                  key={clr}
                  type="button"
                  onClick={() => setBadgeColor(clr)}
                  aria-label={`Pilih warna ${clr}`}
                  className={`h-6 w-6 rounded-full cursor-pointer ${badgeColor === clr ? "ring-2 ring-offset-2 ring-[#1E6B43]" : ""}`}
                  style={{ backgroundColor: clr }}
                />
              ))}
            </div>
          </FormField>
          <div className="flex justify-end gap-2 pt-1">
            <GlassButton type="button" variant="outline" onClick={() => setBadgeModalOpen(false)} className="h-[34px] px-3.5 text-[12px]">
              Batal
            </GlassButton>
            <GlassButton type="submit" variant="primary" className="h-[34px] px-4 text-[12px]">
              Simpan Lencana
            </GlassButton>
          </div>
        </form>
      </GlassModal>

      {/* Modal Pratinjau Sisi Pengguna */}
      <GlassModal
        isOpen={Boolean(previewItem)}
        onClose={() => setPreviewItem(null)}
        maxWidthClass="max-w-sm"
        title="Pratinjau Kartu Tantangan (Pengguna)"
      >
        {previewItem ? (
          <div className="rounded-[14px] border border-[#1E6B43]/30 bg-[var(--mint-50)] p-4 space-y-2.5 text-[12.5px]">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#1E6B43] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                <Flame className="h-3 w-3" />
                Tantangan Komunitas
              </span>
              <span className="text-[11px] text-muted">{previewItem.period}</span>
            </div>
            <h3 className="text-[16px] font-bold text-ink">{previewItem.title}</h3>
            <p className="text-[12px] text-[var(--text-2)]">
              Target bersama: <strong>{formatNumberID(previewItem.targetKg)} kg</strong> pangan terselamatkan.
            </p>
            <p className="text-[12px] font-semibold text-[#1E6B43]">
              Hadiah: {previewItem.reward}
            </p>
            <div className="pt-1">
              <span className="inline-flex h-[34px] w-full items-center justify-center rounded-[10px] bg-[#1E6B43] text-[12px] font-semibold text-white">
                Ikuti Tantangan Sekarang
              </span>
            </div>
          </div>
        ) : null}
      </GlassModal>
    </div>
  );
}
