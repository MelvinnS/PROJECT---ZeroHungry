export type ModerationStatus =
  | "pending"
  | "revision"
  | "rejected"
  | "approved";

export type ModerationTab = "all" | "queue" | "guidelines";

export type ModerationSort =
  | "newest"
  | "oldest"
  | "surplus_desc"
  | "spoilage_priority";

export interface RecipeIngredientLine {
  name: string;
  amount: string;
  isMainSurplus?: boolean;
}

export interface RecipeModerationItem {
  id: string;
  code: string;
  title: string;
  categoryLabel: string;
  surplusCategory:
    | "Sayuran & Buah"
    | "Biji & Kulit"
    | "Roti & Tepung"
    | "Protein Nabati";
  authorName: string;
  authorInitials: string;
  authorLocation: string;
  authorVerified: boolean;
  authorApprovedCount: number;
  community: string;
  timeAgo: string;
  createdMinutesAgo: number;
  isNew?: boolean;
  status: ModerationStatus;
  photoUrl: string;
  surplusIngredient: string;
  surplusGrams: number;
  sanitationComplete: boolean;
  partnerVerified: boolean;
  needsPesticideCheck?: boolean;
  durationMinutes: number;
  savingsPercent: number;
  extraCostRp: number;
  difficulty: "Mudah" | "Sedang" | "Mahir";
  portionsLabel: string;
  surplusScore: string;
  spoilagePriority: number; // higher = faster spoilage
  ingredients: RecipeIngredientLine[];
  steps: string[];
  sanitationNote: string;
  curatorNote?: string;
}

export const CURATOR_QUICK_CHIPS = [
  "+ Tambahkan SOP Higienis",
  "+ Perjelas Takaran Bumbu",
  "+ Foto Kurang Jelas",
];

export const REJECTION_TEMPLATES = [
  "Foto tidak sesuai standar kelayakan visual",
  "Langkah sanitasi pangan belum lengkap",
  "Bahan berisiko alergi/basi tanpa catatan keamanan",
];

