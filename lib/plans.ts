export type PlanId = 'monthly' | 'annual' | 'perpetual';

export interface Plan {
  id: PlanId;
  name: string;
  price: number;
  durationDays: number | null;
  period: string;
  badge?: string;
  perks: string[];
}

export const PLANS: Record<PlanId, Plan> = {
  monthly: {
    id: 'monthly',
    name: 'Bulanan',
    price: 49000,
    durationDays: 30,
    period: '30 hari',
    perks: [
      '1 lisensi untuk 1 perangkat',
      'Semua fitur varian industri',
      'Update gratis selama aktif',
      'Cetak struk thermal 58mm/80mm',
    ],
  },
  annual: {
    id: 'annual',
    name: 'Tahunan',
    price: 490000,
    durationDays: 365,
    period: 'per tahun',
    badge: 'Hemat 17% + Promo Tablet Android',
    perks: [
      '1 lisensi untuk 1 perangkat',
      'Hemat Rp 98.000 vs bulanan',
      'Bonus lisensi Android Tablet (promo)',
      'Prioritas dukungan teknis 24/7',
      'Update gratis selama aktif',
    ],
  },
  perpetual: {
    id: 'perpetual',
    name: 'Perpetual',
    price: 499000,
    durationDays: null,
    period: 'sekali bayar',
    badge: 'Lifetime License',
    perks: [
      'Lisensi seumur hidup untuk 1 perangkat',
      'Tanpa biaya berulang',
      'Semua fitur varian industri',
      '3x reset hardware gratis',
      'Dukungan teknis 24/7',
    ],
  },
};

export const PLAN_LIST: Plan[] = [PLANS.monthly, PLANS.annual, PLANS.perpetual];

export function getPlan(id: string): Plan | null {
  return (PLANS as Record<string, Plan>)[id] ?? null;
}

export function formatRupiah(n: number): string {
  return 'Rp ' + Math.round(n).toLocaleString('id-ID');
}
