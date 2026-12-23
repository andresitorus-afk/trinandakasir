import type { Metadata } from 'next';
import Link from 'next/link';
import { SiteFooter, SiteHeader } from '../components/Brand';
import PricingTable from '../components/PricingTable';
import DownloadMatrix from '../components/DownloadMatrix';
import { PRODUCTS, VARIANT_LIST } from '@/lib/variants';
import { formatRupiah } from '@/lib/plans';

export const metadata: Metadata = {
  title: 'Katalog Varian & Harga',
  description: 'Bandingkan varian TrinandaKasir untuk Material, Bengkel, dan Apotek. Unduh PWA/APK dan pilih paket lisensi.',
};

export default function ProductsPage() {
  return (
    <>
      <SiteHeader />
      <main>
        <section className="border-b border-surface-high bg-surface-lowest">
          <div className="mx-auto max-w-7xl px-4 py-12 md:px-6">
            <span className="pill bg-surface-container text-primary">
              <span className="material-symbols-outlined text-[14px]">storefront</span>
              Katalog Varian
            </span>
            <h1 className="mt-3 text-[32px] leading-10 font-extrabold tracking-tight md:text-[40px] md:leading-12">
              Pilih varian yang paling pas untuk toko Anda.
            </h1>
            <p className="mt-3 max-w-2xl text-[15px] leading-7 text-on-surface-variant">
              Semua varian berbagi mesin kasir offline yang sama — perbedaannya ada pada satuan, alur transaksi, dan data khusus industri.
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-14 md:px-6">
          <div className="grid gap-6 lg:grid-cols-3">
            {VARIANT_LIST.map((v) => (
              <article key={v.id} className="card flex flex-col overflow-hidden">
                <div className="p-6 text-white" style={{ background: `linear-gradient(135deg, ${v.accent} 0%, ${v.accentText} 100%)` }}>
                  <div className="flex items-center justify-between">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15">
                      <span className="material-symbols-outlined text-[24px]">{v.icon}</span>
                    </span>
                    <span className="font-mono text-[11px] font-semibold tracking-wider text-white/70 uppercase">TRN8-{v.code}#</span>
                  </div>
                  <h2 className="mt-4 text-[22px] leading-7 font-bold">TrinandaKasir {v.name}</h2>
                  <p className="mt-0.5 text-sm text-white/80">{v.tagline}</p>
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <p className="text-sm leading-[22px] text-on-surface-variant">{v.description}</p>
                  <ul className="mt-4 space-y-2.5">
                    {v.features.map((f) => (
                      <li key={f} className="flex gap-2 text-sm text-on-surface">
                        <span className="material-symbols-outlined mt-0.5 text-[17px]" style={{ color: v.accentText }}>
                          check_circle
                        </span>
                        {f}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-6 rounded-xl border border-surface-high bg-surface p-3.5">
                    <p className="text-[11px] font-bold tracking-wide text-on-surface-variant uppercase">Contoh item katalog</p>
                    <div className="mt-2 space-y-1.5">
                      {PRODUCTS[v.id].slice(0, 3).map((p) => (
                        <div key={p.id} className="flex items-center justify-between gap-2 text-[12px]">
                          <span className="truncate font-medium">{p.name}</span>
                          <span className="shrink-0 font-mono text-on-surface-variant">
                            {formatRupiah(p.basePrice)}/{p.baseUnit}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="mt-5 flex gap-2">
                    <Link href={`/checkout/perpetual?variant=${v.id}`} className="btn btn-primary flex-1">
                      Beli Lisensi
                    </Link>
                    <Link href={`/pos/${v.id}`} className="btn btn-outline">
                      Buka Kasir
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="border-y border-surface-high bg-surface-lowest py-14">
          <div className="mx-auto max-w-7xl px-4 md:px-6">
            <h2 className="text-[24px] leading-8 font-bold tracking-tight md:text-[28px] md:leading-9">Perbandingan fitur</h2>
            <div className="card mt-6 overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead className="bg-surface-container text-[12px] font-bold tracking-wide text-on-surface-variant uppercase">
                  <tr>
                    <th className="px-5 py-3.5">Kemampuan</th>
                    {VARIANT_LIST.map((v) => (
                      <th key={v.id} className="px-5 py-3.5">{v.name}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-high">
                  {[
                    ['Konversi satuan (Sak/Ton, Dus/m², Batang/Meter)', true, false, true],
                    ['Piutang kontraktor', true, false, false],
                    ['Jasa mekanik + sparepart', false, true, false],
                    ['Riwayat plat nomor kendaraan', false, true, false],
                    ['Kedaluwarsa & nomor batch', false, false, true],
                    ['Resep dokter', false, false, true],
                    ['Struk thermal 58mm/80mm + footer Trinanda', true, true, true],
                    ['100% offline + SHA-256 lock', true, true, true],
                  ].map(([label, ...cols]) => (
                    <tr key={String(label)}>
                      <td className="px-5 py-3.5 font-medium">{label}</td>
                      {cols.map((ok, i) => (
                        <td key={i} className="px-5 py-3.5">
                          {ok ? (
                            <span className="material-symbols-outlined text-[19px] text-status-emerald">check_circle</span>
                          ) : (
                            <span className="material-symbols-outlined text-[19px] text-on-surface-variant/30">remove</span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-14 md:px-6" id="download">
          <DownloadMatrix />
        </section>

        <section className="border-t border-surface-high bg-surface-lowest py-14" id="harga">
          <div className="mx-auto max-w-7xl px-4 md:px-6">
            <div className="mr-auto mb-8 max-w-2xl">
              <p className="font-mono text-xs font-semibold tracking-widest text-primary uppercase">Harga &amp; Lisensi</p>
              <h2 className="mt-1 text-[28px] leading-9 font-bold tracking-tight md:text-[32px] md:leading-10">
                Paket yang sama untuk semua varian.
              </h2>
              <p className="mt-2 text-sm leading-6 text-on-surface-variant">
                Varian dapat dipilih saat checkout. Harga sudah termasuk PPN dan biaya aktivasi.
              </p>
            </div>
            <PricingTable />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
