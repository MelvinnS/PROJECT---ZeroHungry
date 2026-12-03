import { createLocalStorageAdapter } from "@/lib/admin/data/local-adapter";

export type RegionGroup =
  | "Semua"
  | "Sumatra"
  | "Jawa & Madura"
  | "Bali & Nusa Tenggara"
  | "Kalimantan"
  | "Sulawesi"
  | "Maluku & Papua";

export type ProvinceDataStatus = "full" | "partial" | "empty";

export type DishCategory =
  | "Sayur & Buah"
  | "Umbi & Serealia"
  | "Protein & Laut"
  | "Roti & Kue";

export const VERIFIED_PROVINCE_MIN_DISHES = 3;

export interface ProvinceRecord {
  slug: string;
  code: string;
  name: string;
  capital: string;
  region: Exclude<RegionGroup, "Semua">;
  status: ProvinceDataStatus;
  center: [number, number]; // [lng, lat]
  bounds: [number, number, number, number]; // [minLng, minLat, maxLng, maxLat]
  surplusTonsPerMonth: number;
  surplusFocus: string;
  sopCompliancePercent: number;
  description: string;
  isPopular?: boolean;
}

export interface CulinaryDishItem {
  id: string;
  name: string;
  provinceSlug: string;
  city: string;
  coordinates: [number, number]; // [lng, lat]
  durationMinutes: number;
  category?: DishCategory;
  description: string;
  surplusIngredients: string[];
  photoUrl: string;
}

export function getDishCategory(dish: CulinaryDishItem): DishCategory {
  if (dish.category) return dish.category;
  const joined = `${dish.name} ${dish.surplusIngredients.join(" ")}`.toLowerCase();
  if (/ikan|udang|bandeng|cakalang|tulang/.test(joined)) return "Protein & Laut";
  if (/roti|bolu|pisang|kue|puding/.test(joined)) return "Roti & Kue";
  if (/singkong|nasi|ketan|jagung|sagu|tepung|talas/.test(joined)) {
    return "Umbi & Serealia";
  }
  return "Sayur & Buah";
}

export const REGION_GROUPS: RegionGroup[] = [
  "Semua",
  "Sumatra",
  "Jawa & Madura",
  "Bali & Nusa Tenggara",
  "Kalimantan",
  "Sulawesi",
  "Maluku & Papua",
];

function makeProv(
  slug: string,
  code: string,
  name: string,
  capital: string,
  region: Exclude<RegionGroup, "Semua">,
  status: ProvinceDataStatus,
  lng: number,
  lat: number,
  surplusTonsPerMonth: number,
  surplusFocus: string,
  sopCompliancePercent: number,
  description: string,
  isPopular = false
): ProvinceRecord {
  const padLng = 1.1;
  const padLat = 0.75;
  return {
    slug,
    code,
    name,
    capital,
    region,
    status,
    center: [lng, lat],
    bounds: [lng - padLng, lat - padLat, lng + padLng, lat + padLat],
    surplusTonsPerMonth,
    surplusFocus,
    sopCompliancePercent,
    description,
    isPopular,
  };
}

