export interface PalmStageDosage {
  id: string;
  label: string;
  shortLabel: string;
  minKgPerHa: number;
  maxKgPerHa: number;
  method: string;
  soilType: "mineral" | "gambut";
  treesPerHa: number;
  note: string;
}

export interface FaqItem {
  question: string;
  answer: string;
}

export const AGROSAWIT = {
  brandName: "AGROSAWIT",
  tagline: "Premium Water Soluble Fertilizer",
  whatsappNumber: "6285712561698",
  contact: {
    phone: "0857-1256-1698",
    address: "Lion Parcel - Edelweis Pasirlayung",
    mapsUrl: "https://maps.app.goo.gl/fsVL11VKVvZ2fWJUA?g_st=atm",
  },
  specs: {
    formula: "NPK 12 - 6 - 32",
    nitrogen: 12,
    phosphorus: 6,
    potassium: 32,
    netWeightKg: 10,
    sni: "SNI 2803:2012",
    lsp: "LSP-015-IDN",
    registrationNo: "01.03.2025.70",
    npb: "1-105-003-242790-5",
    shelfLife: "5 Tahun",
    extraNutrients: [
      {
        label: "Magnesium (MgO)",
        detail: "Menjaga kehijauan pelepah dan mengoptimalkan fotosintesis",
      },
      {
        label: "Unsur Mikro Lengkap",
        detail: "B, Cu, Zn, Fe, Mo, dan Mn untuk ketahanan pokok sawit",
      },
      {
        label: "Asam Amino & Humic Acid",
        detail: "Pembenah tanah lelah serta perangsang akar dan tunas sawit",
      },
    ],
    soilCompatibility: "Diformulasikan khusus kelapa sawit di lahan mineral maupun lahan gambut",
  },
  media: {
    heroVisual: "/media/hero-sprout.png",
    heroVideo: "",
    productBag: "/media/agrosawit-bag-3d.png",
    productBagFront: "/media/agrosawit-bag-front.png",
    productBagBack: "/media/agrosawit-bag-back.png",
    bentoPlantation: {
      image: "/media/bento-plantation.jpg",
      video: "",
      alt: "Hamparan perkebunan kelapa sawit hijau berkelanjutan saat pagi hari",
    },
    bentoSoluble: {
      image: "/media/bento-soluble.jpg",
      video: "",
      alt: "Kristal pupuk AGROSAWIT yang mudah larut sempurna dalam air",
    },
    bentoHandsSoil: {
      image: "/media/bento-hands-soil.jpg",
      video: "",
      alt: "Tangan petani merawat bibit sawit sehat di atas tanah subur",
    },
    productBanner: {
      image: "/media/product-banner.jpg",
      video: "",
      alt: "Granul pupuk dan tanah subur kelapa sawit",
    },
  },
  heroHighlights: [
    {
      id: "booster",
      title: "Booster TBS Kalium 32%",
      subtitle: "Memadatkan dan menambah bobot buah",
    },
    {
      id: "soluble",
      title: "100% Water Soluble",
      subtitle: "Larut cepat, kocor dan semprot",
    },
    {
      id: "soil",
      title: "Lahan Mineral & Gambut",
      subtitle: "Diperkaya MgO, mikro, dan humic acid",
    },
  ],
  bentoBenefits: [
    {
      id: "soluble",
      title: "Mudah Larut dalam Air",
      description:
        "Formula kristal larut air tanpa endapan sehingga praktis diaplikasikan secara kocor maupun semprot di kebun kelapa sawit.",
    },
    {
      id: "absorption",
      title: "2x Penyerapan Cepat",
      description:
        "Unsur makro (NPK, MgO), mikro lengkap, dan asam amino langsung tersedia bagi akar dan pelepah sawit sehingga meminimalkan pencucian hara.",
    },
    {
      id: "yield",
      title: "Hemat dan Tingkatkan Panen",
      description:
        "Dosis ekonomis 2 sampai 5 kg/ha dengan Kalium 32% membantu pengisian buah, bobot Tandan Buah Segar (TBS), serta mencegah buah rontok.",
    },
  ],
  palmStages: [
    {
      id: "tbm",
      label: "Sawit TBM",
      shortLabel: "TBM (Belum Menghasilkan)",
      minKgPerHa: 2,
      maxKgPerHa: 3,
      method: "Kocor / Semprot",
      soilType: "mineral",
      treesPerHa: 136,
      note: "Untuk pokok sawit muda (1 sampai 3 tahun) agar perakaran kokoh, pelepah hijau seragam, dan siap masuk fase berbuah.",
    },
    {
      id: "tm-mineral",
      label: "TM Lahan Mineral",
      shortLabel: "TM Produktif • Lahan Mineral",
      minKgPerHa: 3,
      maxKgPerHa: 4,
      method: "Kocor / Semprot",
      soilType: "mineral",
      treesPerHa: 136,
      note: "Fokus fase generatif pada tanah mineral untuk memadatkan brondolan, menambah bobot Tandan Buah Segar (TBS), dan mencegah gugur buah.",
    },
    {
      id: "tm-gambut",
      label: "TM Lahan Gambut",
      shortLabel: "TM Produktif • Lahan Gambut",
      minKgPerHa: 4,
      maxKgPerHa: 5,
      method: "Kocor / Semprot",
      soilType: "gambut",
      treesPerHa: 143,
      note: "Dosis optimal di lahan gambut (populasi ~143 pokok/ha) dengan dukungan unsur mikro, MgO, asam amino, dan humic acid.",
    },
  ] as PalmStageDosage[],
  faqs: [
    {
      question:
        "Apa keunggulan pupuk larut air (Water Soluble) AGROSAWIT dibanding pupuk tabur biasa?",
      answer:
        "AGROSAWIT dirancang 100% mudah larut dalam air sehingga unsur haranya terserap hingga 2x lebih cepat oleh akar maupun pelepah kelapa sawit melalui metode kocor atau semprot. Kehilangan hara akibat pencucian air hujan menjadi minimal, dengan dosis hemat 2 sampai 5 kg/ha.",
    },
    {
      question:
        "Mengapa formula NPK 12-6-32 dengan MgO, unsur mikro, dan humic acid tepat untuk kelapa sawit?",
      answer:
        "Kalium 32% bekerja sebagai booster fase pembuahan untuk meningkatkan ukuran, kepadatan, dan bobot Tandan Buah Segar (TBS) sekaligus mencegah buah rontok. Tambahan Magnesium (MgO), unsur mikro (B, Cu, Zn, Fe, Mo, Mn), asam amino, dan humic acid membantu menyuburkan pelepah, memperkuat akar, serta memperbaiki struktur tanah lelah.",
    },
    {
      question:
        "Apakah AGROSAWIT cocok untuk kebun kelapa sawit di lahan gambut sekaligus lahan mineral?",
      answer:
        "Ya. Karena sifatnya larut air dan dilengkapi unsur mikro serta pembenah tanah (humic acid dan asam amino), AGROSAWIT efektif digunakan pada perkebunan kelapa sawit di lahan mineral maupun lahan gambut.",
    },
    {
      question:
        "Bagaimana cara aplikasi dan dosis anjuran AGROSAWIT di kebun kelapa sawit?",
      answer:
        "Sesuai petunjuk resmi pada kemasan, dosis anjuran untuk Kelapa Sawit adalah 2 sampai 5 kg per hektar menyesuaikan umur pokok (TBM atau TM) dan jenis lahan (mineral atau gambut). Larutkan pupuk dalam air bersih lalu aplikasikan secara kocor di piringan akar atau semprot merata pada pagi atau sore hari.",
    },
    {
      question:
        "Apakah AGROSAWIT sudah memiliki standar mutu SNI dan legalitas resmi?",
      answer:
        "Ya. AGROSAWIT memenuhi standar mutu SNI 2803:2012 (LSP-015-IDN), memiliki Nomor Pendaftaran resmi 01.03.2025.70, NPB 1-105-003-242790-5, serta masa edar hingga 5 tahun dengan kemasan karung 10 kg bersegel rapi.",
    },
  ] as FaqItem[],
};

