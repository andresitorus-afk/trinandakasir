'use client';

import { useState } from 'react';
import Link from 'next/link';
import { getPlan, formatRupiah, type PlanId } from '@/lib/plans';
import { VARIANT_LIST, getVariant, type VariantId } from '@/lib/variants';

declare global {
  interface Window {
    snap?: {
      pay: (token: string, callbacks: Record<string, (result: Record<string, unknown>) => void>) => void;
    };
  }
}

interface OrderStatus {
  order_id: string;
  status: 'pending' | 'paid' | 'failed' | 'expired';
  license_key: string | null;
  plan_id: string;
  variant: VariantId;
  store_name: string;
  amount: number;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function loadSnapScript(clientKey: string): Promise<void> {
  if (window.snap) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>('script[data-trinanda-snap]');
    if (existing) {
      existing.addEventListener('load', () => resolve());
      existing.addEventListener('error', () => reject(new Error('Gagal memuat Midtrans Snap.')));
      return;
    }
    const s = document.createElement('script');
    s.src =
      process.env.NEXT_PUBLIC_MIDTRANS_IS_PRODUCTION === 'true'
        ? 'https://app.midtrans.com/snap/snap.js'
        : 'https://app.sandbox.midtrans.com/snap/snap.js';
    s.setAttribute('data-client-key', clientKey);
    s.setAttribute('data-trinanda-snap', '1');
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('Gagal memuat Midtrans Snap. Periksa koneksi internet Anda.'));
    document.body.appendChild(s);
  });
}

async function pollOrder(orderId: string, tries = 15): Promise<OrderStatus | null> {
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(`/api/license?order_id=${encodeURIComponent(orderId)}`, { cache: 'no-store' });
      if (res.ok) {
        const j = (await res.json()) as { order: OrderStatus };
        if (j.order.status !== 'pending') return j.order;
      }
    } catch {
      // coba lagi
    }
    await sleep(2000);
  }
  return null;
}