export const INITIAL_PROVINCES: ProvinceRecord[] = [
  makeProv("jawa-timur", "35", "Jawa Timur", "Surabaya", "Jawa & Madura", "full", 112.75, -7.25, 8.4, "Hortikultura & Laut", 92, "Sentra produksi pangan nasional dengan jaringan dapur komunitas aktif di Surabaya, Sidoarjo, dan Malang.", true),
  makeProv("jawa-barat", "32", "Jawa Barat", "Bandung", "Jawa & Madura", "full", 107.61, -6.91, 7.6, "Sayur Dataran Tinggi", 90, "Koridor distribusi sayuran Bandung-Bogor dengan program penyelamatan pascapanen.", true),
  makeProv("jawa-tengah", "33", "Jawa Tengah", "Semarang", "Jawa & Madura", "full", 110.42, -6.97, 6.9, "Beras & Kedelai", 89, "Klaster UMKM tempe, singkong, dan olahan gendar di Semarang dan Solo Raya.", true),
  makeProv("di-yogyakarta", "34", "DI Yogyakarta", "Yogyakarta", "Jawa & Madura", "full", 110.36, -7.79, 4.1, "Buah & Bakery", 94, "Komunitas kampus dan pasar tradisional aktif menyalurkan surplus pangan harian.", true),
  makeProv("dki-jakarta", "31", "DKI Jakarta", "Jakarta", "Jawa & Madura", "full", 106.84, -6.21, 9.2, "Ritel & Bakery", 95, "Hub penyelamatan surplus hotel, restoran, dan jaringan bakery metropolitan."),
  makeProv("banten", "36", "Banten", "Serang", "Jawa & Madura", "full", 106.15, -6.12, 3.8, "Perikanan & Sayur", 86, "Distribusi surplus pasar induk Tangerang dan pesisir Serang."),
  makeProv("sumatera-barat", "13", "Sumatera Barat", "Padang", "Sumatra", "full", 100.35, -0.95, 4.5, "Rempah & Kelapa", 91, "Kaya olahan rendang ampas kelapa dan keripik umbi tradisional.", true),
  makeProv("sumatera-utara", "12", "Sumatera Utara", "Medan", "Sumatra", "full", 98.67, 3.59, 5.4, "Hortikultura Karo", 87, "Penyelamatan surplus jeruk, kentang, dan sayuran dataran tinggi Karo."),
  makeProv("aceh", "11", "Aceh", "Banda Aceh", "Sumatra", "partial", 95.32, 5.55, 2.3, "Kopi & Ikan", 82, "Inisiatif pengolahan kulit buah kopi dan ikan asap pesisir."),
  makeProv("riau", "14", "Riau", "Pekanbaru", "Sumatra", "partial", 101.45, 0.51, 2.7, "Sagu & Nanas", 84, "Pengembangan tepung sagu dan selai limbah kulit nanas."),
  makeProv("kepulauan-riau", "21", "Kepulauan Riau", "Tanjungpinang", "Sumatra", "partial", 104.45, 0.92, 1.9, "Hasil Laut", 83, "Pengolahan kerupuk tulang ikan dan seafood surplus."),
  makeProv("jambi", "15", "Jambi", "Jambi", "Sumatra", "partial", 103.61, -1.61, 2.1, "Umbi & Pinang", 80, "Komunitas dapur lokal di Kota Jambi."),
  makeProv("sumatera-selatan", "16", "Sumatera Selatan", "Palembang", "Sumatra", "full", 104.75, -2.99, 4.2, "Ikan Sungai & Tepung", 88, "Pemanfaatan ikan gabus dan kulit ikan untuk pempek hemat."),
  makeProv("bangka-belitung", "19", "Bangka Belitung", "Pangkalpinang", "Sumatra", "partial", 106.11, -2.13, 1.6, "Lada & Ikan", 81, "Pengolahan hasil laut pesisir Bangka."),
  makeProv("bengkulu", "17", "Bengkulu", "Bengkulu", "Sumatra", "empty", 102.26, -3.79, 0, "Belum Terdata", 0, "Belum ada olahan terdaftar. Tambahkan olahan khas pertama."),
  makeProv("lampung", "18", "Lampung", "Bandar Lampung", "Sumatra", "full", 105.26, -5.43, 5.1, "Singkong & Pisang", 89, "Sentra tepung kulit singkong dan keripik pisang surplus."),
  makeProv("bali", "51", "Bali", "Denpasar", "Bali & Nusa Tenggara", "full", 115.22, -8.65, 5.8, "Hospitality & Buah", 93, "Program penyelamatan surplus hotel dan restoran di Denpasar-Ubud.", true),
  makeProv("nusa-tenggara-barat", "52", "Nusa Tenggara Barat", "Mataram", "Bali & Nusa Tenggara", "partial", 116.12, -8.58, 2.4, "Jagung & Rumput Laut", 85, "Pemanfaatan rumput laut dan jagung lokal."),
  makeProv("nusa-tenggara-timur", "53", "Nusa Tenggara Timur", "Kupang", "Bali & Nusa Tenggara", "partial", 123.61, -10.17, 1.8, "Sorgum & Kelor", 81, "Diversifikasi pangan kering berbasis sorgum dan kelor."),
  makeProv("kalimantan-barat", "61", "Kalimantan Barat", "Pontianak", "Kalimantan", "full", 109.34, -0.03, 3.3, "Talas & Keladi", 86, "Olahan talas dan kue tradisional Pontianak."),
  makeProv("kalimantan-tengah", "62", "Kalimantan Tengah", "Palangka Raya", "Kalimantan", "partial", 113.92, -2.21, 1.7, "Ikan Patin & Sayur", 80, "Penyelamatan ikan sungai dan sayur lokal."),
  makeProv("kalimantan-selatan", "63", "Kalimantan Selatan", "Banjarbaru", "Kalimantan", "full", 114.83, -3.44, 3.1, "Beras Lokal & Ikan", 87, "Pengolahan wadai banjar dan ikan haruan."),
  makeProv("kalimantan-timur", "64", "Kalimantan Timur", "Samarinda", "Kalimantan", "full", 117.15, -0.5, 3.5, "Buah Tropis & Ikan", 88, "Klaster dapur komunitas Samarinda dan Balikpapan."),
  makeProv("kalimantan-utara", "65", "Kalimantan Utara", "Tanjung Selor", "Kalimantan", "empty", 117.37, 2.84, 0, "Belum Terdata", 0, "Belum ada olahan terdaftar."),
  makeProv("sulawesi-selatan", "73", "Sulawesi Selatan", "Makassar", "Sulawesi", "full", 119.43, -5.14, 5.2, "Pisang & Hasil Laut", 90, "Sentra olahan pisang epe dan produk perikanan Makassar.", true),
  makeProv("sulawesi-utara", "71", "Sulawesi Utara", "Manado", "Sulawesi", "full", 124.84, 1.47, 3.0, "Ikan Cakalang & Kelapa", 87, "Olahan bubur manado surplus sayur dan cakalang."),
  makeProv("sulawesi-tengah", "72", "Sulawesi Tengah", "Palu", "Sulawesi", "partial", 119.87, -0.9, 1.9, "Kelor & Bawang", 82, "Inisiatif pangan lokal Palu."),
  makeProv("sulawesi-tenggara", "74", "Sulawesi Tenggara", "Kendari", "Sulawesi", "partial", 122.52, -3.99, 1.8, "Sagu & Kasoami", 83, "Pengolahan ubi kayu kasoami tahan lama."),
  makeProv("gorontalo", "75", "Gorontalo", "Gorontalo", "Sulawesi", "partial", 123.06, 0.54, 1.5, "Jagung", 84, "Olahan binte biluhuta jagung surplus."),
  makeProv("sulawesi-barat", "76", "Sulawesi Barat", "Mamuju", "Sulawesi", "empty", 118.89, -2.68, 0, "Belum Terdata", 0, "Belum ada olahan terdaftar."),
  makeProv("maluku", "81", "Maluku", "Ambon", "Maluku & Papua", "partial", 128.18, -3.7, 2.0, "Sagu & Ikan", 85, "Pemanfaatan ampas sagu dan ikan asap Ambon."),
  makeProv("maluku-utara", "82", "Maluku Utara", "Sofifi", "Maluku & Papua", "empty", 127.56, 0.74, 0, "Belum Terdata", 0, "Belum ada olahan terdaftar."),
  makeProv("papua", "91", "Papua", "Jayapura", "Maluku & Papua", "partial", 140.71, -2.53, 2.2, "Ubi Jalar & Sagu", 84, "Diversifikasi olahan ubi jalar dan keladi Jayapura."),
  makeProv("papua-barat", "92", "Papua Barat", "Manokwari", "Maluku & Papua", "empty", 134.06, -0.86, 0, "Belum Terdata", 0, "Belum ada olahan terdaftar."),
  makeProv("papua-selatan", "93", "Papua Selatan", "Merauke", "Maluku & Papua", "empty", 140.4, -8.49, 0, "Belum Terdata", 0, "Belum ada olahan terdaftar."),
  makeProv("papua-tengah", "94", "Papua Tengah", "Nabire", "Maluku & Papua", "empty", 135.5, -3.36, 0, "Belum Terdata", 0, "Belum ada olahan terdaftar."),
  makeProv("papua-pegunungan", "95", "Papua Pegunungan", "Wamena", "Maluku & Papua", "empty", 138.94, -4.09, 0, "Belum Terdata", 0, "Belum ada olahan terdaftar."),
  makeProv("papua-barat-daya", "96", "Papua Barat Daya", "Sorong", "Maluku & Papua", "empty", 131.25, -0.88, 0, "Belum Terdata", 0, "Belum ada olahan terdaftar."),
];

