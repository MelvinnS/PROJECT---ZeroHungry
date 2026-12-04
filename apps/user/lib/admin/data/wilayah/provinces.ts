// Dihasilkan otomatis dari dataset Kemendagri (cahyadsn/wilayah, MIT License)
// Lihat apps/admin/docs/SUMBER-DATA-WILAYAH.md

export type WilayahRegion =
  | "Sumatera"
  | "Jawa"
  | "Bali & Nusa Tenggara"
  | "Kalimantan"
  | "Sulawesi"
  | "Maluku"
  | "Papua";

export const WILAYAH_REGIONS: WilayahRegion[] = [
  "Sumatera",
  "Jawa",
  "Bali & Nusa Tenggara",
  "Kalimantan",
  "Sulawesi",
  "Maluku",
  "Papua",
];

export interface WilayahProvince {
  code: string;
  name: string;
  slug: string;
  capital: string;
  region: WilayahRegion;
}

export const WILAYAH_PROVINCES: WilayahProvince[] = [
  {
    "code": "11",
    "name": "Aceh",
    "slug": "aceh",
    "capital": "Banda Aceh",
    "region": "Sumatera"
  },
  {
    "code": "12",
    "name": "Sumatera Utara",
    "slug": "sumatera-utara",
    "capital": "Medan",
    "region": "Sumatera"
  },
  {
    "code": "13",
    "name": "Sumatera Barat",
    "slug": "sumatera-barat",
    "capital": "Padang",
    "region": "Sumatera"
  },
  {
    "code": "14",
    "name": "Riau",
    "slug": "riau",
    "capital": "Pekanbaru",
    "region": "Sumatera"
  },
  {
    "code": "15",
    "name": "Jambi",
    "slug": "jambi",
    "capital": "Jambi",
    "region": "Sumatera"
  },
  {
    "code": "16",
    "name": "Sumatera Selatan",
    "slug": "sumatera-selatan",
    "capital": "Palembang",
    "region": "Sumatera"
  },
  {
    "code": "17",
    "name": "Bengkulu",
    "slug": "bengkulu",
    "capital": "Bengkulu",
    "region": "Sumatera"
  },
  {
    "code": "18",
    "name": "Lampung",
    "slug": "lampung",
    "capital": "Bandar Lampung",
    "region": "Sumatera"
  },
  {
    "code": "19",
    "name": "Kepulauan Bangka Belitung",
    "slug": "kepulauan-bangka-belitung",
    "capital": "Pangkalpinang",
    "region": "Sumatera"
  },
  {
    "code": "21",
    "name": "Kepulauan Riau",
    "slug": "kepulauan-riau",
    "capital": "Tanjungpinang",
    "region": "Sumatera"
  },
  {
    "code": "31",
    "name": "Daerah Khusus Ibukota Jakarta",
    "slug": "dki-jakarta",
    "capital": "Jakarta",
    "region": "Jawa"
  },
  {
    "code": "32",
    "name": "Jawa Barat",
    "slug": "jawa-barat",
    "capital": "Bandung",
    "region": "Jawa"
  },
  {
    "code": "33",
    "name": "Jawa Tengah",
    "slug": "jawa-tengah",
    "capital": "Semarang",
    "region": "Jawa"
  },
  {
    "code": "34",
    "name": "Daerah Istimewa Yogyakarta",
    "slug": "di-yogyakarta",
    "capital": "Yogyakarta",
    "region": "Jawa"
  },
  {
    "code": "35",
    "name": "Jawa Timur",
    "slug": "jawa-timur",
    "capital": "Surabaya",
    "region": "Jawa"
  },
  {
    "code": "36",
    "name": "Banten",
    "slug": "banten",
    "capital": "Serang",
    "region": "Jawa"
  },
  {
    "code": "51",
    "name": "Bali",
    "slug": "bali",
    "capital": "Denpasar",
    "region": "Bali & Nusa Tenggara"
  },
  {
    "code": "52",
    "name": "Nusa Tenggara Barat",
    "slug": "nusa-tenggara-barat",
    "capital": "Mataram",
    "region": "Bali & Nusa Tenggara"
  },
  {
    "code": "53",
    "name": "Nusa Tenggara Timur",
    "slug": "nusa-tenggara-timur",
    "capital": "Kupang",
    "region": "Bali & Nusa Tenggara"
  },
  {
    "code": "61",
    "name": "Kalimantan Barat",
    "slug": "kalimantan-barat",
    "capital": "Pontianak",
    "region": "Kalimantan"
  },
  {
    "code": "62",
    "name": "Kalimantan Tengah",
    "slug": "kalimantan-tengah",
    "capital": "Palangka Raya",
    "region": "Kalimantan"
  },
  {
    "code": "63",
    "name": "Kalimantan Selatan",
    "slug": "kalimantan-selatan",
    "capital": "Banjarbaru",
    "region": "Kalimantan"
  },
  {
    "code": "64",
    "name": "Kalimantan Timur",
    "slug": "kalimantan-timur",
    "capital": "Samarinda",
    "region": "Kalimantan"
  },
  {
    "code": "65",
    "name": "Kalimantan Utara",
    "slug": "kalimantan-utara",
    "capital": "Tanjung Selor",
    "region": "Kalimantan"
  },
  {
    "code": "71",
    "name": "Sulawesi Utara",
    "slug": "sulawesi-utara",
    "capital": "Manado",
    "region": "Sulawesi"
  },
  {
    "code": "72",
    "name": "Sulawesi Tengah",
    "slug": "sulawesi-tengah",
    "capital": "Palu",
    "region": "Sulawesi"
  },
  {
    "code": "73",
    "name": "Sulawesi Selatan",
    "slug": "sulawesi-selatan",
    "capital": "Makassar",
    "region": "Sulawesi"
  },
  {
    "code": "74",
    "name": "Sulawesi Tenggara",
    "slug": "sulawesi-tenggara",
    "capital": "Kendari",
    "region": "Sulawesi"
  },
  {
    "code": "75",
    "name": "Gorontalo",
    "slug": "gorontalo",
    "capital": "Gorontalo",
    "region": "Sulawesi"
  },
  {
    "code": "76",
    "name": "Sulawesi Barat",
    "slug": "sulawesi-barat",
    "capital": "Mamuju",
    "region": "Sulawesi"
  },
  {
    "code": "81",
    "name": "Maluku",
    "slug": "maluku",
    "capital": "Ambon",
    "region": "Maluku"
  },
  {
    "code": "82",
    "name": "Maluku Utara",
    "slug": "maluku-utara",
    "capital": "Sofifi",
    "region": "Maluku"
  },
  {
    "code": "91",
    "name": "Papua",
    "slug": "papua",
    "capital": "Jayapura",
    "region": "Papua"
  },
  {
    "code": "92",
    "name": "Papua Barat",
    "slug": "papua-barat",
    "capital": "Manokwari",
    "region": "Papua"
  },
  {
    "code": "93",
    "name": "Papua Selatan",
    "slug": "papua-selatan",
    "capital": "Merauke",
    "region": "Papua"
  },
  {
    "code": "94",
    "name": "Papua Tengah",
    "slug": "papua-tengah",
    "capital": "Nabire",
    "region": "Papua"
  },
  {
    "code": "95",
    "name": "Papua Pegunungan",
    "slug": "papua-pegunungan",
    "capital": "Wamena",
    "region": "Papua"
  },
  {
    "code": "96",
    "name": "Papua Barat Daya",
    "slug": "papua-barat-daya",
    "capital": "Sorong",
    "region": "Papua"
  }
];
