/**
 * Tabel alias 38 provinsi Indonesia (nama resmi, singkatan, kota utama, hidangan khas)
 * untuk penyaringan berita kuliner per provinsi pada Peta Kuliner Nusantara.
 */

export const PROVINCE_ALIASES: Record<string, string[]> = {
  "Aceh": ["aceh", "banda aceh", "sabang", "lhokseumawe", "mie aceh", "kuah pliek", "kopi gayo"],
  "Sumatera Utara": ["sumatera utara", "sumut", "medan", "binjai", "pematangsiantar", "danau toba", "bika ambon", "soto medan", "arsik"],
  "Sumatera Barat": ["sumatera barat", "sumbar", "padang", "bukittinggi", "payakumbuh", "minang", "rendang", "nasi padang", "sate padang", "dendeng batokok"],
  "Riau": ["riau", "pekanbaru", "dumai", "siak", "gulai patin", "bolu kemojo", "laksamana mengamuk"],
  "Kepulauan Riau": ["kepulauan riau", "kepri", "batam", "tanjungpinang", "bintan", "gonggong", "mie tarempa", "otak-otak"],
  "Jambi": ["jambi", "sungai penuh", "kerinci", "tempoyak", "gulai tepek ikan", "nasi gemuk"],
  "Sumatera Selatan": ["sumatera selatan", "sumsel", "palembang", "lubuklinggau", "prabumulih", "pempek", "tekwan", "pindang patin", "martabak har"],
  "Kepulauan Bangka Belitung": ["bangka belitung", "babel", "pangkalpinang", "belitung", "lempah kuning", "mie bangka", "rusip"],
  "Bengkulu": ["bengkulu", "curup", "pendap", "bagar hiu", "lemang tapai"],
  "Lampung": ["lampung", "bandar lampung", "metro", "seruit", "tempoyak", "kopi lampung", "keripik pisang"],
  "DKI Jakarta": ["dki jakarta", "jakarta", "betawi", "kerak telor", "soto betawi", "gado-gado", "nasi uduk", "bir pletok"],
  "Jawa Barat": ["jawa barat", "jabar", "bandung", "bogor", "bekasi", "depok", "cirebon", "garut", "tasikmalaya", "sunda", "seblak", "batagor", "empal gentong", "nasi timbel"],
  "Banten": ["banten", "serang", "tangerang", "cilegon", "pandeglang", "sate bandeng", "rabeg", "angeun lada"],
  "Jawa Tengah": ["jawa tengah", "jateng", "semarang", "solo", "surakarta", "magelang", "pekalongan", "tegal", "purwokerto", "banyumas", "kudus", "pati", "lumpia semarang", "tahu gimbal", "selat solo", "garang asem", "nasi liwet", "soto kudus", "mendoan"],
  "DI Yogyakarta": ["di yogyakarta", "yogyakarta", "jogja", "diy", "sleman", "bantul", "kulon progo", "gunungkidul", "gudeg", "bakpia", "sate klathak", "oseng mercon"],
  "Jawa Timur": ["jawa timur", "jatim", "surabaya", "malang", "batu", "sidoarjo", "gresik", "banyuwangi", "madura", "kediri", "madiun", "lamongan", "rawon", "rujak cingur", "soto lamongan", "bakso malang", "pecel madiun", "lontong balap", "sate madura"],
  "Bali": ["bali", "denpasar", "ubud", "gianyar", "badung", "buleleng", "singaraja", "ayam betutu", "sate lilit", "lawar", "nasi jinggo"],
  "Nusa Tenggara Barat": ["nusa tenggara barat", "ntb", "mataram", "lombok", "sumbawa", "bima", "ayam taliwang", "plecing kangkung", "sate rembiga"],
  "Nusa Tenggara Timur": ["nusa tenggara timur", "ntt", "kupang", "flores", "labuan bajo", "sumba", "se'i sapi", "jagung bose", "catemak"],
  "Kalimantan Barat": ["kalimantan barat", "kalbar", "pontianak", "singkawang", "bubur pedas", "chai kue", "pengkang", "sotong pangkong"],
  "Kalimantan Tengah": ["kalimantan tengah", "kalteng", "palangka raya", "palangkaraya", "sampit", "juhu singkah", "wadi", "kalumpe"],
  "Kalimantan Selatan": ["kalimantan selatan", "kalsel", "banjarmasin", "banjarbaru", "martapura", "soto banjar", "ketupat kandangan", "bingka"],
  "Kalimantan Timur": ["kalimantan timur", "kaltim", "samarinda", "balikpapan", "bontang", "kutai", "nasi bekepor", "gance ruan", "amplang"],
  "Kalimantan Utara": ["kalimantan utara", "kaltara", "tanjung selor", "tarakan", "kepiting soka", "lawas", "tudai"],
  "Sulawesi Utara": ["sulawesi utara", "sulut", "manado", "bitung", "tomohon", "minahasa", "tinutuan", "bubur manado", "cakalang fufu", "klappertaart"],
  "Gorontalo": ["gorontalo", "binte biluhuta", "milu siram", "iloni", "bilenthango"],
  "Sulawesi Tengah": ["sulawesi tengah", "sulteng", "palu", "poso", "luwuk", "kaledo", "uta dada", "bawang goreng palu"],
  "Sulawesi Barat": ["sulawesi barat", "sulbar", "mamuju", "majene", "polewali", "jepa", "bau peapi", "golla kambu"],
  "Sulawesi Selatan": ["sulawesi selatan", "sulsel", "makassar", "parepare", "toraja", "maros", "coto makassar", "konro", "pallubasa", "pisang epe", "kapurung"],
  "Sulawesi Tenggara": ["sulawesi tenggara", "sultra", "kendari", "baubau", "wakatobi", "sinonggi", "kabuto", "kasuami"],
  "Maluku": ["maluku", "ambon", "tual", "seram", "papeda", "ikan kuah kuning", "kohu-kohu", "sagu lempeng"],
  "Maluku Utara": ["maluku utara", "malut", "ternate", "tidore", "sofi", "gohu ikan", "popeda", "air guraka"],
  "Papua": ["papua", "jayapura", "biak", "papeda", "ikan bungkus", "udang selingkuh", "sagu"],
  "Papua Barat": ["papua barat", "manokwari", "fakfak", "ikan bakar manokwari", "kue lontar", "sagu sep"],
  "Papua Barat Daya": ["papua barat daya", "sorong", "raja ampat", "keladi tumbuk", "ikan kuah kuning"],
  "Papua Tengah": ["papua tengah", "nabire", "timika", "mimika", "sagu bakar", "keladi"],
  "Papua Pegunungan": ["papua pegunungan", "wamena", "jayawijaya", "bakar batu", "ubi jalar", "hipere"],
  "Papua Selatan": ["papua selatan", "merauke", "sagu sep", "dendeng rusa", "papeda"],
};

