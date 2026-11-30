"use client";

import React, {
  useState,
  useEffect,
  useRef,
  useMemo,
  useCallback,
} from "react";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { FoodImage } from "@/components/ui/FoodImage";

/* ─── Tipe & data pin ─────────────────────────────────────────── */
interface Pin {
  daerah: string;
  olahan: string;
  bahan: string;
  slug: string;
  gambar: string;
  deskripsi: string;
  x: number; // 0-1000 dalam viewBox
  y: number; // 0-420 dalam viewBox
}

const PINS: Pin[] = [
  {
    daerah: "Jawa Timur",
    olahan: "Mendol Tempe Gurih Daun",
    bahan: "Tempe semangit",
    slug: "mendol-tempe-gurih-daun",
    gambar: "/images/katalog/mendol-tempe-pedas-gurih.jpg",
    deskripsi:
      "Lauk tradisional khas Jawa Timur dari tempe yang mulai semangit, beraroma daun jeruk dan kencur.",
    x: 580,
    y: 295,
  },
  {
    daerah: "Sumatera Barat",
    olahan: "Tepung Singkong Gurih",
    bahan: "Singkong sisa panen",
    slug: "tepung-singkong-gurih",
    gambar: "/images/katalog/tepung-singkong-serbaguna.jpg",
    deskripsi:
      "Tepung singkong berbumbu dari sisa panen, siap pakai untuk aneka baluran gorengan renyah.",
    x: 195,
    y: 250,
  },
  {
    daerah: "Kalimantan Tengah",
    olahan: "Keripik Kulit Pisang Krispi",
    bahan: "Kulit pisang sisa",
    slug: "keripik-kulit-pisang-krispi",
    gambar: "/images/katalog/keripik-kulit-pisang-krispi.jpg",
    deskripsi:
      "Camilan zero-waste inovatif dari kulit pisang kepok bersih yang direbus dan digoreng renyah.",
    x: 580,
    y: 220,
  },
  {
    daerah: "Sulawesi Selatan",
    olahan: "Nugget Batang Bayam & Tempe",
    bahan: "Batang bayam dan tempe sisa",
    slug: "nugget-batang-bayam-tempe",
    gambar: "/images/katalog/nugget-batang-bayam-tempe.jpg",
    deskripsi:
      "Pemanfaatan batang bayam yang kerap terbuang, dicincang bersama tempe gurih bergizi.",
    x: 710,
    y: 255,
  },
  {
    daerah: "Jawa Barat",
    olahan: "Keripik Singkong Renyah",
    bahan: "Singkong sisa panen",
    slug: "keripik-singkong-renyah",
    gambar: "/images/katalog/keripik-singkong-renyah.jpg",
    deskripsi:
      "Olahan renyah gurih dari singkong sisa panen atau dapur yang mudah dibuat dan tahan lama.",
    x: 525,
    y: 290,
  },
];

/* ─── Poligon pulau (koordinat kasar dalam viewBox 1000x420) ─── */
type Polygon = [number, number][];

const PULAU_POLYGONS: Polygon[] = [
  // Sumatera
  [
    [80, 120], [120, 90], [170, 70], [220, 80], [260, 100],
    [280, 140], [290, 180], [270, 220], [240, 260], [200, 290],
    [160, 300], [130, 280], [100, 250], [75, 210], [70, 170],
  ],
  // Jawa
  [
    [420, 285], [460, 275], [520, 270], [580, 265], [620, 268],
    [650, 275], [680, 280], [700, 290], [680, 305], [630, 315],
    [570, 320], [510, 318], [460, 312], [425, 302],
  ],
  // Kalimantan
  [
    [430, 150], [480, 125], [540, 115], [600, 118], [640, 130],
    [670, 155], [680, 190], [670, 220], [650, 240], [620, 250],
    [580, 255], [540, 250], [505, 240], [480, 225], [455, 205],
    [435, 185], [425, 165],
  ],
  // Sulawesi (kasar)
  [
    [690, 165], [720, 145], [745, 155], [755, 175], [748, 200],
    [735, 215], [718, 220], [705, 210], [692, 195], [688, 178],
  ],
  // Sulawesi lengan bawah
  [
    [718, 220], [730, 240], [740, 265], [730, 285], [715, 290],
    [705, 278], [700, 260], [705, 240],
  ],
  // Bali-Nusa Tenggara
  [
    [650, 315], [668, 310], [690, 312], [710, 318], [730, 322],
    [720, 332], [698, 335], [672, 332], [655, 326],
  ],
  // Maluku (kumpulan kecil)
  [
    [800, 190], [820, 180], [835, 190], [830, 210], [815, 215], [800, 205],
  ],
  // Papua (besar)
  [
    [840, 170], [890, 150], [940, 145], [980, 160], [990, 195],
    [980, 230], [960, 258], [930, 272], [900, 275], [865, 265],
    [840, 245], [825, 220], [830, 195],
  ],
];

