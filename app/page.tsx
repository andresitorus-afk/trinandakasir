import Link from 'next/link';
import { SiteFooter, SiteHeader } from './components/Brand';
import ReceiptSim from './components/ReceiptSim';
import PricingTable from './components/PricingTable';
import DownloadMatrix from './components/DownloadMatrix';
import { VARIANT_LIST } from '@/lib/variants';

export default function HomePage() {
  return (
    <>
      <SiteHeader />

      <div className="border-b border-surface-high bg-brand-navy text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 text-[11px] font-semibold tracking-wide md:px-6">
          <span className="flex items-center gap-2">
            <span className="h-2 w-2 animate-pulse rounded-full bg-status-emerald" />
            <span className="text-status-emerald">OFFLINE ENGINE SIAP</span>
            <span className="text-white/40">·</span>
            <span className="text-white/75">SQLite / IndexedDB Lokal</span>
            <span className="hidden text-white/40 sm:inline">·</span>
            <span className="hidden text-white/75 sm:inline">SHA-256 Hardware Lock</span>
          </span>
          <span className="font-mono text-white/60">v1.0.0 · 58mm/80mm Thermal</span>
        </div>
      </div>

      <main>
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute top-0 right-0 h-[480px] w-[480px] translate-x-1/3 -translate-y-1/3 rounded-full bg-primary-container/10 blur-3xl" />
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-14 md:px-6 lg:grid-cols-12 lg:py-20">
            <div className="lg:col-span-7">
              <span className="pill bg-surface-container text-primary">
                <span className="material-symbols-outlined text-[14px]">bolt</span>
                Tiga berkat untuk toko Anda
              </span>
              <h1 className="mt-4 text-[36px] leading-[1.1] font-extrabold tracking-[-0.02em] sm:text-[44px] lg:text-[52px]">
                Kasir Jalan Terus <span className="text-primary-container">Walau Internet Putus.</span>
              </h1>
              <p className="mt-5 max-w-xl text-[16px] leading-[26px] text-on-surface-variant">
                TrinandaKasir adalah POS offline-first untuk <strong className="text-on-surface">Material</strong>,{' '}
                <strong className="text-on-surface">Bengkel</strong>, dan <strong className="text-on-surface">Apotek</strong>. Satu
                lisensi, tersimpan lokal di perangkat, struk thermal tercetak dalam sekejap — tanpa langganan cloud yang mencekik.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link href="/products#harga" className="btn btn-primary px-5 py-3 text-sm">
                  <span className="material-symbols-outlined text-[19px]">shopping_cart</span>
                  Lihat Paket Lisensi
                </Link>
                <Link href="/products" className="btn btn-outline px-5 py-3 text-sm">
                  Jelajahi 3 Varian
                  <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                </Link>
              </div>
              <dl className="mt-9 grid max-w-lg grid-cols-3 gap-4">
                {[
                  { big: '100%', small: 'Offline di perangkat', icon: 'cloud_off' },
                  { big: '0s', small: 'Latency transaksi', icon: 'speed' },
                  { big: 'SHA-256', small: 'Hardware lock', icon: 'security' },
                ].map((m) => (
                  <div key={m.big} className="rounded-xl border border-surface-high bg-surface-lowest px-4 py-3.5">
                    <span className="material-symbols-outlined text-[20px] text-primary-container">{m.icon}</span>
                    <dt className="mt-1.5 text-lg font-extrabold tracking-tight">{m.big}</dt>
                    <dd className="text-[11px] leading-4 text-on-surface-variant">{m.small}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div className="lg:col-span-5">
              <ReceiptSim />
            </div>
          </div>
        </section>

        <section className="border-y border-surface-high bg-surface-lowest py-16">
          <div className="mx-auto max-w-7xl px-4 md:px-6">
            <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-mono text-xs font-semibold tracking-widest text-primary uppercase">3 Varian Industri</p>
                <h2 className="mt-1 text-[28px] leading-9 font-bold tracking-tight md:text-[32px] md:leading-10">
                  Satu aplikasi, tiga keahlian.
                </h2>
              </div>
              <Link href="/products" className="btn btn-outline">
                Bandingkan fitur
                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </Link>
            </div>
            <div className="grid gap-5 md:grid-cols-3">
              {VARIANT_LIST.map((v) => (
                <article key={v.id} className="card flex flex-col p-6">
                  <div className="flex items-center justify-between">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl" style={{ background: v.accentSoft, color: v.accentText }}>
                      <span className="material-symbols-outlined text-[24px]">{v.icon}</span>
                    </span>
                    <span className="font-mono text-[11px] font-semibold tracking-wider text-on-surface-variant uppercase">
                      TRN8-{v.code}#
                    </span>
                  </div>
                  <h3 className="mt-4 text-[18px] leading-6 font-semibold">TrinandaKasir {v.name}</h3>
                  <p className="mt-0.5 text-xs font-semibold text-on-surface-variant">{v.tagline}</p>
                  <p className="mt-3 flex-1 text-sm leading-[22px] text-on-surface-variant">{v.description}</p>
                  <div className="mt-5 flex flex-wrap gap-2">
                    <Link href={`/checkout/perpetual?variant=${v.id}`} className="btn btn-primary flex-1">
                      Beli Lisensi
                    </Link>
                    <Link href={`/pos/${v.id}`} className="btn btn-outline">
                      Demo
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-16 md:px-6" id="download">
          <DownloadMatrix />
        </section>

        <section className="border-y border-surface-high bg-surface-lowest py-16" id="harga">
          <div className="mx-auto max-w-7xl px-4 md:px-6">
            <div className="mx-auto mb-10 max-w-2xl text-center">
              <p className="font-mono text-xs font-semibold tracking-widest text-primary uppercase">Paket Lisensi</p>
              <h2 className="mt-1 text-[28px] leading-9 font-bold tracking-tight md:text-[32px] md:leading-10">
                Bayar sekali, kasir jalan bertahun-tahun.
              </h2>
              <p className="mt-2 text-sm leading-6 text-on-surface-variant">
                Pembayaran aman via Midtrans (QRIS, Virtual Account, Gerai Retail). Lisensi 16 karakter dikirim otomatis setelah pembayaran sukses.
              </p>
            </div>
            <PricingTable />
            <p className="mt-6 text-center text-xs text-on-surface-variant">
              Setiap lisensi terikat ke 1 perangkat (SHA-256) dengan 3x reset hardware gratis melalui Portal Pengelola.
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-16 md:px-6">
          <div className="overflow-hidden rounded-2xl bg-brand-navy px-6 py-10 text-white md:px-12">
            <div className="flex flex-wrap items-center justify-between gap-6">
              <div className="max-w-xl">
                <p className="font-mono text-xs font-semibold tracking-widest text-sky-300 uppercase">Siap mulai?</p>
                <h2 className="mt-2 text-[26px] leading-8 font-bold tracking-tight md:text-[32px] md:leading-10">
                  Amankan lisensi Anda hari ini, kasir besok langsung jalan.
                </h2>
                <p className="mt-2 text-sm leading-6 text-white/70">
                  Aktivasi kurang dari 2 menit. Tidak perlu kartu kredit untuk mencoba simulasi di halaman produk.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link href="/products#harga" className="btn btn-emerald px-5 py-3 text-sm">
                  Beli Lisensi Sekarang
                </Link>
                <Link href="/login" className="btn border border-white/20 bg-white/5 px-5 py-3 text-sm text-white hover:bg-white/10">
                  Portal Pengelola
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