export const INITIAL_CULINARY_DISHES: CulinaryDishItem[] = [
  { id: "d-1", name: "Rujak Cingur Hemat Sayur Pasar", provinceSlug: "jawa-timur", city: "Surabaya", coordinates: [112.752, -7.257], durationMinutes: 25, description: "Memanfaatkan kangkung, taoge, dan timun pasar sore yang masih segar.", surplusIngredients: ["Kangkung", "Timun", "Taoge"], photoUrl: "/images/katalog/nasi-bakar-aroma-daun.jpg" },
  { id: "d-2", name: "Lontong Kupang Kaldu Kepala Udang", provinceSlug: "jawa-timur", city: "Sidoarjo", coordinates: [112.718, -7.447], durationMinutes: 35, description: "Kaldu gurih dari kepala udang sisa kupasan restoran seafood.", surplusIngredients: ["Kepala Udang", "Lontong"], photoUrl: "/images/katalog/nasi-goreng-daun-jeruk.jpg" },
  { id: "d-3", name: "Mendol Tempe Matang Kencur", provinceSlug: "jawa-timur", city: "Malang", coordinates: [112.632, -7.966], durationMinutes: 20, description: "Mengolah tempe hari ke-3 menjadi lauk garing tahan simpan.", surplusIngredients: ["Tempe Matang", "Daun Jeruk"], photoUrl: "/images/katalog/mendol-tempe-pedas-gurih.jpg" },
  { id: "d-4", name: "Tahu Campur Kuah Tulang Iga", provinceSlug: "jawa-timur", city: "Surabaya", coordinates: [112.735, -7.289], durationMinutes: 45, description: "Kaldu rebusan tulang sisa potongan daging katering.", surplusIngredients: ["Tulang Iga", "Selada"], photoUrl: "/images/katalog/nugget-tempe-sayur.jpg" },
  { id: "d-5", name: "Keripik Biji Nangka Gurih", provinceSlug: "jawa-timur", city: "Gresik", coordinates: [112.656, -7.156], durationMinutes: 35, description: "Pemanfaatan biji nangka pedagang buah potong.", surplusIngredients: ["Biji Nangka"], photoUrl: "/images/katalog/keripik-singkong-renyah.jpg" },
  { id: "d-6", name: "Brem Padat Nasi Ketan Surplus", provinceSlug: "jawa-timur", city: "Madiun", coordinates: [111.523, -7.629], durationMinutes: 50, description: "Fermentasi ketan berlebih dari hajatan komunitas.", surplusIngredients: ["Ketan Putih"], photoUrl: "/images/katalog/kerupuk-gendar-nasi.jpg" },
  { id: "d-7", name: "Combro Ampas Singkong Pedas", provinceSlug: "jawa-barat", city: "Bandung", coordinates: [107.619, -6.917], durationMinutes: 30, description: "Mengolah ampas perasan singkong dengan oncom.", surplusIngredients: ["Ampas Singkong", "Oncom"], photoUrl: "/images/katalog/sawut-singkong-gula-merah.jpg" },
  { id: "d-8", name: "Gulai Kulit Semangka Sunda", provinceSlug: "jawa-barat", city: "Bogor", coordinates: [106.806, -6.597], durationMinutes: 30, description: "Bagian putih kulit semangka dimasak kuah kunyit.", surplusIngredients: ["Kulit Semangka"], photoUrl: "/images/katalog/nasi-bakar-aroma-daun.jpg" },
  { id: "d-9", name: "Peuyeum Bolu Kukus Pisang", provinceSlug: "jawa-barat", city: "Garut", coordinates: [107.908, -7.227], durationMinutes: 40, description: "Pisang matang dan tape singkong berlebih.", surplusIngredients: ["Pisang Matang", "Tape"], photoUrl: "/images/katalog/bolu-pisang-kukus.jpg" },
  { id: "d-10", name: "Kerupuk Gendar Nasi Semalam", provinceSlug: "jawa-tengah", city: "Solo", coordinates: [110.824, -7.575], durationMinutes: 45, description: "Menyelamatkan nasi putih sisa katering secara higienis.", surplusIngredients: ["Nasi Sisa"], photoUrl: "/images/katalog/kerupuk-gendar-nasi.jpg" },
  { id: "d-11", name: "Lumpia Rebung & Batang Sayur", provinceSlug: "jawa-tengah", city: "Semarang", coordinates: [110.42, -6.993], durationMinutes: 35, description: "Isian batang sawi dan wortel pasar pagi.", surplusIngredients: ["Batang Sawi", "Wortel"], photoUrl: "/images/katalog/nugget-batang-bayam-tempe.jpg" },
  { id: "d-12", name: "Nugget Batang Bayam Tempe", provinceSlug: "di-yogyakarta", city: "Yogyakarta", coordinates: [110.369, -7.795], durationMinutes: 35, description: "Camilan sehat untuk anak dari batang bayam.", surplusIngredients: ["Batang Bayam", "Tempe"], photoUrl: "/images/katalog/nugget-batang-bayam-tempe.jpg" },
  { id: "d-13", name: "Gudeg Kulit Nangka Muda", provinceSlug: "di-yogyakarta", city: "Sleman", coordinates: [110.355, -7.716], durationMinutes: 60, description: "Mengolah nangka sisa kupasan pasar Beringharjo.", surplusIngredients: ["Nangka Muda"], photoUrl: "/images/katalog/kering-tempe-manis.jpg" },
  { id: "d-14", name: "Puding Roti Tawar Apel Karamel", provinceSlug: "dki-jakarta", city: "Jakarta Selatan", coordinates: [106.81, -6.261], durationMinutes: 45, description: "Roti tawar H-1 dari mitra bakery lokal.", surplusIngredients: ["Roti Tawar H-1", "Apel"], photoUrl: "/images/katalog/bolu-pisang-kukus.jpg" },
  { id: "d-15", name: "Crouton Bawang Roti Sisa", provinceSlug: "dki-jakarta", city: "Jakarta Pusat", coordinates: [106.845, -6.186], durationMinutes: 20, description: "Pelengkap sup krim dari pinggiran roti tawar.", surplusIngredients: ["Pinggiran Roti"], photoUrl: "/images/katalog/keripik-kulit-pisang-krispi.jpg" },
  { id: "d-16", name: "Sate Bandeng Tanpa Duri", provinceSlug: "banten", city: "Serang", coordinates: [106.15, -6.12], durationMinutes: 50, description: "Memanfaatkan bandeng surplus pelelangan.", surplusIngredients: ["Ikan Bandeng", "Kelapa"], photoUrl: "/images/katalog/nasi-bakar-aroma-daun.jpg" },
  { id: "d-17", name: "Rendang Ampas Kelapa Parut", provinceSlug: "sumatera-barat", city: "Padang", coordinates: [100.354, -0.947], durationMinutes: 55, description: "Ampas kelapa perasan santan diolah jadi serundeng rendang.", surplusIngredients: ["Ampas Kelapa"], photoUrl: "/images/katalog/kering-tempe-manis.jpg" },
  { id: "d-18", name: "Keripik Kulit Pisang Balado", provinceSlug: "sumatera-barat", city: "Bukittinggi", coordinates: [100.369, -0.305], durationMinutes: 30, description: "Kulit pisang kepok bersih dibumbui balado.", surplusIngredients: ["Kulit Pisang"], photoUrl: "/images/katalog/keripik-kulit-pisang-krispi.jpg" },
  { id: "d-19", name: "Sup Wortel & Kentang Karo", provinceSlug: "sumatera-utara", city: "Medan", coordinates: [98.672, 3.595], durationMinutes: 25, description: "Sortasi wortel dan kentang bentuk tak seragam.", surplusIngredients: ["Wortel", "Kentang"], photoUrl: "/images/katalog/nugget-tempe-sayur.jpg" },
  { id: "d-20", name: "Pempek Kulit Ikan Gabus", provinceSlug: "sumatera-selatan", city: "Palembang", coordinates: [104.745, -2.976], durationMinutes: 40, description: "Mengolah kulit ikan sisa fillet pabrik pempek.", surplusIngredients: ["Kulit Ikan Gabus"], photoUrl: "/images/katalog/keripik-singkong-renyah.jpg" },
  { id: "d-21", name: "Tepung Kulit Singkong Lampung", provinceSlug: "lampung", city: "Bandar Lampung", coordinates: [105.266, -5.429], durationMinutes: 60, description: "Kulit dalam singkong diolah jadi tepung bebas gluten.", surplusIngredients: ["Kulit Singkong"], photoUrl: "/images/katalog/tepung-singkong-serbaguna.jpg" },
  { id: "d-22", name: "Lawar Nangka & Kacang Panjang", provinceSlug: "bali", city: "Denpasar", coordinates: [115.212, -8.67], durationMinutes: 35, description: "Sayuran berlebih dari dapur katering hotel.", surplusIngredients: ["Nangka", "Kacang Panjang"], photoUrl: "/images/katalog/nasi-bakar-aroma-daun.jpg" },
  { id: "d-23", name: "Jukut Urab Pasar Badung", provinceSlug: "bali", city: "Gianyar", coordinates: [115.325, -8.544], durationMinutes: 20, description: "Sayur campur bumbu kelapa parut segar.", surplusIngredients: ["Kacang Panjang", "Bayam"], photoUrl: "/images/katalog/nasi-goreng-daun-jeruk.jpg" },
  { id: "d-24", name: "Pengkang Ketan Ebi Pontianak", provinceSlug: "kalimantan-barat", city: "Pontianak", coordinates: [109.342, -0.026], durationMinutes: 40, description: "Ketan surplus isi ebi panggang daun pisang.", surplusIngredients: ["Beras Ketan", "Ebi"], photoUrl: "/images/katalog/nasi-bakar-aroma-daun.jpg" },
  { id: "d-25", name: "Lempeng Pisang Banjar", provinceSlug: "kalimantan-selatan", city: "Banjarbaru", coordinates: [114.832, -3.44], durationMinutes: 25, description: "Pisang terlalu matang diolah jadi panekuk tradisional.", surplusIngredients: ["Pisang Matang"], photoUrl: "/images/katalog/pisang-goreng-madu-krispi.jpg" },
  { id: "d-26", name: "Amplang Tulang Ikan Tengiri", provinceSlug: "kalimantan-timur", city: "Samarinda", coordinates: [117.143, -0.502], durationMinutes: 45, description: "Tulang lunak ikan tengiri digiling halus.", surplusIngredients: ["Tulang Ikan"], photoUrl: "/images/katalog/keripik-singkong-renyah.jpg" },
  { id: "d-27", name: "Pisang Epe Gula Aren", provinceSlug: "sulawesi-selatan", city: "Makassar", coordinates: [119.432, -5.147], durationMinutes: 20, description: "Pisang kepok surplus pasar Pabaeng-baeng.", surplusIngredients: ["Pisang Kepok"], photoUrl: "/images/katalog/pisang-goreng-madu-krispi.jpg" },
  { id: "d-28", name: "Tinutuan Bubur Sayur Surplus", provinceSlug: "sulawesi-utara", city: "Manado", coordinates: [124.842, 1.474], durationMinutes: 30, description: "Labu kuning, bayam, dan jagung sisa panen.", surplusIngredients: ["Labu Kuning", "Bayam"], photoUrl: "/images/katalog/nasi-goreng-daun-jeruk.jpg" },
  { id: "d-29", name: "Binte Biluhuta Jagung Manis", provinceSlug: "gorontalo", city: "Gorontalo", coordinates: [123.059, 0.543], durationMinutes: 25, description: "Jagung manis berlebih kuah ikan suwir.", surplusIngredients: ["Jagung Manis"], photoUrl: "/images/katalog/nasi-bakar-aroma-daun.jpg" },
  { id: "d-30", name: "Sagu Lempeng Ampas Kelapa", provinceSlug: "maluku", city: "Ambon", coordinates: [128.181, -3.695], durationMinutes: 35, description: "Sagu dan kelapa parut panggang tahan 30 hari.", surplusIngredients: ["Sagu", "Kelapa"], photoUrl: "/images/katalog/sawut-singkong-gula-merah.jpg" },
];