/* ── Point-in-polygon (ray casting) ──────────────────────────── */
function pointInPolygon(px: number, py: number, poly: Polygon): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1];
    const xj = poly[j][0], yj = poly[j][1];
    if (
      yi > py !== yj > py &&
      px < ((xj - xi) * (py - yi)) / (yj - yi) + xi
    ) {
      inside = !inside;
    }
  }
  return inside;
}

/* ── Hitung titik peta ────────────────────────────────────────── */
function buildDots(step = 14): { x: number; y: number; poly: number }[] {
  const dots: { x: number; y: number; poly: number }[] = [];
  for (let y = 10; y < 420; y += step) {
    for (let x = 10; x < 1000; x += step) {
      for (let p = 0; p < PULAU_POLYGONS.length; p++) {
        if (pointInPolygon(x, y, PULAU_POLYGONS[p])) {
          dots.push({ x, y, poly: p });
          break;
        }
      }
    }
  }
  return dots;
}

/* ─── SVG Peta ────────────────────────────────────────────────── */
interface MapSvgProps {
  activeIdx: number;
  onPinClick: (i: number) => void;
  scrollProgress: number; // 0-1 dipakai hanya desktop
}

const MapSvg: React.FC<MapSvgProps> = ({ activeIdx, onPinClick }) => {
  const dots = useMemo(() => buildDots(14), []);

  return (
    <svg
      viewBox="0 0 1000 420"
      xmlns="http://www.w3.org/2000/svg"
      className="w-full h-full"
      aria-label="Peta kepulauan Indonesia"
      role="img"
    >
      {/* Titik-titik pulau */}
      {dots.map((d, i) => (
        <circle
          key={i}
          cx={d.x}
          cy={d.y}
          r={3}
          fill="#1B6B3A"
          opacity={0.18}
        />
      ))}

      {/* Pin lokasi */}
      {PINS.map((pin, i) => {
        const isActive = i === activeIdx;
        const size = isActive ? 22 : 14;
        return (
          <g key={pin.slug} transform={`translate(${pin.x},${pin.y})`}>
            {/* Garis bawah pin */}
            <line
              x1={0}
              y1={-size}
              x2={0}
              y2={-size - 10}
              stroke={isActive ? "#1B6B3A" : "#6B6B6B"}
              strokeWidth={isActive ? 2.5 : 1.5}
            />
            {/* Lingkaran foto */}
            <circle
              cx={0}
              cy={-size - 10 - size}
              r={size}
              fill="white"
              stroke={isActive ? "#1B6B3A" : "#ccc"}
              strokeWidth={isActive ? 3 : 1.5}
              style={{
                filter: isActive
                  ? "drop-shadow(0 4px 12px rgba(27,107,58,0.35))"
                  : "none",
                transition: "all 0.4s ease",
              }}
            />
            {/* Ikon di dalam lingkaran */}
            <text
              x={0}
              y={-size - 10 - size + 5}
              textAnchor="middle"
              fontSize={isActive ? 14 : 9}
              fill={isActive ? "#1B6B3A" : "#888"}
              style={{ fontFamily: "sans-serif", userSelect: "none" }}
            >
              🍽
            </text>
            {/* Tombol klik */}
            <circle
              cx={0}
              cy={-size - 10 - size}
              r={size + 4}
              fill="transparent"
              style={{ cursor: "pointer" }}
              onClick={() => onPinClick(i)}
              role="button"
              aria-label={`Pin ${pin.daerah}: ${pin.olahan}`}
              aria-pressed={isActive}
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") onPinClick(i);
              }}
            />
          </g>
        );
      })}
    </svg>
  );
};

