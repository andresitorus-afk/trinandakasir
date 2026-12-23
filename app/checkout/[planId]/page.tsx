import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SiteFooter, SiteHeader } from '../../components/Brand';
import CheckoutForm from '../../components/CheckoutForm';
import { getPlan } from '@/lib/plans';
import { getVariant, type VariantId } from '@/lib/variants';

export const metadata: Metadata = {
  title: 'Checkout Lisensi',
};

export default async function CheckoutPage({
  params,
  searchParams,
}: {
  params: Promise<{ planId: string }>;
  searchParams: Promise<{ variant?: string }>;
}) {
  const { planId } = await params;
  const { variant: variantParam } = await searchParams;
  const plan = getPlan(planId);
  if (!plan) notFound();
  const variant: VariantId = getVariant(variantParam ?? 'material')?.id ?? 'material';

  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-7xl px-4 py-10 md:px-6 md:py-14">
        <nav className="flex items-center gap-1.5 text-xs font-semibold text-on-surface-variant">
          <a href="/" className="hover:text-primary">Beranda</a>
          <span className="material-symbols-outlined text-[14px]">chevron_right</span>
          <a href="/products#harga" className="hover:text-primary">Paket Lisensi</a>
          <span className="material-symbols-outlined text-[14px]">chevron_right</span>
          <span className="text-primary">Checkout {plan.name}</span>
        </nav>
        <div className="mt-4 mb-8">
          <h1 className="text-[32px] leading-10 font-extrabold tracking-tight md:text-[40px] md:leading-12">
            Checkout Lisensi {plan.name}
          </h1>
          <p className="mt-2 max-w-2xl text-[15px] leading-7 text-on-surface-variant">
            Selesaikan pembayaran melalui Midtrans. Setelah settlement, kunci lisensi 16 karakter langsung terbit untuk perangkat Anda.
          </p>
        </div>
        <CheckoutForm planId={plan.id} initialVariant={variant} />
      </main>
      <SiteFooter />
    </>
  );
}
