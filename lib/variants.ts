export type VariantId = 'material' | 'bengkel' | 'apotek';

export interface ProductUnit {
  name: string;
  factor: number;
}

export interface Product {
  id: string;
  name: string;
  category: string;
  sku: string;
  baseUnit: string;
  basePrice: number;
  units: ProductUnit[];
  batch?: string;
  expiry?: string;
  plate?: string;
}

export interface Variant {
  id: VariantId;
  name: string;
  code: string;
  icon: string;
  tagline: string;
  description: string;
  features: string[];
  accent: string;
  accentSoft: string;
  accentText: string;
  glide: string;
}

export const VARIANTS: Record<VariantId, Variant> = {
  material: {
    id: 'material',
    name: 'Material',
    code: 'MAT',
    icon: 'foundation',
    tagline: 'Toko Bangunan & Material',
    description:
      'Konversi satuan Sak/Ton, Dus/m², Batang/Meter dan pencatatan piutang kontraktor dalam satu alur kasir.',
    features: [
      'Konversi satuan otomatis (Sak, Ton, Batang, Meter, Dus)',
      'Piutang kontraktor & pelanggan langganan',
      'Harga grosir bertingkat per satuan',
      'Struk thermal dengan rincian proyek',
    ],
    accent: '#00288e',
    accentSoft: '#eaedff',
    accentText: '#1e40af',
    glide: 'from-sky-400 to-blue-600',
  },
  bengkel: {
    id: 'bengkel',
    name: 'Bengkel',
    code: 'BKS',
    icon: 'garage',
    tagline: 'Bengkel Servis & Sparepart',
    description:
      'Tagihan jasa servis + sparepart, riwayat plat nomor kendaraan, dan mekanik per transaksi.',
    features: [
      'Billing jasa mekanik + sparepart',
      'Riwayat plat nomor kendaraan',
      'Paket servis & estimasi pengerjaan',
      'Struk thermal dengan data kendaraan',
    ],
    accent: '#006a61',
    accentSoft: '#86f2e4',
    accentText: '#004f48',
    glide: 'from-teal-500 to-emerald-600',
  },
  apotek: {
    id: 'apotek',
    name: 'Apotek',
    code: 'APT',
    icon: 'medication',
    tagline: 'Apotek & Toko Obat',
    description:
      'Pelacakan tanggal kedaluwarsa, nomor batch, dan penanganan resep dokter di setiap transaksi.',
    features: [
      'Peringatan kedaluwarsa & nomor batch',
      'Penanganan resep dokter',
      'Konversi tablet/strip/box',
      'Struk thermal lengkap dengan aturan pakai',
    ],
    accent: '#4c2e00',
    accentSoft: '#FFFBEB',
    accentText: '#92400e',
    glide: 'from-amber-500 to-orange-600',
  },
};

export const VARIANT_LIST: Variant[] = [VARIANTS.material, VARIANTS.bengkel, VARIANTS.apotek];

export function getVariant(id: string): Variant | null {
  return (VARIANTS as Record<string, Variant>)[id] ?? null;
}