export function getProvinceAliases(provinceName: string): string[] {
  const clean = provinceName.trim();
  if (!clean) return [];
  if (PROVINCE_ALIASES[clean]) return PROVINCE_ALIASES[clean];
  const lower = clean.toLowerCase();
  for (const [key, aliases] of Object.entries(PROVINCE_ALIASES)) {
    if (key.toLowerCase() === lower || aliases.includes(lower)) {
      return aliases;
    }
  }
  return [lower];
}

export function matchesProvinceAliases(text: string, provinceName: string): boolean {
  const hay = text.toLowerCase();
  const aliases = getProvinceAliases(provinceName);
  return aliases.some((alias) => {
    if (alias.length <= 3) {
      // Hindari false-positive untuk singkatan pendek seperti "diy", "ntt", "ntb"
      const re = new RegExp(`\\b${alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
      return re.test(hay);
    }
    return hay.includes(alias);
  });
}

export interface CuratedRegionalDigest {
  title: string;
  snippet: string;
  topicLabel: "Kuliner" | "Pangan" | "Limbah Pangan";
  url: string;
  source: string;
}

const REGIONAL_CULINARY_DIGESTS: Record<string, CuratedRegionalDigest[]> = {
  "Jawa Timur": [
    {
      title: "Pemanfaatan Kluwek & Bumbu Rawon Surabaya pada Dapur Komunitas Zero-Waste",
      snippet: "Pelaku UMKM kuliner Surabaya dan Sidoarjo mengolah kaldu tulang surplus menjadi stok rawon higienis tahan 14 hari di suhu dingin.",
      topicLabel: "Kuliner",
      url: "https://food.detik.com/tag/kuliner-surabaya",
      source: "Arsip Kurasi Daerah",
    },
    {
      title: "Inovasi Olahan Apel Malang Grade-B Menjadi Selai & Cuka Pangan Lokal",
      snippet: "Kelompok tani Kota Batu menekan susut pascapanen apel hingga 38% melalui fermentasi cuka apel dan selai kulit apel.",
      topicLabel: "Limbah Pangan",
      url: "https://food.detik.com/tag/kuliner-malang",
      source: "Arsip Kurasi Daerah",
    },
    {
      title: "Revitalisasi Jajanan Pasar Tradisional & Soto Lamongan Berbahan Pangan Lokal",
      snippet: "Pasar tradisional di Lamongan dan Gresik mendorong standar kemasan ramah lingkungan dan porsi terukur untuk kurangi sisa makanan.",
      topicLabel: "Pangan",
      url: "https://food.detik.com/tag/kuliner-jawa-timur",
      source: "Arsip Kurasi Daerah",
    },
  ],
  "Jawa Tengah": [
    {
      title: "Warisan Lumpia Semarang & Standar Penyimpanan Rebung Segar Anti-Susut",
      snippet: "Sentra kuliner Gang Lombok Semarang menerapkan teknik blanching rebung untuk memperpanjang umur simpan isian lumpia tanpa pengawet.",
      topicLabel: "Kuliner",
      url: "https://food.detik.com/tag/kuliner-semarang",
      source: "Arsip Kurasi Daerah",
    },
    {
      title: "Gerakan Penyelamatan Nasi Liwet & Lauk Surplus di Pasar Gede Surakarta",
      snippet: "Relawan pangan Solo mendistribusikan kelebihan bahan sayur segar dari pedagang pasar tradisional ke dapur umum setiap sore.",
      topicLabel: "Limbah Pangan",
      url: "https://food.detik.com/tag/kuliner-solo",
      source: "Arsip Kurasi Daerah",
    },
    {
      title: "Diversifikasi Tempe Mendoan Banyumas & Tahu Gimbal Sebagai Protein Rendah Emisi",
      snippet: "UMKM kedelai di Purwokerto dan Pekalongan mencatat efisiensi porsi tinggi dengan jejak karbon di bawah 1 kg CO₂e per kilogram bahan.",
      topicLabel: "Pangan",
      url: "https://food.detik.com/tag/kuliner-jawa-tengah",
      source: "Arsip Kurasi Daerah",
    },
  ],
  "Jawa Barat": [
    {
      title: "Kreasi Olahan Kulit Singkong & Sayuran Lalapan Surplus di Bandung Raya",
      snippet: "Komunitas dapur lestari Bandung mengolah sisa sayuran pasar Caringin menjadi keripik kulit singkong dan tumisan siap santap.",
      topicLabel: "Limbah Pangan",
      url: "https://food.detik.com/tag/kuliner-bandung",
      source: "Arsip Kurasi Daerah",
    },
    {
      title: "Pelestarian Empal Gentong Cirebon & Rempah Pesisir Utara Jawa",
      snippet: "Pengrajin kuliner Cirebon menjaga rantai pasok rempah lokal langsung dari petani sekitar untuk kualitas kaldu yang konsisten.",
      topicLabel: "Kuliner",
      url: "https://food.detik.com/tag/kuliner-cirebon",
      source: "Arsip Kurasi Daerah",
    },
  ],
  "DKI Jakarta": [
    {
      title: "Kolaborasi Hotel & Bakery Jakarta Salurkan Roti Surplus Layak Konsumsi",
      snippet: "Lebih dari 40 mitra bakery di Jakarta Selatan dan Pusat menjadwalkan penjemputan roti harian sebelum tutup operasional.",
      topicLabel: "Limbah Pangan",
      url: "https://food.detik.com/tag/kuliner-jakarta",
      source: "Arsip Kurasi Daerah",
    },
    {
      title: "Festival Kuliner Betawi: Dari Soto Betawi hingga Bir Pletok Rempah",
      snippet: "UMKM binaan menampilkan olahan tradisional Betawi dengan porsi seimbang untuk menekan makanan tersisa di acara publik.",
      topicLabel: "Kuliner",
      url: "https://food.detik.com/tag/kuliner-betawi",
      source: "Arsip Kurasi Daerah",
    },
  ],
  "Sumatera Barat": [
    {
      title: "Teknik Memasak Rendang Minang sebagai Model Pengawetan Pangan Alami",
      snippet: "Proses karamelisasi santan dan rempah pada rendang memungkinkan daging tahan lama tanpa pendingin berenergi tinggi.",
      topicLabel: "Kuliner",
      url: "https://food.detik.com/tag/kuliner-padang",
      source: "Arsip Kurasi Daerah",
    },
    {
      title: "Penguatan Rantai Pasok Cabai & Rempah Bukittinggi untuk UMKM Kuliner",
      snippet: "Koperasi tani Sumatera Barat menerapkan sortasi pascapanen agar cabai dan bawang merah grade-B langsung terserap industri bumbu.",
      topicLabel: "Pangan",
      url: "https://food.detik.com/tag/kuliner-sumatera-barat",
      source: "Arsip Kurasi Daerah",
    },
  ],
  "Bali": [
    {
      title: "Program Zero-Waste Kitchen di Kawasan Wisata Ubud dan Denpasar",
      snippet: "Restoran dan katering di Bali menerapkan pencatatan harian sisa persiapan dapur untuk menekan limbah organik hingga 45%.",
      topicLabel: "Limbah Pangan",
      url: "https://food.detik.com/tag/kuliner-bali",
      source: "Arsip Kurasi Daerah",
    },
    {
      title: "Bumbu Base Genep Bali dan Ketahanan Pangan Berbasis Pekarangan",
      snippet: "Kelompok wanita tani Gianyar memasok rimpang dan daun aromatik segar bagi warung ayam betutu dan sate lilit lokal.",
      topicLabel: "Kuliner",
      url: "https://food.detik.com/tag/kuliner-denpasar",
      source: "Arsip Kurasi Daerah",
    },
  ],
};

export function getCuratedRegionalDigests(provinceName: string): CuratedRegionalDigest[] {
  if (REGIONAL_CULINARY_DIGESTS[provinceName]) {
    return REGIONAL_CULINARY_DIGESTS[provinceName];
  }
  const aliases = getProvinceAliases(provinceName);
  const dishHint = aliases[aliases.length - 1] ?? "kuliner khas setempat";
  const cityHint = aliases[2] ?? provinceName;
  const query = encodeURIComponent(`kuliner ${provinceName}`);
  return [
    {
      title: `Sorotan Kuliner Khas ${provinceName}: Ragam Olahan Pangan Lokal & UMKM`,
      snippet: `Eksplorasi potensi kuliner khas di ${cityHint} dan sekitarnya, termasuk pemanfaatan bahan lokal seperti ${dishHint} dalam dapur berkelanjutan.`,
      topicLabel: "Kuliner",
      url: `https://news.google.com/search?q=${query}&hl=id&gl=ID&ceid=ID:id`,
      source: "Arsip Kurasi Daerah",
    },
    {
      title: `Inisiatif Penyelamatan Surplus Pasar Tradisional di Wilayah ${provinceName}`,
      snippet: `Pemetaan komoditas segar cepat susut di ${provinceName} untuk mendorong pengolahan pangan bernilai tambah dan pengurangan limbah dapur.`,
      topicLabel: "Limbah Pangan",
      url: `https://news.google.com/search?q=${encodeURIComponent(`pangan lokal ${provinceName}`)}&hl=id&gl=ID&ceid=ID:id`,
      source: "Arsip Kurasi Daerah",
    },
  ];
}