export const WHATSAPP_GENERAL_MESSAGE = [
  "Halo Tim AGROSAWIT,",
  "",
  "Saya mengunjungi website resmi AGROSAWIT dan ingin berkonsultasi mengenai pupuk kelapa sawit NPK 12-6-32 (Water Soluble).",
  "",
  "*Keperluan:*",
  "• Informasi produk & ketersediaan stok",
  "• Rekomendasi dosis untuk kebun sawit",
  "• Penawaran harga / kemitraan distributor",
  "",
  "Mohon informasinya. Terima kasih.",
].join("\n");

export const WHATSAPP_FLOATING_MESSAGE = [
  "Halo Tim AGROSAWIT,",
  "",
  "Saya ingin berkonsultasi mengenai pupuk kelapa sawit AGROSAWIT (NPK 12-6-32 • 10 kg).",
  "",
  "*Data Singkat:*",
  "• Nama: ",
  "• Lokasi Kebun / Usaha: ",
  "• Luas Kebun / Estimasi Kebutuhan: ",
  "",
  "Mohon arahannya. Terima kasih.",
].join("\n");

export function hasConfiguredWhatsApp(): boolean {
  return AGROSAWIT.whatsappNumber.trim().length >= 8;
}

export function buildWhatsAppUrl(message: string): string {
  if (!hasConfiguredWhatsApp()) {
    return "#kemitraan";
  }
  return `https://wa.me/${AGROSAWIT.whatsappNumber}?text=${encodeURIComponent(message)}`;
}