export function buildProvincesGeoJson(
  provinces: ProvinceRecord[]
): GeoJSON.FeatureCollection<GeoJSON.Polygon> {
  return {
    type: "FeatureCollection",
    features: provinces.map((p) => {
      const [minLng, minLat, maxLng, maxLat] = p.bounds;
      return {
        type: "Feature",
        id: p.slug,
        properties: {
          slug: p.slug,
          name: p.name,
          code: p.code,
          capital: p.capital,
          status: p.status,
          surplusTons: p.surplusTonsPerMonth,
        },
        geometry: {
          type: "Polygon",
          coordinates: [
            [
              [minLng, minLat],
              [maxLng, minLat],
              [maxLng, maxLat],
              [minLng, maxLat],
              [minLng, minLat],
            ],
          ],
        },
      };
    }),
  };
}

export function buildDishesGeoJson(
  dishes: CulinaryDishItem[]
): GeoJSON.FeatureCollection<GeoJSON.Point> {
  return {
    type: "FeatureCollection",
    features: dishes.map((d) => ({
      type: "Feature",
      id: d.id,
      properties: {
        id: d.id,
        name: d.name,
        city: d.city,
        provinceSlug: d.provinceSlug,
        durationMinutes: d.durationMinutes,
        category: getDishCategory(d),
        photoUrl: d.photoUrl,
      },
      geometry: {
        type: "Point",
        coordinates: d.coordinates,
      },
    })),
  };
}