export const PRODUCTS: Record<VariantId, Product[]> = {
  material: [
    { id: 'm1', name: 'Semen Tiga Roda 50kg', category: 'Semen', sku: 'SMN-TR50', baseUnit: 'Sak', basePrice: 65000, units: [{ name: 'Sak', factor: 1 }, { name: 'Ton', factor: 20 }] },
    { id: 'm2', name: 'Besi Beton Ulir 10mm', category: 'Besi', sku: 'BSI-UL10', baseUnit: 'Batang', basePrice: 82000, units: [{ name: 'Batang', factor: 1 }, { name: 'Ikat', factor: 12 }] },
    { id: 'm3', name: 'Pasir Bangunan', category: 'Agregat', sku: 'PSR-BGN', baseUnit: 'Kubik', basePrice: 285000, units: [{ name: 'Kubik', factor: 1 }, { name: 'Truk', factor: 7 }] },
    { id: 'm4', name: 'Cat Tembok Dulux 5kg', category: 'Cat', sku: 'CAT-DLX5', baseUnit: 'Pail', basePrice: 185000, units: [{ name: 'Pail', factor: 1 }, { name: 'Dus', factor: 4 }] },
    { id: 'm5', name: 'Keramik Lantai 40x40', category: 'Keramik', sku: 'KRM-4040', baseUnit: 'Dus', basePrice: 58000, units: [{ name: 'Dus', factor: 1 }, { name: 'M2', factor: 1.44 }] },
    { id: 'm6', name: 'Pipa PVC 3 inch', category: 'Plumbing', sku: 'PIP-PVC3', baseUnit: 'Batang', basePrice: 54000, units: [{ name: 'Batang', factor: 1 }, { name: 'Meter', factor: 4 }] },
    { id: 'm7', name: 'Bata Merah Press', category: 'Bata', sku: 'BTA-MRH', baseUnit: 'Buah', basePrice: 950, units: [{ name: 'Buah', factor: 1 }, { name: 'Ratus', factor: 100 }] },
    { id: 'm8', name: 'Semen Mortar 40kg', category: 'Semen', sku: 'SMN-MRT40', baseUnit: 'Sak', basePrice: 72000, units: [{ name: 'Sak', factor: 1 }, { name: 'Ton', factor: 25 }] },
  ],
  bengkel: [
    { id: 'b1', name: 'Ganti Oli Mesin', category: 'Jasa', sku: 'JSA-OLI', baseUnit: 'Jasa', basePrice: 50000, units: [{ name: 'Jasa', factor: 1 }] },
    { id: 'b2', name: 'Servis Rem Lengkap', category: 'Jasa', sku: 'JSA-REM', baseUnit: 'Jasa', basePrice: 85000, units: [{ name: 'Jasa', factor: 1 }] },
    { id: 'b3', name: 'Oli Mesin 1L 10W-40', category: 'Sparepart', sku: 'OLI-10W40', baseUnit: 'Botol', basePrice: 65000, units: [{ name: 'Botol', factor: 1 }, { name: 'Dus', factor: 12 }] },
    { id: 'b4', name: 'Kampas Rem Depan', category: 'Sparepart', sku: 'SPR-KMPD', baseUnit: 'Set', basePrice: 95000, units: [{ name: 'Set', factor: 1 }] },
    { id: 'b5', name: 'Busi Iridium', category: 'Sparepart', sku: 'SPR-BUSI', baseUnit: 'Pcs', basePrice: 35000, units: [{ name: 'Pcs', factor: 1 }, { name: 'Set', factor: 4 }] },
    { id: 'b6', name: 'Ban Tubeless 80/90', category: 'Sparepart', sku: 'BAN-8090', baseUnit: 'Buah', basePrice: 185000, units: [{ name: 'Buah', factor: 1 }] },
    { id: 'b7', name: 'Tune Up Mesin', category: 'Jasa', sku: 'JSA-TUNE', baseUnit: 'Jasa', basePrice: 150000, units: [{ name: 'Jasa', factor: 1 }] },
    { id: 'b8', name: 'Aki Kering 12V', category: 'Sparepart', sku: 'SPR-AKI12', baseUnit: 'Unit', basePrice: 320000, units: [{ name: 'Unit', factor: 1 }] },
  ],
  apotek: [
    { id: 'a1', name: 'Paracetamol 500mg', category: 'Obat Bebas', sku: 'OBT-PAR500', baseUnit: 'Strip', basePrice: 8500, units: [{ name: 'Strip', factor: 1 }, { name: 'Box', factor: 10 }], batch: 'PCT-2601', expiry: '2027-08-31' },
    { id: 'a2', name: 'Amoxicillin 500mg', category: 'Resep', sku: 'OBT-AMX500', baseUnit: 'Strip', basePrice: 18000, units: [{ name: 'Strip', factor: 1 }, { name: 'Box', factor: 10 }], batch: 'AMX-2577', expiry: '2026-11-30' },
    { id: 'a3', name: 'Vitamin C 1000mg', category: 'Vitamin', sku: 'VIT-C1000', baseUnit: 'Strip', basePrice: 22000, units: [{ name: 'Strip', factor: 1 }, { name: 'Botol', factor: 3 }], batch: 'VTC-2612', expiry: '2027-05-31' },
    { id: 'a4', name: 'Tolak Angin Cair', category: 'Herbal', sku: 'HRB-TA', baseUnit: 'Sachet', basePrice: 4500, units: [{ name: 'Sachet', factor: 1 }, { name: 'Dus', factor: 12 }], batch: 'TA-2601', expiry: '2027-01-31' },
    { id: 'a5', name: 'Antasida Doen', category: 'Obat Bebas', sku: 'OBT-ANT', baseUnit: 'Strip', basePrice: 7000, units: [{ name: 'Strip', factor: 1 }], batch: 'ANT-2588', expiry: '2026-06-30' },
    { id: 'a6', name: 'Salep Scabimite', category: 'Resep', sku: 'OBT-SCB', baseUnit: 'Tube', basePrice: 35000, units: [{ name: 'Tube', factor: 1 }], batch: 'SCB-2603', expiry: '2027-09-30' },
    { id: 'a7', name: 'Masker Medis 3 Ply', category: 'Alkes', sku: 'ALK-MSK', baseUnit: 'Box', basePrice: 45000, units: [{ name: 'Box', factor: 1 }, { name: 'Pcs', factor: 0.02 }], batch: 'MSK-2605', expiry: '2028-12-31' },
    { id: 'a8', name: 'Infus NaCl 0.9%', category: 'Alkes', sku: 'ALK-NS', baseUnit: 'Botol', basePrice: 28000, units: [{ name: 'Botol', factor: 1 }, { name: 'Dus', factor: 20 }], batch: 'NS-2609', expiry: '2027-03-31' },
  ],
};

export const CASHIERS = [
  { id: 'k1', name: 'Rina', role: 'Kasir Senior' },
  { id: 'k2', name: 'Dodi', role: 'Kasir' },
  { id: 'k3', name: 'Sari', role: 'Kasir' },
];