/* ─── Kartu Konten Aktif ──────────────────────────────────────── */
interface KontenKartuProps {
  pin: Pin;
}

const KontenKartu: React.FC<KontenKartuProps> = ({ pin }) => (
  <div className="flex flex-col gap-4 animate-fade-in">
    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#1B6B3A]">
      📍 {pin.daerah}
    </div>
    <div>
      <h3 className="text-xl sm:text-2xl font-extrabold text-[#111111] mb-1">
        {pin.olahan}
      </h3>
      <div className="text-sm text-[#6B6B6B] mb-1">
        Bahan utama:{" "}
        <span className="font-semibold text-[#111]">{pin.bahan}</span>
      </div>
      <p className="text-sm text-[#6B6B6B] leading-relaxed">{pin.deskripsi}</p>
    </div>

    {/* Gambar olahan */}
    <div className="relative w-full aspect-[3/2] rounded-2xl overflow-hidden bg-[#133E2B]">
      <FoodImage
        key={pin.slug}
        src={pin.gambar}
        alt={pin.olahan}
        sizes="(max-width:768px) 100vw, 400px"
      />
    </div>

    <Link
      href={`/katalog/${pin.slug}`}
      className="inline-flex items-center gap-2 bg-[#1B6B3A] hover:bg-[#0F4D2E] text-white font-bold text-sm px-5 py-3 rounded-full transition-all min-h-[44px] self-start"
    >
      Lihat Resep
      <ArrowRight className="w-4 h-4" />
    </Link>

    <p className="text-[10px] text-[#6B6B6B] italic">
      Contoh olahan dari bahan lokal tiap daerah.
    </p>
  </div>
);