export function searchProvincesAndIslands(
  query: string,
  provinces: ProvinceRecord[]
): ProvinceRecord[] {
  const q = query.trim().toLowerCase();
  if (!q) return provinces;
  return provinces.filter(
    (p) =>
      p.name.toLowerCase().includes(q) ||
      p.capital.toLowerCase().includes(q) ||
      p.region.toLowerCase().includes(q)
  );
}

export function getRegionBounds(
  region: RegionGroup,
  provinces: ProvinceRecord[]
): [number, number, number, number] {
  const subset =
    region === "Semua"
      ? provinces
      : provinces.filter((p) => p.region === region);

  if (subset.length === 0) {
    return [94.5, -11.2, 141.5, 6.2];
  }

  let minLng = Infinity;
  let minLat = Infinity;
  let maxLng = -Infinity;
  let maxLat = -Infinity;

  for (const p of subset) {
    minLng = Math.min(minLng, p.bounds[0]);
    minLat = Math.min(minLat, p.bounds[1]);
    maxLng = Math.max(maxLng, p.bounds[2]);
    maxLat = Math.max(maxLat, p.bounds[3]);
  }

  return [minLng, minLat, maxLng, maxLat];
}

const GEOJSON_NAME_ALIASES: Record<string, string> = {
  "DI ACEH": "aceh",
  "NANGGROE ACEH DARUSSALAM": "aceh",
  "DKI JAKARTA": "dki-jakarta",
  "DAERAH ISTIMEWA YOGYAKARTA": "di-yogyakarta",
  "D.I. YOGYAKARTA": "di-yogyakarta",
  "BANGKA BELITUNG": "bangka-belitung",
  "KEPULAUAN BANGKA BELITUNG": "bangka-belitung",
  "NUSATENGGARA BARAT": "nusa-tenggara-barat",
  "NUSA TENGGARA BARAT": "nusa-tenggara-barat",
  "NUSATENGGARA TIMUR": "nusa-tenggara-timur",
  "NUSA TENGGARA TIMUR": "nusa-tenggara-timur",
  "IRIAN JAYA BARAT": "papua-barat",
  "IRIAN JAYA TIMUR": "papua",
  "IRIAN JAYA TENGAH": "papua-tengah",
  "PAPUA BARAT": "papua-barat",
  "PROPINSI PAPUA": "papua",
};