export const INITIAL_MODERATION_RECIPES: RecipeModerationItem[] = [
  {
    id: "mod-1",
    code: "#RSC-2025-089",
    title: "Keripik Biji Nangka Gurih Renyah",
    categoryLabel: "CAMILAN OLAHAN SURPLUS",
    surplusCategory: "Biji & Kulit",
    authorName: "Dewi Sartika",
    authorInitials: "DS",
    authorLocation: "Surabaya, Jawa Timur",
    authorVerified: true,
    authorApprovedCount: 14,
    community: "Dapur Komunitas Tegalsari",
    timeAgo: "2 jam lalu",
    createdMinutesAgo: 120,
    isNew: true,
    status: "pending",
    photoUrl: "/images/katalog/keripik-singkong-renyah.jpg",
    surplusIngredient: "Biji Nangka (400g)",
    surplusGrams: 400,
    sanitationComplete: true,
    partnerVerified: true,
    needsPesticideCheck: true,
    durationMinutes: 35,
    savingsPercent: 85,
    extraCostRp: 8000,
    difficulty: "Mudah",
    portionsLabel: "4 Toples",
    surplusScore: "Surplus Score: A (Tinggi)",
    spoilagePriority: 7,
    ingredients: [
      { name: "Biji nangka matang kupas", amount: "400 gram", isMainSurplus: true },
      { name: "Bawang putih halus", amount: "3 siung" },
      { name: "Garam laut & ketumbar", amount: "1 sdt" },
      { name: "Minyak goreng bersih", amount: "250 ml" },
    ],
    steps: [
      "Cuci bersih biji nangka dengan air mengalir, rebus 15 menit hingga kulit ari mudah terkelupas.",
      "Iris tipis seragam (±2 mm), rendam air garam dan bawang putih selama 10 menit.",
      "Tiriskan hingga kering, goreng dengan api sedang 160°C sampai kuning keemasan.",
    ],
    sanitationNote:
      "Pastikan biji nangka bebas bercak hitam atau bau fermentasi sebelum perebusan awal.",
  },
  {
    id: "mod-2",
    code: "#RSC-2025-090",
    title: "Gulai Kulit Semangka Bumbu Kuning",
    categoryLabel: "LAUK HARIAN SURPLUS",
    surplusCategory: "Biji & Kulit",
    authorName: "Chef Budi Santoso",
    authorInitials: "BS",
    authorLocation: "Bandung, Jawa Barat",
    authorVerified: true,
    authorApprovedCount: 22,
    community: "Komunitas ZeroWaste Jabar",
    timeAgo: "3 jam lalu",
    createdMinutesAgo: 180,
    isNew: true,
    status: "pending",
    photoUrl: "/images/katalog/nasi-bakar-aroma-daun.jpg",
    surplusIngredient: "Kulit Semangka (600g)",
    surplusGrams: 600,
    sanitationComplete: true,
    partnerVerified: true,
    needsPesticideCheck: true,
    durationMinutes: 30,
    savingsPercent: 90,
    extraCostRp: 10000,
    difficulty: "Mudah",
    portionsLabel: "5 Porsi",
    surplusScore: "Surplus Score: A (Tinggi)",
    spoilagePriority: 9,
    ingredients: [
      { name: "Bagian putih kulit semangka", amount: "600 gram", isMainSurplus: true },
      { name: "Santan encer segar", amount: "400 ml" },
      { name: "Kunyit, jahe, serai geprek", amount: "1 paket" },
    ],
    steps: [
      "Kupas lapisan hijau terluar kulit semangka hingga tersisa bagian putih bersih.",
      "Potong dadu 2 cm, cuci dengan larutan garam food-grade lalu bilas bersih.",
      "Tumis bumbu kuning hingga harum, masukkan santan dan masak 15 menit hingga empuk.",
    ],
    sanitationNote:
      "Wajib kupas tuntas kulit hijau luar untuk menghindari sisa lilin dan residu permukaan.",
  },
  {
    id: "mod-3",
    code: "#RSC-2025-091",
    title: "Nugget Batang Bayam & Tempe Semangit",
    categoryLabel: "LAUK PROTEIN HEMAT",
    surplusCategory: "Sayuran & Buah",
    authorName: "Rina Wulandari",
    authorInitials: "RW",
    authorLocation: "Yogyakarta, DIY",
    authorVerified: true,
    authorApprovedCount: 9,
    community: "Dapur Sehat Sleman",
    timeAgo: "4 jam lalu",
    createdMinutesAgo: 240,
    status: "pending",
    photoUrl: "/images/katalog/nugget-batang-bayam-tempe.jpg",
    surplusIngredient: "Batang Bayam (350g)",
    surplusGrams: 350,
    sanitationComplete: true,
    partnerVerified: false,
    durationMinutes: 40,
    savingsPercent: 78,
    extraCostRp: 12000,
    difficulty: "Sedang",
    portionsLabel: "18 Potong",
    surplusScore: "Surplus Score: A (Tinggi)",
    spoilagePriority: 10,
    ingredients: [
      { name: "Batang bayam muda cincang", amount: "350 gram", isMainSurplus: true },
      { name: "Tempe kukus halus", amount: "250 gram", isMainSurplus: true },
      { name: "Tepung panir & telur", amount: "120 gram" },
    ],
    steps: [
      "Blansir batang bayam 2 menit, peras airnya, lalu cincang halus.",
      "Campur dengan tempe kukus halus, bawang putih, dan bumbu kaldu.",
      "Kukus adonan 20 menit, potong, celup panir, dan goreng hingga matang.",
    ],
    sanitationNote:
      "Tempe semangit harus masih beraroma khas fermentasi, tidak berlendir atau berjamur hitam.",
  },
  {
    id: "mod-4",
    code: "#RSC-2025-092",
    title: "Puding Roti Tawar Apel Karamel",
    categoryLabel: "DESSERT PENYELAMATAN",
    surplusCategory: "Roti & Tepung",
    authorName: "Ahmad Fauzi",
    authorInitials: "AF",
    authorLocation: "Jakarta Selatan",
    authorVerified: true,
    authorApprovedCount: 17,
    community: "Bakery Rescue Jakarta",
    timeAgo: "5 jam lalu",
    createdMinutesAgo: 300,
    status: "pending",
    photoUrl: "/images/katalog/bolu-pisang-kukus.jpg",
    surplusIngredient: "Roti Tawar H-1 (500g)",
    surplusGrams: 500,
    sanitationComplete: true,
    partnerVerified: true,
    durationMinutes: 45,
    savingsPercent: 82,
    extraCostRp: 15000,
    difficulty: "Mudah",
    portionsLabel: "8 Loyang",
    surplusScore: "Surplus Score: A (Tinggi)",
    spoilagePriority: 8,
    ingredients: [
      { name: "Roti tawar mendekati kedaluwarsa", amount: "500 gram", isMainSurplus: true },
      { name: "Apel memar kupas bersih", amount: "2 buah", isMainSurplus: true },
      { name: "Susu cair & kayu manis", amount: "450 ml" },
    ],
    steps: [
      "Periksa roti bebas jamur, potong dadu, dan tata di loyang tahan panas.",
      "Potong apel memar setelah membuang bagian lunak, masak sebentar dengan gula palem.",
      "Tuang campuran susu-telur, panggang 175°C selama 25 menit.",
    ],
    sanitationNote:
      "Tolak roti bila ditemukan spora jamur hijau/putih pada salah satu lembar.",
  },
  {
    id: "mod-5",
    code: "#RSC-2025-093",
    title: "Bolu Pisang Kukus Kulit Cokelat",
    categoryLabel: "KUE BASAH HEMAT",
    surplusCategory: "Sayuran & Buah",
    authorName: "Sari Kusuma",
    authorInitials: "SK",
    authorLocation: "Semarang, Jawa Tengah",
    authorVerified: false,
    authorApprovedCount: 5,
    community: "Ibu Hebat Semarang",
    timeAgo: "6 jam lalu",
    createdMinutesAgo: 360,
    status: "pending",
    photoUrl: "/images/katalog/pisang-goreng-madu-krispi.jpg",
    surplusIngredient: "Pisang Matang (450g)",
    surplusGrams: 450,
    sanitationComplete: true,
    partnerVerified: false,
    durationMinutes: 35,
    savingsPercent: 80,
    extraCostRp: 11000,
    difficulty: "Mudah",
    portionsLabel: "10 Potong",
    surplusScore: "Surplus Score: B+ (Baik)",
    spoilagePriority: 8,
    ingredients: [
      { name: "Pisang matang berbintik cokelat", amount: "450 gram", isMainSurplus: true },
      { name: "Tepung terigu protein sedang", amount: "200 gram" },
      { name: "Minyak sayur", amount: "80 ml" },
    ],
    steps: [
      "Lumatkan pisang matang dengan garpu hingga lembut.",
      "Aduk rata bersama tepung, gula, soda kue, dan minyak sayur.",
      "Kukus dalam cetakan selama 25 menit dengan api sedang.",
    ],
    sanitationNote:
      "Gunakan pisang yang daging buahnya masih padat dan tidak berbau asam.",
  },
  {
    id: "mod-6",
    code: "#RSC-2025-094",
    title: "Kerupuk Gendar Nasi Sisa Semalam",
    categoryLabel: "CAMILAN TRADISIONAL",
    surplusCategory: "Roti & Tepung",
    authorName: "Hendra Wijaya",
    authorInitials: "HW",
    authorLocation: "Solo, Jawa Tengah",
    authorVerified: true,
    authorApprovedCount: 12,
    community: "Paguyuban Kuliner Solo",
    timeAgo: "8 jam lalu",
    createdMinutesAgo: 480,
    status: "pending",
    photoUrl: "/images/katalog/kerupuk-gendar-nasi.jpg",
    surplusIngredient: "Nasi Putih Sisa (700g)",
    surplusGrams: 700,
    sanitationComplete: true,
    partnerVerified: true,
    durationMinutes: 50,
    savingsPercent: 92,
    extraCostRp: 5000,
    difficulty: "Sedang",
    portionsLabel: "6 Toples",
    surplusScore: "Surplus Score: A (Tinggi)",
    spoilagePriority: 9,
    ingredients: [
      { name: "Nasi putih sisa higienis", amount: "700 gram", isMainSurplus: true },
      { name: "Tepung tapioka", amount: "100 gram" },
      { name: "Bawang putih & ketumbar", amount: "1 sdm" },
    ],
    steps: [
      "Kukus ulang nasi sisa 10 menit agar steril, lalu tumbuk selagi hangat.",
      "Campur tapioka dan bumbu halus, pipihkan tipis dan jemur hingga kering.",
      "Goreng dalam minyak panas hingga mengembang renyah.",
    ],
    sanitationNote:
      "Nasi sisa wajib disimpan di kulkas <24 jam dan tidak berlendir sebelum dikukus ulang.",
  },
  {
    id: "mod-7",
    code: "#RSC-2025-095",
    title: "Mendol Tempe Berlebih Bumbu Kencur",
    categoryLabel: "LAUK NUSANTARA",
    surplusCategory: "Protein Nabati",
    authorName: "Yuniarti Putri",
    authorInitials: "YP",
    authorLocation: "Malang, Jawa Timur",
    authorVerified: true,
    authorApprovedCount: 19,
    community: "Dapur Malang Raya",
    timeAgo: "10 jam lalu",
    createdMinutesAgo: 600,
    status: "pending",
    photoUrl: "/images/katalog/mendol-tempe-pedas-gurih.jpg",
    surplusIngredient: "Tempe Matang (380g)",
    surplusGrams: 380,
    sanitationComplete: true,
    partnerVerified: true,
    durationMinutes: 25,
    savingsPercent: 84,
    extraCostRp: 6000,
    difficulty: "Mudah",
    portionsLabel: "12 Buah",
    surplusScore: "Surplus Score: A (Tinggi)",
    spoilagePriority: 7,
    ingredients: [
      { name: "Tempe matang 2-3 hari", amount: "380 gram", isMainSurplus: true },
      { name: "Daun jeruk & kencur", amount: "15 gram" },
    ],
    steps: [
      "Kukus tempe 10 menit agar aman dan mudah dihancurkan.",
      "Ulek bumbu kencur, cabai, dan daun jeruk, campur dengan tempe lalu kepal.",
      "Goreng hingga bagian luar garing kecokelatan.",
    ],
    sanitationNote: "Pastikan tidak ada bau amonia menyengat pada tempe.",
  },
  {
    id: "mod-8",
    code: "#RSC-2025-096",
    title: "Tepung Kulit Singkong Serbaguna",
    categoryLabel: "BAHAN BAKU OLAHAN",
    surplusCategory: "Biji & Kulit",
    authorName: "Koperasi Tani Mulia",
    authorInitials: "KT",
    authorLocation: "Bogor, Jawa Barat",
    authorVerified: true,
    authorApprovedCount: 11,
    community: "Sentra Pangan Bogor",
    timeAgo: "12 jam lalu",
    createdMinutesAgo: 720,
    status: "pending",
    photoUrl: "/images/katalog/tepung-singkong-serbaguna.jpg",
    surplusIngredient: "Kulit Dalam Singkong (900g)",
    surplusGrams: 900,
    sanitationComplete: true,
    partnerVerified: true,
    needsPesticideCheck: true,
    durationMinutes: 60,
    savingsPercent: 88,
    extraCostRp: 7000,
    difficulty: "Mahir",
    portionsLabel: "450 Gram Tepung",
    surplusScore: "Surplus Score: A (Tinggi)",
    spoilagePriority: 6,
    ingredients: [
      { name: "Kulit daging dalam singkong", amount: "900 gram", isMainSurplus: true },
      { name: "Air garam perendaman", amount: "2 liter" },
    ],
    steps: [
      "Pisahkan kulit ari cokelat luar, cuci bersih bagian putih kulit dalam.",
      "Rendam dalam air garam selama 12 jam untuk menurunkan kadar sianida alami.",
      "Bilas, keringkan di oven suhu rendah, lalu giling halus dan ayak.",
    ],
    sanitationNote:
      "Perendaman minimal 12 jam dan pengeringan sempurna wajib dilakukan sesuai SOP.",
  },
  {
    id: "mod-9",
    code: "#RSC-2025-082",
    title: "Kering Tempe Manis Daun Jeruk",
    categoryLabel: "LAUK KERING",
    surplusCategory: "Protein Nabati",
    authorName: "Nadia Permata",
    authorInitials: "NP",
    authorLocation: "Depok, Jawa Barat",
    authorVerified: true,
    authorApprovedCount: 7,
    community: "Dapur Kolektif Depok",
    timeAgo: "1 hari lalu",
    createdMinutesAgo: 1440,
    status: "revision",
    photoUrl: "/images/katalog/kering-tempe-manis.jpg",
    surplusIngredient: "Tempe Surplus (300g)",
    surplusGrams: 300,
    sanitationComplete: false,
    partnerVerified: true,
    durationMinutes: 30,
    savingsPercent: 75,
    extraCostRp: 9000,
    difficulty: "Mudah",
    portionsLabel: "3 Toples",
    surplusScore: "Surplus Score: B (Baik)",
    spoilagePriority: 5,
    ingredients: [
      { name: "Tempe potong korek api", amount: "300 gram", isMainSurplus: true },
      { name: "Gula merah & asam jawa", amount: "60 gram" },
    ],
    steps: [
      "Goreng tempe hingga kering lalu tiriskan.",
      "Masak bumbu karamel hingga mengental dan aduk rata.",
    ],
    sanitationNote: "Tambahkan durasi pengeringan minyak agar tahan 7 hari.",
    curatorNote: "Mohon lengkapi takaran asam jawa dalam gram.",
  },
  {
    id: "mod-10",
    code: "#RSC-2025-079",
    title: "Nasi Goreng Daun Jeruk Pagi",
    categoryLabel: "MENU SARAPAN",
    surplusCategory: "Roti & Tepung",
    authorName: "Fajar Nugroho",
    authorInitials: "FN",
    authorLocation: "Bekasi, Jawa Barat",
    authorVerified: false,
    authorApprovedCount: 2,
    community: "Relawan Bekasi",
    timeAgo: "2 hari lalu",
    createdMinutesAgo: 2880,
    status: "rejected",
    photoUrl: "/images/katalog/nasi-goreng-daun-jeruk.jpg",
    surplusIngredient: "Nasi Dingin (400g)",
    surplusGrams: 400,
    sanitationComplete: false,
    partnerVerified: false,
    durationMinutes: 15,
    savingsPercent: 68,
    extraCostRp: 7500,
    difficulty: "Mudah",
    portionsLabel: "2 Porsi",
    surplusScore: "Surplus Score: C",
    spoilagePriority: 8,
    ingredients: [
      { name: "Nasi sisa kulkas", amount: "400 gram", isMainSurplus: true },
    ],
    steps: ["Tumis bumbu lalu masukkan nasi dan aduk cepat."],
    sanitationNote: "Belum menyertakan suhu pemanasan ulang minimal 74°C.",
    curatorNote: "Langkah sanitasi pangan belum lengkap.",
  },
];

export function filterAndSortRecipes(
  items: RecipeModerationItem[],
  params: {
    statusFilter: ModerationStatus;
    searchQuery: string;
    categoryFilter: string;
    sortBy: ModerationSort;
  }
): RecipeModerationItem[] {
  const q = params.searchQuery.trim().toLowerCase();

  const filtered = items.filter((item) => {
    if (item.status !== params.statusFilter) return false;
    if (
      params.categoryFilter !== "all" &&
      item.surplusCategory !== params.categoryFilter
    ) {
      return false;
    }
    if (q) {
      const hay =
        `${item.title} ${item.authorName} ${item.surplusIngredient} ${item.community}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return [...filtered].sort((a, b) => {
    switch (params.sortBy) {
      case "oldest":
        return b.createdMinutesAgo - a.createdMinutesAgo;
      case "surplus_desc":
        return b.surplusGrams - a.surplusGrams;
      case "spoilage_priority":
        return b.spoilagePriority - a.spoilagePriority;
      case "newest":
      default:
        return a.createdMinutesAgo - b.createdMinutesAgo;
    }
  });
}