/* ─── Komponen Utama ──────────────────────────────────────────── */
export const PetaIndonesia: React.FC = () => {
  const [activeIdx, setActiveIdx] = useState(0);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [isDesktop, setIsDesktop] = useState(
    () => typeof window !== "undefined" && window.innerWidth >= 768
  );
  const reduced =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wrapperRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);

  /* Deteksi perubahan ukuran layar */
  useEffect(() => {
    const onResize = () => setIsDesktop(window.innerWidth >= 768);
    window.addEventListener("resize", onResize, { passive: true });
    return () => window.removeEventListener("resize", onResize);
  }, []);

  /* Scroll-driven logic (hanya desktop, non-reduced) */
  const handleScroll = useCallback(() => {
    if (!isDesktop || reduced) return;
    if (rafRef.current) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      const wrapper = wrapperRef.current;
      if (!wrapper) return;
      const rect = wrapper.getBoundingClientRect();
      const totalHeight = wrapper.scrollHeight - window.innerHeight;
      if (totalHeight <= 0) return;
      const scrolled = -rect.top;
      const progress = Math.max(0, Math.min(1, scrolled / totalHeight));
      setScrollProgress(progress);
      const idx = Math.min(
        PINS.length - 1,
        Math.floor(progress * PINS.length)
      );
      setActiveIdx(idx);
    });
  }, [isDesktop, reduced]);

  useEffect(() => {
    if (!isDesktop || reduced) return;
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [handleScroll, isDesktop, reduced]);

  const goTo = (i: number) => setActiveIdx(i);
  const prev = () => setActiveIdx((p) => Math.max(0, p - 1));
  const next = () => setActiveIdx((p) => Math.min(PINS.length - 1, p + 1));

  const activePinData = PINS[activeIdx];

  /* ── Scale/translate peta berdasar progres ────────────────────── */
  const mapScale = 1 + scrollProgress * 0.08;
  const mapTranslateX = (scrollProgress - 0.5) * -20;

  return (
    <section
      aria-label="Peta olahan lokal Indonesia"
      className="py-6 sm:py-10"
    >
      <div className="max-w-6xl mx-auto px-5 sm:px-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div className="max-w-xl">
            <div className="text-xs font-bold uppercase tracking-widest text-[#1B6B3A] mb-2">
              Peta Olahan Lokal
            </div>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-[#111111] tracking-tight leading-tight">
              Dari Sabang Sampai Merauke, Setiap Dapur Punya Cerita.
            </h2>
            <p className="text-[#6B6B6B] mt-3 text-sm sm:text-base">
              Jelajahi olahan khas dari bahan sisa lokal, dari tempe, singkong,
              sampai pisang.
            </p>
            {/* Pil filter tampilan */}
            <div className="flex flex-wrap gap-2 mt-4 items-center">
              <span className="text-xs font-semibold text-[#111] bg-[#F6F7F6] border border-black/[0.08] px-3 py-1.5 rounded-full">
                Daerah: {activePinData.daerah}
              </span>
              <span className="text-xs font-semibold text-[#111] bg-[#F6F7F6] border border-black/[0.08] px-3 py-1.5 rounded-full">
                Bahan: {activePinData.bahan}
              </span>
              <Link
                href="/katalog"
                aria-label="Lihat semua katalog"
                className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#1B6B3A] text-white hover:bg-[#0F4D2E] transition-all shrink-0"
              >
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>

        {/* Body: Peta + Kartu */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-8 items-start">
          {/* Peta */}
          <div className="md:col-span-3 relative">
            {/* Wrapper sticky hanya di desktop */}
            <div
              ref={wrapperRef}
              className={isDesktop ? "sticky top-20" : ""}
            >
              <div
                className="relative w-full"
                style={{ aspectRatio: "1000/420" }}
              >
                {/* Background peta */}
                <div className="absolute inset-0 bg-[#F6F7F6] rounded-[24px] overflow-hidden">
                  <div
                    style={
                      !reduced
                        ? {
                            transform: `scale(${mapScale}) translateX(${mapTranslateX}px)`,
                            transformOrigin: "center center",
                            transition: "transform 0.3s ease-out",
                            width: "100%",
                            height: "100%",
                          }
                        : { width: "100%", height: "100%" }
                    }
                  >
                    <MapSvg
                      activeIdx={activeIdx}
                      onPinClick={goTo}
                      scrollProgress={scrollProgress}
                    />
                  </div>
                </div>
              </div>

              {/* Indikator titik progres */}
              <div className="flex justify-center gap-2 mt-4" role="tablist" aria-label="Pilih lokasi">
                {PINS.map((pin, i) => (
                  <button
                    key={i}
                    role="tab"
                    aria-selected={i === activeIdx}
                    aria-label={`Pilih ${pin.daerah}`}
                    onClick={() => goTo(i)}
                    className={`w-2.5 h-2.5 rounded-full transition-all min-h-[24px] min-w-[24px] flex items-center justify-center`}
                  >
                    <span
                      className={`block w-2 h-2 rounded-full transition-all ${
                        i === activeIdx
                          ? "bg-[#1B6B3A] scale-125"
                          : "bg-[#ccc] hover:bg-[#999]"
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Kartu konten */}
          <div className="md:col-span-2">
            {/* Navigasi mobile */}
            <div className="flex items-center justify-between mb-4 md:hidden">
              <button
                onClick={prev}
                disabled={activeIdx === 0}
                aria-label="Lokasi sebelumnya"
                className="w-10 h-10 rounded-full bg-[#F6F7F6] border border-black/[0.08] flex items-center justify-center disabled:opacity-30"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <span className="text-sm font-semibold text-[#111]">
                {activeIdx + 1} / {PINS.length}
              </span>
              <button
                onClick={next}
                disabled={activeIdx === PINS.length - 1}
                aria-label="Lokasi berikutnya"
                className="w-10 h-10 rounded-full bg-[#F6F7F6] border border-black/[0.08] flex items-center justify-center disabled:opacity-30"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            {/* Konten aktif */}
            <div aria-live="polite" aria-atomic="true">
              <KontenKartu pin={activePinData} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