/**
 * Menggabungkan GeoJSON batas provinsi sumber terbuka dengan daftar 38 provinsi,
 * serta menambahkan poligon fallback untuk provinsi pemekaran yang belum ada di file statis.
 */
export function mergeProvincesWithGeoJson(
  provinces: ProvinceRecord[],
  rawGeoJson: GeoJSON.FeatureCollection | null
): GeoJSON.FeatureCollection {
  const fallback = buildProvincesGeoJson(provinces);
  if (!rawGeoJson || !Array.isArray(rawGeoJson.features)) {
    return fallback;
  }

  const byCode = new Map(provinces.map((p) => [p.code, p]));
  const byName = new Map(
    provinces.map((p) => [p.name.toUpperCase().trim(), p])
  );
  const bySlug = new Map(provinces.map((p) => [p.slug, p]));
  const matchedSlugs = new Set<string>();
  const features: GeoJSON.Feature[] = [];

  for (const feat of rawGeoJson.features) {
    const props = (feat.properties ?? {}) as Record<string, unknown>;
    const rawCode = String(props.kode ?? "").trim();
    const rawName = String(props.Propinsi ?? props.name ?? "")
      .toUpperCase()
      .trim();
    const aliasSlug = GEOJSON_NAME_ALIASES[rawName];
    const prov =
      (aliasSlug ? bySlug.get(aliasSlug) : undefined) ??
      byCode.get(rawCode) ??
      byName.get(rawName);

    if (!prov) continue;
    matchedSlugs.add(prov.slug);
    features.push({
      type: "Feature",
      id: prov.slug,
      properties: {
        slug: prov.slug,
        name: prov.name,
        code: prov.code,
        capital: prov.capital,
        status: prov.status,
        surplusTons: prov.surplusTonsPerMonth,
      },
      geometry: feat.geometry,
    });
  }

  // Tambahkan poligon fallback untuk provinsi yang belum tercakup (mis. Papua pemekaran)
  for (const fb of fallback.features) {
    const slug = String(fb.properties?.slug ?? "");
    if (slug && !matchedSlugs.has(slug)) {
      features.push(fb);
    }
  }

  return {
    type: "FeatureCollection",
    features,
  };
}

export const provincesAdapter = createLocalStorageAdapter<ProvinceRecord>(
  "zerohungry_admin_provinces_v1",
  INITIAL_PROVINCES
);

export const dishesAdapter = createLocalStorageAdapter<CulinaryDishItem>(
  "zerohungry_admin_dishes_v1",
  INITIAL_CULINARY_DISHES
);
