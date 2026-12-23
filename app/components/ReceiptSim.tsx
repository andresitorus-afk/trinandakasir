'use client';

import { useEffect, useMemo, useState } from 'react';
import { formatRupiah } from '@/lib/plans';
import { THERMAL_CSS } from '@/lib/receipt';

const ITEMS = [
  { name: 'Semen Tiga Roda 50kg', qty: '2 Sak', price: 65000 },
  { name: 'Besi Beton Ulir 10mm', qty: '4 Batang', price: 82000 },
  { name: 'Pasir Bangunan', qty: '1 Kubik', price: 285000 },
  { name: 'Cat Tembok Dulux 5kg', qty: '1 Pail', price: 185000 },
];

export default function ReceiptSim() {
  const [visible, setVisible] = useState(1);
  const [step, setStep] = useState(0);

  useEffect(() => {
    const t = setInterval(() => {
      setStep((s) => {
        const next = s + 1;
        if (next > ITEMS.length + 2) {
          setVisible(1);
          return 0;
        }
        setVisible(Math.min(next, ITEMS.length));
        return next;
      });
    }, 1300);
    return () => clearInterval(t);
  }, []);

  const shown = useMemo(() => ITEMS.slice(0, visible), [visible]);
  const subtotal = shown.reduce((a, it) => a + it.price, 0);
  const vat = Math.round(subtotal * 0.11);
  const total = subtotal + vat;

  return (
    <div className="relative mx-auto w-full max-w-[360px]">
      <style>{THERMAL_CSS}</style>
      <div className="absolute -inset-6 -z-10 rounded-[32px] bg-gradient-to-br from-primary-container/25 via-surface-container to-transparent blur-2xl" />
      <div className="card overflow-hidden rounded-[20px] border-surface-high bg-surface-container/60 p-3 shadow-[0_24px_60px_-24px_rgba(10,25,47,0.35)]">
        <div className="mb-2.5 flex items-center justify-between px-1">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-status-rose/80" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400/90" />
            <span className="h-2.5 w-2.5 rounded-full bg-status-emerald" />
          </div>
          <span className="flex items-center gap-1.5 font-mono text-[10px] font-semibold tracking-wider text-on-surface-variant uppercase">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-status-emerald" />
            Offline Engine Live
          </span>
        </div>
        <div className="rounded-xl bg-white shadow-inner">
          <div className="thermal mx-auto" style={{ width: '100%' }}>
            <div className="t-center">
              <div className="t-title">TRINANDA KASIR</div>
              <div className="t-bold">TOKO BANGUNAN JAYA</div>
              <div className="t-sub">Material · Terminal 01</div>
            </div>
            <div className="t-line" />
            <div className="t-row t-sub"><span>No</span><span>INV-MAT-261223-0042</span></div>
            <div className="t-row t-sub"><span>Kasir</span><span>Rina</span></div>
            <div className="t-line" />
            <div className="min-h-[132px]">
              {shown.map((it) => (
                <div key={it.name} className="t-item">
                  <div className="t-name">{it.name}</div>
                  <div className="t-calc">
                    <span>{it.qty} x {formatRupiah(it.price)}</span>
                    <span>{formatRupiah(it.price * parseInt(it.qty))}</span>
                  </div>
                </div>
              ))}
              {visible < ITEMS.length && <div className="mt-1 animate-pulse font-mono text-[11px]">▌</div>}
            </div>
            <div className="t-line" />
            <div className="t-row"><span>Subtotal</span><span>{formatRupiah(subtotal)}</span></div>
            <div className="t-row"><span>PPN 11%</span><span>{formatRupiah(vat)}</span></div>
            <div className="t-row t-bold"><span>TOTAL</span><span>{formatRupiah(total)}</span></div>
            <div className="t-line" />
            <div className="t-footer">--- POS powered by Trinanda ---</div>
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between px-1">
          <span className="font-mono text-[10px] text-on-surface-variant">0 ms server latency</span>
          <span className="pill bg-status-emerald/10 text-status-emerald">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-status-emerald" />
            Siap cetak F10
          </span>
        </div>
      </div>
    </div>
  );
}