export default function CheckoutForm({ planId, initialVariant }: { planId: PlanId; initialVariant: VariantId }) {
  const plan = getPlan(planId)!;
  const [variant, setVariant] = useState<VariantId>(initialVariant);
  const [form, setForm] = useState({ storeName: '', ownerName: '', email: '', whatsapp: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [paidOrder, setPaidOrder] = useState<OrderStatus | null>(null);
  const [copied, setCopied] = useState(false);

  const clientKey = process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY ?? '';
  const variantInfo = getVariant(variant)!;

  const setField = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const openSnap = async (token: string, orderId: string) => {
    await loadSnapScript(clientKey);
    if (!window.snap) throw new Error('Midtrans Snap tidak tersedia.');
    window.snap.pay(token, {
      onSuccess: async () => {
        setNotice('Pembayaran diterima. Menyiapkan lisensi Anda...');
        const order = await pollOrder(orderId, 15);
        if (order?.status === 'paid' && order.license_key) {
          setPaidOrder(order);
        } else {
          setNotice('Pembayaran tercatat. Lisensi sedang diproses — cek Portal Pengelola beberapa saat lagi.');
        }
        setBusy(false);
      },
      onPending: async () => {
        setNotice('Menunggu pembayaran Anda. Selesaikan pembayaran lalu lisensi muncul otomatis.');
        const order = await pollOrder(orderId, 5);
        if (order?.status === 'paid' && order.license_key) setPaidOrder(order);
        setBusy(false);
      },
      onError: () => {
        setError('Pembayaran gagal. Silakan coba metode lain atau ulangi.');
        setBusy(false);
      },
      onClose: () => {
        setNotice('Jendela pembayaran ditutup. Order Anda tetap tersimpan dan bisa dilanjutkan dari halaman ini.');
        setBusy(false);
      },
    });
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    if (!form.storeName.trim() || !form.ownerName.trim() || !form.whatsapp.trim()) {
      setError('Lengkapi semua data pemesanan terlebih dahulu.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError('Masukkan alamat email yang valid.');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ planId: plan.id, variant, ...form }),
      });
      const j = (await res.json()) as { token?: string; orderId?: string; redirectUrl?: string; error?: string };
      if (!res.ok || !j.token || !j.orderId) throw new Error(j.error || 'Gagal membuat transaksi.');
      if (clientKey) {
        setNotice(`Order ${j.orderId} dibuat. Membuka Midtrans Snap...`);
        await openSnap(j.token, j.orderId);
      } else if (j.redirectUrl) {
        // ponytail: tanpa client key, pakai halaman Snap hosted via redirect_url
        setNotice(`Order ${j.orderId} dibuat. Mengalihkan ke halaman pembayaran Midtrans...`);
        window.location.href = j.redirectUrl;
      } else {
        throw new Error('Midtrans tidak mengembalikan URL pembayaran.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan.');
      setBusy(false);
    }
  };

  const copyKey = async () => {
    if (!paidOrder?.license_key) return;
    try {
      await navigator.clipboard.writeText(paidOrder.license_key);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore
    }
  };

  return (
    <>
      <div className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
        <form onSubmit={submit} className="card p-6 md:p-8">
          <h2 className="text-[22px] leading-7 font-bold">Data Toko &amp; Pemilik</h2>
          <p className="mt-1 text-sm text-on-surface-variant">
            Lisensi akan dikirim ke email dan WhatsApp yang Anda masukkan.
          </p>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="storeName">Nama Toko / Usaha</label>
              <input id="storeName" className="input" placeholder="Toko Bangunan Jaya" value={form.storeName} onChange={(e) => setField('storeName', e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="ownerName">Nama Pemilik</label>
              <input id="ownerName" className="input" placeholder="Budi Santoso" value={form.ownerName} onChange={(e) => setField('ownerName', e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="email">Email Bisnis</label>
              <input id="email" type="email" className="input" placeholder="budi@tokojaya.id" value={form.email} onChange={(e) => setField('email', e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="whatsapp">Nomor WhatsApp</label>
              <input id="whatsapp" type="tel" className="input font-mono" placeholder="081234567890" value={form.whatsapp} onChange={(e) => setField('whatsapp', e.target.value)} />
            </div>
          </div>

          <h2 className="mt-8 text-[22px] leading-7 font-bold">Pilih Varian</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {VARIANT_LIST.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setVariant(v.id)}
                className={`cursor-pointer rounded-xl border p-4 text-left transition ${
                  variant === v.id ? 'border-primary-container bg-surface-container ring-2 ring-primary-container/20' : 'border-surface-high bg-surface-lowest hover:bg-surface'
                }`}
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-lg" style={{ background: v.accentSoft, color: v.accentText }}>
                  <span className="material-symbols-outlined text-[20px]">{v.icon}</span>
                </span>
                <p className="mt-2.5 text-sm font-bold">{v.name}</p>
                <p className="mt-0.5 text-[11px] leading-4 text-on-surface-variant">{v.tagline}</p>
              </button>
            ))}
          </div>

          {error && (
            <div className="mt-5 flex items-start gap-2 rounded-lg bg-error-container px-4 py-3 text-sm font-medium text-error">
              <span className="material-symbols-outlined text-[19px]">error</span>
              {error}
            </div>
          )}
          {notice && (
            <div className="mt-5 flex items-start gap-2 rounded-lg bg-surface-container px-4 py-3 text-sm font-medium text-primary">
              <span className="material-symbols-outlined text-[19px]">info</span>
              {notice}
            </div>
          )}

          <button type="submit" disabled={busy} className="btn btn-primary mt-6 w-full py-3.5 text-[15px]">
            {busy ? (
              <>
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                Memproses pembayaran...
              </>
            ) : (
              <>
                <span className="material-symbols-outlined text-[20px]">lock</span>
                Bayar {formatRupiah(plan.price)} via Midtrans
              </>
            )}
          </button>
          <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs text-on-surface-variant">
            <span className="material-symbols-outlined text-[15px]">verified_user</span>
            QRIS, Virtual Account, dan Gerai Retail · Sandbox Midtrans
          </p>
        </form>

        <aside className="h-fit lg:sticky lg:top-24">
          <div className="card overflow-hidden">
            <div className="border-b border-surface-high bg-surface px-6 py-4">
              <p className="text-[11px] font-bold tracking-widest text-on-surface-variant uppercase">Ringkasan Pesanan</p>
            </div>
            <div className="p-6">
              <div className="flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl" style={{ background: variantInfo.accentSoft, color: variantInfo.accentText }}>
                  <span className="material-symbols-outlined text-[23px]">{variantInfo.icon}</span>
                </span>
                <div>
                  <p className="font-bold">TrinandaKasir {variantInfo.name}</p>
                  <p className="text-xs text-on-surface-variant">Paket {plan.name} · {plan.period}</p>
                </div>
              </div>
              <div className="mt-5 space-y-2 border-t border-dashed border-surface-high pt-4 text-sm">
                <div className="flex justify-between text-on-surface-variant">
                  <span>Harga paket</span>
                  <span>{formatRupiah(plan.price)}</span>
                </div>
                <div className="flex justify-between text-on-surface-variant">
                  <span>Biaya aktivasi</span>
                  <span className="font-semibold text-status-emerald">Gratis</span>
                </div>
                <div className="flex justify-between border-t border-surface-high pt-3 text-base font-extrabold">
                  <span>Total</span>
                  <span className="text-primary">{formatRupiah(plan.price)}</span>
                </div>
              </div>
              <ul className="mt-5 space-y-2 text-[13px] text-on-surface-variant">
                {plan.perks.slice(0, 4).map((p) => (
                  <li key={p} className="flex gap-2">
                    <span className="material-symbols-outlined mt-0.5 text-[16px] text-status-emerald">check</span>
                    {p}
                  </li>
                ))}
              </ul>
              <div className="mt-5 rounded-lg bg-surface px-3.5 py-3 font-mono text-[11px] leading-5 text-on-surface-variant">
                Lisensi 16 karakter (format TRN8-XXX0-0000-XXXX) terbit otomatis setelah pembayaran sukses.
              </div>
            </div>
          </div>
          <Link href="/products#harga" className="btn btn-outline mt-4 w-full">
            <span className="material-symbols-outlined text-[18px]">arrow_back</span>
            Ganti paket
          </Link>
        </aside>
      </div>

      {paidOrder?.license_key && (
        <div className="fade-in fixed inset-0 z-50 flex items-center justify-center bg-brand-navy/60 p-4 backdrop-blur-sm">
          <div className="modal-in w-full max-w-lg rounded-2xl bg-surface-lowest p-7 shadow-2xl">
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-status-emerald/10 text-status-emerald">
                <span className="material-symbols-outlined text-[28px]">verified</span>
              </span>
              <div>
                <h3 className="text-[22px] leading-7 font-bold">Pembayaran Berhasil!</h3>
                <p className="text-sm text-on-surface-variant">Lisensi Anda sudah aktif dan siap dipakai.</p>
              </div>
            </div>
            <div className="mt-6 rounded-xl border border-dashed border-primary-container/40 bg-surface-container p-5 text-center">
              <p className="text-[11px] font-bold tracking-widest text-on-surface-variant uppercase">Kunci Lisensi 16 Karakter</p>
              <p className="mt-2 font-mono text-[26px] leading-8 font-bold tracking-[0.08em] text-primary sm:text-[30px]">{paidOrder.license_key}</p>
              <button type="button" onClick={copyKey} className="btn btn-outline mt-4">
                <span className="material-symbols-outlined text-[17px]">{copied ? 'check' : 'content_copy'}</span>
                {copied ? 'Tersalin!' : 'Salin Kunci'}
              </button>
            </div>
            <div className="mt-5 grid gap-2 text-sm text-on-surface-variant sm:grid-cols-2">
              <div className="rounded-lg bg-surface px-3.5 py-2.5">
                <span className="block text-[11px] text-on-surface-variant">Varian</span>
                <span className="font-semibold text-on-surface">TrinandaKasir {variantInfo.name}</span>
              </div>
              <div className="rounded-lg bg-surface px-3.5 py-2.5">
                <span className="block text-[11px] text-on-surface-variant">Order ID</span>
                <span className="font-mono text-xs font-semibold text-on-surface">{paidOrder.order_id}</span>
              </div>
            </div>
            <div className="mt-6 flex flex-col gap-2 sm:flex-row">
              <Link href="/account" className="btn btn-outline flex-1">
                Buka Portal Pengelola
              </Link>
              <Link href={`/pos/${paidOrder.variant}?key=${paidOrder.license_key}`} className="btn btn-primary flex-1">
                Aktivasi di Kasir
                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
