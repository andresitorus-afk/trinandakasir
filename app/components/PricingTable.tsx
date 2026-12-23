import Link from 'next/link';
import { PLAN_LIST, formatRupiah } from '@/lib/plans';

export default function PricingTable({ compact = false }: { compact?: boolean }) {
  return (
    <div className="grid gap-5 md:grid-cols-3">
      {PLAN_LIST.map((plan) => {
        const featured = plan.id === 'annual';
        return (
          <div
            key={plan.id}
            className={`card relative flex flex-col p-6 ${featured ? 'border-primary-container ring-2 ring-primary-container/15' : ''}`}
          >
            {plan.badge && (
              <span
                className={`pill absolute -top-3 left-5 ${
                  featured ? 'bg-amber-surface text-tertiary ring-1 ring-tertiary/15' : 'bg-surface-container text-primary'
                }`}
              >
                <span className="material-symbols-outlined text-[14px]">{featured ? 'star' : 'verified'}</span>
                {plan.badge}
              </span>
            )}
            <p className="text-[13px] font-bold tracking-wide text-on-surface-variant uppercase">TrinandaKasir {plan.name}</p>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-[34px] leading-none font-extrabold tracking-tight">{formatRupiah(plan.price)}</span>
              <span className="text-[13px] text-on-surface-variant">/ {plan.period}</span>
            </div>
            <p className="mt-2 font-mono text-[11px] text-on-surface-variant">
              {plan.durationDays ? `Masa aktif ${plan.durationDays} hari` : 'Tanpa tanggal kedaluwarsa'}
            </p>
            <ul className="mt-5 flex-1 space-y-2.5 text-sm text-on-surface-variant">
              {plan.perks.map((perk) => (
                <li key={perk} className="flex gap-2">
                  <span className="material-symbols-outlined mt-0.5 text-[17px] text-status-emerald">check_circle</span>
                  <span>{perk}</span>
                </li>
              ))}
            </ul>
            {!compact && (
              <Link href={`/checkout/${plan.id}`} className={`btn mt-6 w-full ${featured ? 'btn-primary' : 'btn-outline'}`}>
                Pilih Paket {plan.name}
                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </Link>
            )}
          </div>
        );
      })}
    </div>
  );
}
