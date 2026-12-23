'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { CASHIERS, PRODUCTS, getVariant, type Product, type VariantId } from '@/lib/variants';
import { formatRupiah } from '@/lib/plans';
import { idbAll, idbGet, idbSet } from '@/lib/idb';
import {
  THERMAL_CSS,
  printThermal,
  saleReceiptHtml,
  shiftSlipHtml,
  type SaleReceiptData,
} from '@/lib/receipt';
import { Logo } from './Brand';

type Phase = 'boot' | 'activate' | 'expired' | 'login' | 'workspace';

interface LocalLicense {
  key: string;
  variant: string;
  plan_id: string;
  expires_at: string | null;
  store_name: string;
  device_name?: string;
}

interface Shift {
  id: string;
  no: string;
  cashier: string;
  cashierRole: string;
  openedAt: string;
  cashFloat: number;
}

interface CartLine {
  lineId: string;
  productId: string;
  name: string;
  sku: string;
  unit: string;
  qty: number;
  price: number;
}

interface TxItem {
  name: string;
  sku: string;
  qty: number;
  unit: string;
  price: number;
  total: number;
}

interface Transaction {
  id: string;
  invoiceNo: string;
  shiftId: string;
  cashier: string;
  storeName: string;
  variantName: string;
  createdAt: string;
  variant: VariantId;
  customer?: string;
  plate?: string;
  prescription: boolean;
  items: TxItem[];
  subtotal: number;
  vat: number;
  total: number;
  paid: number;
  change: number;
  isCredit: boolean;
  method: string;
}

type Toast = { msg: string; kind: 'ok' | 'error' } | null;

function uid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function timeHM(iso: string): string {
  return new Date(iso).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
}

function unitPrice(p: Product, unitName: string): number {
  const u = p.units.find((x) => x.name === unitName) ?? p.units[0];
  return Math.round(p.basePrice * u.factor);
}

function isNearExpiry(expiry?: string): boolean {
  if (!expiry) return false;
  return new Date(expiry).getTime() - Date.now() < 90 * 86400_000;
}

function txToReceipt(tx: Transaction): SaleReceiptData {
  return {
    storeName: tx.storeName,
    variantName: tx.variantName,
    invoiceNo: tx.invoiceNo,
    date: tx.createdAt,
    cashier: tx.cashier,
    customer: tx.customer,
    plate: tx.plate,
    prescription: tx.prescription,
    items: tx.items.map((it) => ({ name: it.name, qty: it.qty, unit: it.unit, price: it.price, total: it.total })),
    subtotal: tx.subtotal,
    vat: tx.vat,
    total: tx.total,
    paid: tx.paid,
    change: tx.change,
    isCredit: tx.isCredit,
    method: tx.method,
  };
}

export default function PosApp({ variant }: { variant: VariantId }) {
  const variantInfo = getVariant(variant)!;
  const products = PRODUCTS[variant];

  const [phase, setPhase] = useState<Phase>('boot');
  const [license, setLicense] = useState<LocalLicense | null>(null);
  const [online, setOnline] = useState(true);
  const [paperWidth, setPaperWidth] = useState<58 | 80>(58);
  const [toast, setToast] = useState<Toast>(null);

  const [keyInput, setKeyInput] = useState('');
  const [deviceName, setDeviceName] = useState('Terminal Kasir');
  const [deviceHash, setDeviceHash] = useState('');
  const [actBusy, setActBusy] = useState(false);
  const [actError, setActError] = useState('');

  const [cashierId, setCashierId] = useState(CASHIERS[0].id);
  const [cashFloat, setCashFloat] = useState('');
  const [pin, setPin] = useState('');
  const [shiftError, setShiftError] = useState('');
  const [activeShift, setActiveShift] = useState<Shift | null>(null);
  const [showSlip, setShowSlip] = useState(false);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('Semua');
  const [cart, setCart] = useState<CartLine[]>([]);
  const [customer, setCustomer] = useState('');
  const [plate, setPlate] = useState('');
  const [prescription, setPrescription] = useState(false);
  const [method, setMethod] = useState<'Tunai' | 'QRIS' | 'Transfer'>('Tunai');
  const [vatOn, setVatOn] = useState(true);
  const [isCredit, setIsCredit] = useState(false);
  const [paidInput, setPaidInput] = useState('');

  const [receiptTx, setReceiptTx] = useState<Transaction | null>(null);
  const [lastTx, setLastTx] = useState<Transaction | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState<Transaction[]>([]);
  const [showClose, setShowClose] = useState(false);
  const [closeStats, setCloseStats] = useState({ count: 0, total: 0, cash: 0, credit: 0 });

  const searchRef = useRef<HTMLInputElement>(null);

  const notify = (msg: string, kind: 'ok' | 'error' = 'ok') => {
    setToast({ msg, kind });
    window.setTimeout(() => setToast((t) => (t && t.msg === msg ? null : t)), 2600);
  };

  useEffect(() => {
    setOnline(navigator.onLine);
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const w = await idbGet<number>('kv', 'paper-width');
        if (w === 58 || w === 80) setPaperWidth(w);
        const lic = await idbGet<LocalLicense>('kv', `license:${variant}`);
        if (lic) {
          setLicense(lic);
          setDeviceName(lic.device_name || 'Terminal Kasir');
          if (lic.expires_at && new Date(lic.expires_at).getTime() < Date.now()) {
            setPhase('expired');
            return;
          }
          const shift = await idbGet<Shift>('kv', `shift:${variant}`);
          if (shift) {
            setActiveShift(shift);
            setCashierId(CASHIERS.find((c) => c.name === shift.cashier)?.id ?? CASHIERS[0].id);
            setPhase('workspace');
            return;
          }
          setPhase('login');
          return;
        }
      } catch {
        // indexeddbserver unavailable -> lanjut aktivasi
      }
      const k = new URLSearchParams(window.location.search).get('key');
      if (k) setKeyInput(k.toUpperCase());
      setPhase('activate');
    })();
  }, [variant]);

  useEffect(() => {
    if (phase !== 'activate' || deviceHash) return;
    (async () => {
      try {
        let id = await idbGet<string>('kv', 'device-id');
        if (!id) {
          id = uid();
          await idbSet('kv', 'device-id', id);
        }
        const raw = `${id}|${navigator.platform || 'web'}`;
        const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw));
        setDeviceHash(Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join(''));
      } catch {
        setActError('Browser tidak mendukung WebCrypto (butuh HTTPS).');
      }
    })();
  }, [phase, deviceHash]);

  const setWidth = async (w: 58 | 80) => {
    setPaperWidth(w);
    try {
      await idbSet('kv', 'paper-width', w);
    } catch {
      // ignore
    }
  };

  const activate = async (e: React.FormEvent) => {
    e.preventDefault();
    setActError('');
    if (!deviceHash) {
      setActError('Hash perangkat belum siap, tunggu sebentar.');
      return;
    }
    if (!/^TRN8-[A-Z]{3}\d-\d{4}-[A-Z0-9]{4}$/.test(keyInput.trim().toUpperCase())) {
      setActError('Format kunci lisensi tidak valid (contoh: TRN8-MAT7-9921-KP94).');
      return;
    }
    setActBusy(true);
    try {
      const res = await fetch('/api/license/activate', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          key: keyInput.trim().toUpperCase(),
          deviceHash,
          deviceName: deviceName.trim() || 'Terminal Kasir',
        }),
      });
      const j = (await res.json()) as {
        license?: { key: string; variant: string; plan_id: string; expires_at: string | null; store_name: string; device_name?: string };
        error?: string;
      };
      if (!res.ok || !j.license) throw new Error(j.error || 'Aktivasi gagal.');
      if (j.license.variant !== variant) {
        const target = getVariant(j.license.variant);
        throw new Error(`Lisensi ini untuk varian ${target?.name ?? j.license.variant}. Buka /pos/${j.license.variant} untuk memakainya.`);
      }
      const local: LocalLicense = {
        key: j.license.key,
        variant: j.license.variant,
        plan_id: j.license.plan_id,
        expires_at: j.license.expires_at,
        store_name: j.license.store_name,
        device_name: j.license.device_name || deviceName,
      };
      // ponytail: aktivasi sekali lalu dipercaya lokal; tidak ada revalidasi online agar tetap jalan offline
      await idbSet('kv', `license:${variant}`, local);
      setLicense(local);
      setPhase('login');
    } catch (err) {
      setActError(err instanceof Error ? err.message : 'Aktivasi gagal. Periksa koneksi internet.');
    } finally {
      setActBusy(false);
    }
  };

  const changeLicense = async () => {
    try {
      await idbSet('kv', `license:${variant}`, null);
    } catch {
      // ignore
    }
    setLicense(null);
    setKeyInput('');
    setPhase('activate');
  };

  const pinPress = (d: string) => {
    setShiftError('');
    if (d === 'C') setPin('');
    else if (d === 'back') setPin((p) => p.slice(0, -1));
    else setPin((p) => (p.length < 6 ? p + d : p));
  };

  const openShift = async () => {
    setShiftError('');
    if (pin.length !== 6) {
      setShiftError('Masukkan 6 digit PIN kasir terlebih dahulu.');
      return;
    }
    const amount = Number(cashFloat) || 0;
    if (amount < 0) {
      setShiftError('Modal awal tidak boleh negatif.');
      return;
    }
    const cashier = CASHIERS.find((c) => c.id === cashierId) ?? CASHIERS[0];
    const now = new Date();
    const d = `${String(now.getFullYear()).slice(2)}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
    const shift: Shift = {
      id: uid(),
      no: `SHF-${variantInfo.code}-${d}-${Math.floor(1000 + Math.random() * 9000)}`,
      cashier: cashier.name,
      cashierRole: cashier.role,
      openedAt: now.toISOString(),
      cashFloat: amount,
    };
    try {
      await idbSet('kv', `shift:${variant}`, shift);
    } catch {
      // ignore
    }
    setActiveShift(shift);
    setShowSlip(true);
  };

  const slipHtml = useMemo(() => {
    if (!activeShift || !license) return '';
    return shiftSlipHtml(
      {
        storeName: license.store_name,
        variantName: variantInfo.name,
        shiftNo: activeShift.no,
        date: activeShift.openedAt,
        cashier: activeShift.cashier,
        cashierRole: activeShift.cashierRole,
        cashFloat: activeShift.cashFloat,
      },
      paperWidth,
    );
  }, [activeShift, license, variantInfo.name, paperWidth]);

  const categories = useMemo(() => ['Semua', ...Array.from(new Set(products.map((p) => p.category)))], [products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter(
      (p) =>
        (category === 'Semua' || p.category === category) &&
        (!q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q) || p.category.toLowerCase().includes(q)),
    );
  }, [products, search, category]);

  const addToCart = (p: Product) => {
    const unit = p.units[0].name;
    setCart((c) => {
      const ex = c.find((l) => l.productId === p.id && l.unit === unit);
      if (ex) return c.map((l) => (l.lineId === ex.lineId ? { ...l, qty: l.qty + 1 } : l));
      return [
        ...c,
        { lineId: uid(), productId: p.id, name: p.name, sku: p.sku, unit, qty: 1, price: unitPrice(p, unit) },
      ];
    });
  };

  const changeUnit = (lineId: string, unitName: string) => {
    setCart((c) =>
      c.map((l) => {
        if (l.lineId !== lineId) return l;
        const p = products.find((x) => x.id === l.productId);
        if (!p) return l;
        return { ...l, unit: unitName, price: unitPrice(p, unitName) };
      }),
    );
  };

  const changeQty = (lineId: string, delta: number) => {
    setCart((c) => c.map((l) => (l.lineId === lineId ? { ...l, qty: Math.max(1, l.qty + delta) } : l)));
  };

  const removeLine = (lineId: string) => setCart((c) => c.filter((l) => l.lineId !== lineId));

  const clearCart = () => {
    setCart([]);
    setCustomer('');
    setPlate('');
    setPrescription(false);
    setIsCredit(false);
    setPaidInput('');
    setMethod('Tunai');
  };

  const subtotal = useMemo(() => cart.reduce((a, l) => a + l.price * l.qty, 0), [cart]);
  const vat = useMemo(() => (vatOn ? Math.round(subtotal * 0.11) : 0), [subtotal, vatOn]);
  const total = subtotal + vat;
  const paid = isCredit ? 0 : method === 'Tunai' ? Number(paidInput) || 0 : total;
  const change = isCredit ? 0 : Math.max(0, paid - total);
  const shortfall = isCredit ? 0 : Math.max(0, total - paid);

  const onSearchKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const q = search.trim().toLowerCase();
    if (!q) return;
    const exact = products.find((p) => p.sku.toLowerCase() === q);
    const target = exact ?? (filtered.length === 1 ? filtered[0] : null);
    if (target) {
      addToCart(target);
      setSearch('');
    }
  };

  const doCheckout = async (printNow: boolean) => {
    if (cart.length === 0) {
      if (printNow && lastTx) {
        printThermal(saleReceiptHtml(txToReceipt(lastTx), paperWidth), paperWidth, 'Struk Penjualan');
        return;
      }
      notify('Keranjang masih kosong.', 'error');
      return;
    }
    if (!activeShift || !license) return;
    const cust = customer.trim();
    if (isCredit && !cust) {
      notify('Nama pelanggan wajib diisi untuk transaksi piutang.', 'error');
      return;
    }
    if (!isCredit && method === 'Tunai' && paid < total) {
      notify(`Pembayaran kurang ${formatRupiah(total - paid)}.`, 'error');
      return;
    }
    const now = new Date();
    const d = `${String(now.getFullYear()).slice(2)}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
    const tx: Transaction = {
      id: uid(),
      invoiceNo: `INV-${variantInfo.code}-${d}-${Math.floor(1000 + Math.random() * 9000)}`,
      shiftId: activeShift.id,
      cashier: activeShift.cashier,
      storeName: license.store_name,
      variantName: variantInfo.name,
      createdAt: now.toISOString(),
      variant,
      customer: cust || undefined,
      plate: variant === 'bengkel' && plate.trim() ? plate.trim().toUpperCase() : undefined,
      prescription: variant === 'apotek' ? prescription : false,
      items: cart.map((l) => ({ name: l.name, sku: l.sku, qty: l.qty, unit: l.unit, price: l.price, total: l.price * l.qty })),
      subtotal,
      vat,
      total,
      paid: isCredit ? 0 : paid,
      change: isCredit ? 0 : change,
      isCredit,
      method: isCredit ? 'Piutang' : method,
    };
    try {
      await idbSet('transactions', tx.id, tx);
    } catch {
      notify('Gagal menyimpan transaksi ke penyimpanan lokal.', 'error');
      return;
    }
    setLastTx(tx);
    setReceiptTx(tx);
    clearCart();
    if (printNow) {
      printThermal(saleReceiptHtml(txToReceipt(tx), paperWidth), paperWidth, 'Struk Penjualan');
    }
    notify(`Transaksi ${tx.invoiceNo} tersimpan${printNow ? ' & struk dicetak' : ''}.`);
  };

  const checkoutRef = useRef(doCheckout);
  checkoutRef.current = doCheckout;

  useEffect(() => {
    if (phase !== 'workspace') return;
    const h = (e: KeyboardEvent) => {
      if (e.key === 'F2') {
        e.preventDefault();
        searchRef.current?.focus();
        searchRef.current?.select();
      } else if (e.key === 'F10') {
        e.preventDefault();
        void checkoutRef.current(true);
      } else if (e.key === 'F12') {
        e.preventDefault();
        void checkoutRef.current(false);
      }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [phase]);

  const openHistory = async () => {
    try {
      const txs = await idbAll<Transaction>('transactions');
      setHistory(txs.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 50));
    } catch {
      setHistory([]);
    }
    setShowHistory(true);
  };

  const askCloseShift = async () => {
    if (!activeShift) return;
    try {
      const txs = await idbAll<Transaction>('transactions');
      const mine = txs.filter((t) => t.shiftId === activeShift.id);
      setCloseStats({
        count: mine.length,
        total: mine.reduce((a, t) => a + t.total, 0),
        cash: mine.filter((t) => !t.isCredit && t.method === 'Tunai').reduce((a, t) => a + t.total, 0),
        credit: mine.filter((t) => t.isCredit).reduce((a, t) => a + t.total, 0),
      });
    } catch {
      setCloseStats({ count: 0, total: 0, cash: 0, credit: 0 });
    }
    setShowClose(true);
  };

  const confirmCloseShift = async () => {
    try {
      await idbSet('kv', `shift:${variant}`, null);
    } catch {
      // ignore
    }
    setShowClose(false);
    setReceiptTx(null);
    setActiveShift(null);
    setPin('');
    setCashFloat('');
    setShiftError('');
    clearCart();
    setShowSlip(false);
    setPhase('login');
  };

  const receiptHtml = useMemo(
    () => (receiptTx ? saleReceiptHtml(txToReceipt(receiptTx), paperWidth) : ''),
    [receiptTx, paperWidth],
  );

  const roleLabel = activeShift?.cashierRole ?? CASHIERS.find((c) => c.id === cashierId)?.role ?? 'Kasir';

  if (phase === 'boot') {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-brand-navy text-white">
        <Logo className="h-12 w-12" />
        <span className="h-5 w-5 animate-spin rounded-full border-2 border-white/20 border-t-white" />
        <p className="font-mono text-xs text-white/60">Memuat mesin kasir offline...</p>
      </div>
    );
  }

  if (phase === 'activate' || phase === 'expired') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-navy via-[#0f2a5c] to-primary px-4 py-10">
        <div className="w-full max-w-md">
          <div className="mb-5 flex items-center justify-center gap-3 text-white">
            <Logo className="h-11 w-11" />
            <div>
              <p className="text-lg leading-6 font-extrabold">TrinandaKasir</p>
              <p className="font-mono text-[11px] text-sky-300">TRINANDA {variantInfo.name.toUpperCase()} · OFFLINE POS</p>
            </div>
          </div>
          <div className="card p-6 md:p-7">
            {phase === 'expired' ? (
              <>
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-error-container text-error">
                  <span className="material-symbols-outlined text-[26px]">timer_off</span>
                </span>
                <h1 className="mt-4 text-[22px] leading-7 font-bold">Lisensi Kedaluwarsa</h1>
                <p className="mt-2 text-sm leading-6 text-on-surface-variant">
                  Masa aktif lisensi <span className="font-mono font-semibold">{license?.key}</span> sudah berakhir. Perpanjang melalui Portal Pengelola atau gunakan kunci lisensi baru.
                </p>
                <div className="mt-5 grid gap-2">
                  <Link href="/products#harga" className="btn btn-primary w-full py-3">Perpanjang Lisensi</Link>
                  <button type="button" onClick={changeLicense} className="btn btn-outline w-full">Gunakan Kunci Lain</button>
                </div>
              </>
            ) : (
              <form onSubmit={activate}>
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-container text-primary">
                  <span className="material-symbols-outlined text-[26px]">key</span>
                </span>
                <h1 className="mt-4 text-[22px] leading-7 font-bold">Aktivasi Lisensi</h1>
                <p className="mt-1 text-sm leading-6 text-on-surface-variant">
                  Masukkan kunci 16 karakter untuk mengikat varian <strong>{variantInfo.name}</strong> ke perangkat ini dengan hash SHA-256.
                </p>
                <div className="mt-5">
                  <label className="label" htmlFor="posKey">Kunci Lisensi</label>
                  <input
                    id="posKey"
                    className="input font-mono tracking-[0.08em] uppercase"
                    placeholder="TRN8-MAT7-9921-KP94"
                    value={keyInput}
                    onChange={(e) => setKeyInput(e.target.value.toUpperCase())}
                    maxLength={19}
                    autoFocus
                  />
                </div>
                <div className="mt-4">
                  <label className="label" htmlFor="posDevice">Nama Perangkat</label>
                  <input
                    id="posDevice"
                    className="input"
                    placeholder="Terminal Kasir 1"
                    value={deviceName}
                    onChange={(e) => setDeviceName(e.target.value)}
                    maxLength={80}
                  />
                </div>
                <div className="mt-4 rounded-xl bg-surface px-3.5 py-3 font-mono text-[11px] leading-5 text-on-surface-variant">
                  <span className="font-semibold text-on-surface">SHA-256:</span> {deviceHash ? `${deviceHash.slice(0, 24)}…` : 'menghitung...'}
                  <span className="mt-1 block">Perangkat hanya bisa diaktivasi ulang lewat reset hardware di Portal Pengelola (maks. 3x).</span>
                </div>
                {actError && (
                  <div className="mt-4 flex items-start gap-2 rounded-lg bg-error-container px-3.5 py-2.5 text-[13px] leading-5 font-medium text-error">
                    <span className="material-symbols-outlined text-[18px]">error</span>
                    {actError}
                  </div>
                )}
                <button type="submit" disabled={actBusy} className="btn btn-primary mt-5 w-full py-3">
                  {actBusy ? (
                    <>
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                      Mengaktivasi...
                    </>
                  ) : (
                    <>
                      <span className="material-symbols-outlined text-[19px]">verified_user</span>
                      Aktivasi &amp; Ikat Perangkat
                    </>
                  )}
                </button>
                <div className="mt-4 flex items-center justify-between text-xs text-on-surface-variant">
                  <Link href="/products#harga" className="font-semibold text-primary hover:underline">Beli lisensi</Link>
                  <Link href="/login" className="font-semibold text-primary hover:underline">Portal Pengelola (reset)</Link>
                </div>
              </form>
            )}
          </div>
          <p className="mt-4 text-center font-mono text-[11px] text-white/50">--- POS powered by Trinanda ---</p>
        </div>
      </div>
    );
  }

  if (phase === 'login') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-brand-navy via-[#0f2a5c] to-primary px-4 py-8 md:py-12">
        <style>{THERMAL_CSS}</style>
        <div className="mx-auto max-w-4xl">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 text-white">
            <div className="flex items-center gap-3">
              <Logo className="h-11 w-11" />
              <div>
                <p className="text-lg leading-6 font-extrabold">TrinandaKasir {variantInfo.name}</p>
                <p className="text-xs text-white/70">{license?.store_name}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="pill bg-white/10 font-mono text-[10px] text-sky-300">TRNANDA · {variantInfo.code}</span>
              <Link href="/account" className="btn border border-white/20 bg-white/5 px-3 py-2 text-xs text-white hover:bg-white/10">Portal</Link>
            </div>
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            <div className="card p-6">
              <p className="font-mono text-[11px] font-semibold tracking-widest text-primary uppercase">Langkah 1</p>
              <h1 className="mt-1 text-[22px] leading-7 font-bold">Pilih Profil Kasir</h1>
              <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
                {CASHIERS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setCashierId(c.id)}
                    className={`cursor-pointer rounded-xl border p-3.5 text-left transition ${
                      cashierId === c.id ? 'border-primary-container bg-surface-container ring-2 ring-primary-container/20' : 'border-surface-high bg-surface-lowest hover:bg-surface'
                    }`}
                  >
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-container text-sm font-bold text-white">
                      {c.name.slice(0, 1)}
                    </span>
                    <p className="mt-2 text-sm font-bold">{c.name}</p>
                    <p className="text-[11px] text-on-surface-variant">{c.role}</p>
                  </button>
                ))}
              </div>

              <p className="mt-6 font-mono text-[11px] font-semibold tracking-widest text-primary uppercase">Langkah 2 · Modal Awal</p>
              <h2 className="mt-1 text-[18px] leading-6 font-semibold">Cash Float di Laci</h2>
              <div className="mt-3 flex items-center rounded-lg border border-surface-high bg-surface-lowest px-3.5 focus-within:border-primary-container focus-within:ring-2 focus-within:ring-primary-container/15">
                <span className="text-sm font-semibold text-on-surface-variant">Rp</span>
                <input
                  type="number"
                  min={0}
                  inputMode="numeric"
                  className="w-full bg-transparent px-2 py-2.5 text-right font-mono text-[18px] font-bold outline-none"
                  placeholder="150000"
                  value={cashFloat}
                  onChange={(e) => setCashFloat(e.target.value)}
                />
              </div>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {[50000, 100000, 200000, 500000, 1000000].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setCashFloat(String(v))}
                    className={`cursor-pointer rounded-full border px-3 py-1.5 text-xs font-semibold transition active:scale-95 ${
                      Number(cashFloat) === v
                        ? 'border-primary-container bg-primary-container text-white'
                        : 'border-surface-high bg-surface-container text-on-surface hover:bg-surface-high'
                    }`}
                  >
                    {v >= 1000000 ? '1 jt' : `${v / 1000} rb`}
                  </button>
                ))}
              </div>
            </div>

            <div className="card p-6">
              <p className="font-mono text-[11px] font-semibold tracking-widest text-primary uppercase">Langkah 3</p>
              <h2 className="mt-1 text-[22px] leading-7 font-bold">Masukkan PIN 6 Digit</h2>
              <p className="mt-1 text-xs text-on-surface-variant">Ketuk keypad untuk membuka shift.</p>

              <div className="mt-5 flex items-center justify-center gap-2.5">
                {Array.from({ length: 6 }).map((_, i) => (
                  <span
                    key={i}
                    className={`flex h-11 w-9 items-center justify-center rounded-lg border font-mono text-lg font-bold ${
                      i < pin.length ? 'border-primary-container bg-primary-container text-white' : 'border-surface-high bg-surface text-on-surface-variant/40'
                    }`}
                  >
                    {i < pin.length ? '•' : ''}
                  </span>
                ))}
              </div>

              <div className="mx-auto mt-5 grid max-w-[300px] grid-cols-3 gap-2.5">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'back'].map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => pinPress(k)}
                    className={`flex h-14 cursor-pointer items-center justify-center rounded-xl text-lg font-bold transition select-none active:scale-95 ${
                      k === 'C'
                        ? 'bg-error-container text-error'
                        : k === 'back'
                          ? 'bg-surface-container text-on-surface-variant'
                          : 'bg-surface-container text-on-surface hover:bg-surface-high'
                    }`}
                    aria-label={k === 'back' ? 'Hapus' : k === 'C' ? 'Clear' : `Angka ${k}`}
                  >
                    {k === 'back' ? <span className="material-symbols-outlined text-[22px]">backspace</span> : k}
                  </button>
                ))}
              </div>

              {shiftError && (
                <div className="mt-4 flex items-start gap-2 rounded-lg bg-error-container px-3.5 py-2.5 text-[13px] font-medium text-error">
                  <span className="material-symbols-outlined text-[18px]">error</span>
                  {shiftError}
                </div>
              )}

              <button type="button" onClick={openShift} className="btn btn-primary mt-5 w-full py-3.5 text-[15px]">
                <span className="material-symbols-outlined text-[20px]">point_of_sale</span>
                Buka Shift &amp; Cetak Slip
              </button>
              <p className="mt-3 text-center font-mono text-[10px] text-on-surface-variant">
                Offline-ready · Data tersimpan di perangkat ini
              </p>
            </div>
          </div>
          <p className="mt-6 text-center font-mono text-[11px] text-white/50">--- POS powered by Trinanda ---</p>
        </div>

        {showSlip && activeShift && (
          <div className="fade-in fixed inset-0 z-50 flex items-center justify-center bg-brand-navy/70 p-4 backdrop-blur-sm">
            <div className="modal-in w-full max-w-md rounded-2xl bg-surface-lowest p-6 shadow-2xl">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-[20px] leading-7 font-bold">Slip Buka Shift</h3>
                  <p className="text-xs text-on-surface-variant">Shift {activeShift.no} · {activeShift.cashier}</p>
                </div>
                <div className="flex rounded-lg bg-surface-container p-0.5 text-[11px] font-bold">
                  {([58, 80] as const).map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => setWidth(w)}
                      className={`cursor-pointer rounded-md px-2.5 py-1.5 ${paperWidth === w ? 'bg-surface-lowest text-primary shadow-sm' : 'text-on-surface-variant'}`}
                    >
                      {w}mm
                    </button>
                  ))}
                </div>
              </div>
              <div className="mt-4 flex max-h-[48vh] justify-center overflow-auto rounded-xl bg-surface-container p-4">
                <div dangerouslySetInnerHTML={{ __html: slipHtml }} />
              </div>
              <div className="mt-5 grid gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => printThermal(slipHtml, paperWidth, 'Slip Buka Shift')}
                  className="btn btn-outline py-3"
                >
                  <span className="material-symbols-outlined text-[19px]">print</span>
                  Cetak Slip
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowSlip(false);
                    setPhase('workspace');
                  }}
                  className="btn btn-primary py-3"
                >
                  Mulai Transaksi
                  <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <style>{THERMAL_CSS}</style>

      <header className="sticky top-0 z-30 bg-brand-navy text-white">
        <div className="flex h-14 items-center justify-between gap-3 px-3 md:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <Logo className="h-8 w-8 rounded-xl" />
            <div className="min-w-0 leading-tight">
              <p className="truncate text-sm font-bold">TrinandaKasir {variantInfo.name}</p>
              <p className="truncate text-[11px] text-white/60">{license?.store_name}</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 md:gap-2">
            <span className={`pill hidden sm:inline-flex ${online ? 'bg-white/10 text-emerald-300' : 'bg-status-emerald/20 text-emerald-300'}`}>
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-status-emerald" />
              {online ? 'Online · Offline Ready' : 'Offline Mode'}
            </span>
            <div className="hidden rounded-lg bg-white/10 p-0.5 text-[10px] font-bold sm:flex">
              {([58, 80] as const).map((w) => (
                <button
                  key={w}
                  type="button"
                  onClick={() => setWidth(w)}
                  className={`cursor-pointer rounded-md px-2 py-1 ${paperWidth === w ? 'bg-white text-brand-navy' : 'text-white/70 hover:text-white'}`}
                >
                  {w}mm
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={openHistory}
              className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 py-2 text-[12px] font-semibold hover:bg-white/10"
            >
              <span className="material-symbols-outlined text-[17px]">history</span>
              <span className="hidden md:inline">Riwayat</span>
            </button>
            <button
              type="button"
              onClick={askCloseShift}
              className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-status-rose/40 bg-status-rose/15 px-2.5 py-2 text-[12px] font-semibold text-rose-200 hover:bg-status-rose/25"
            >
              <span className="material-symbols-outlined text-[17px]">lock</span>
              <span className="hidden md:inline">Tutup Shift</span>
            </button>
          </div>
        </div>
        <div className="flex items-center justify-between gap-2 border-t border-white/10 px-3 py-1.5 text-[11px] text-white/70 md:px-5">
          <span className="flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[14px]">person</span>
            <span className="font-semibold text-white">{activeShift?.cashier}</span>
            <span className="text-white/40">·</span>
            {roleLabel}
            <span className="text-white/40">·</span>
            Buka {activeShift ? timeHM(activeShift.openedAt) : ''} · Modal {formatRupiah(activeShift?.cashFloat ?? 0)}
          </span>
          <span className="font-mono text-[10px] text-white/50">F2 Cari · F10 Cetak · F12 Simpan</span>
        </div>
      </header>

      <main className="grid flex-1 lg:grid-cols-[1.25fr_1fr]">
        <section className="flex flex-col border-b border-surface-high lg:h-[calc(100vh-78px)] lg:border-r lg:border-b-0">
          <div className="border-b border-surface-high bg-surface-lowest p-3 md:p-4">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <span className="material-symbols-outlined pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[20px] text-on-surface-variant">
                  barcode_scanner
                </span>
                <input
                  ref={searchRef}
                  className="input pr-20 pl-10"
                  placeholder="Scan barcode / cari produk [F2]"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={onSearchKey}
                />
                <span className="kbd absolute top-1/2 right-3 -translate-y-1/2">F2</span>
              </div>
            </div>
            <div className="mt-2.5 flex gap-1.5 overflow-x-auto pb-0.5">
              {categories.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCategory(c)}
                  className={`shrink-0 cursor-pointer rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                    category === c ? 'bg-primary-container text-white' : 'bg-surface-container text-on-surface-variant hover:bg-surface-high'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3 md:p-4">
            {filtered.length === 0 ? (
              <div className="flex h-full min-h-[220px] flex-col items-center justify-center text-center text-on-surface-variant">
                <span className="material-symbols-outlined text-[40px] opacity-40">search_off</span>
                <p className="mt-2 text-sm font-semibold">Produk tidak ditemukan</p>
                <p className="text-xs">Coba kata kunci atau kategori lain.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5 md:grid-cols-3 xl:grid-cols-4">
                {filtered.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => addToCart(p)}
                    className="card group flex cursor-pointer flex-col p-3 text-left transition hover:border-primary-container hover:shadow-md active:scale-[0.98]"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="rounded-md bg-surface-container px-1.5 py-0.5 font-mono text-[9px] font-semibold text-on-surface-variant">{p.sku}</span>
                      <span className="material-symbols-outlined text-[16px] text-on-surface-variant/40 transition group-hover:text-primary">
                        add_circle
                      </span>
                    </div>
                    <p className="mt-2 line-clamp-2 min-h-[34px] text-[13px] leading-[17px] font-bold">{p.name}</p>
                    <p className="mt-1.5 font-mono text-sm font-bold text-primary">{formatRupiah(p.basePrice)}</p>
                    <p className="text-[10px] text-on-surface-variant">per {p.baseUnit}</p>
                    {variant === 'apotek' && p.expiry && (
                      <span
                        className={`mt-2 inline-flex w-fit items-center gap-1 rounded-md px-1.5 py-0.5 text-[9px] font-bold ${
                          isNearExpiry(p.expiry) ? 'bg-error-container text-error' : 'bg-surface-container text-on-surface-variant'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[11px]">event</span>
                        ED {new Date(p.expiry).toLocaleDateString('id-ID', { month: 'short', year: '2-digit' })}
                        {p.batch ? ` · ${p.batch}` : ''}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="flex flex-col bg-surface-lowest lg:h-[calc(100vh-78px)]">
          <div className="flex items-center justify-between border-b border-surface-high px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[21px] text-primary">shopping_cart</span>
              <h2 className="text-[15px] font-bold">Keranjang</h2>
              <span className="pill bg-surface-container text-on-surface-variant">{cart.reduce((a, l) => a + l.qty, 0)} item</span>
            </div>
            {cart.length > 0 && (
              <button type="button" onClick={clearCart} className="cursor-pointer text-xs font-semibold text-error hover:underline">
                Kosongkan
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-3">
            {cart.length === 0 ? (
              <div className="flex h-full min-h-[160px] flex-col items-center justify-center text-center text-on-surface-variant">
                <span className="material-symbols-outlined text-[38px] opacity-40">shopping_basket</span>
                <p className="mt-2 text-sm font-semibold">Belum ada item</p>
                <p className="text-xs">Klik produk di panel kiri atau scan barcode.</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {cart.map((l) => {
                  const p = products.find((x) => x.id === l.productId);
                  return (
                    <div key={l.lineId} className="rounded-xl border border-surface-high bg-surface p-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-bold">{l.name}</p>
                          <p className="font-mono text-[10px] text-on-surface-variant">{l.sku}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeLine(l.lineId)}
                          className="cursor-pointer rounded-md p-1 text-on-surface-variant/60 hover:bg-error-container hover:text-error"
                          aria-label={`Hapus ${l.name}`}
                        >
                          <span className="material-symbols-outlined text-[18px]">delete</span>
                        </button>
                      </div>
                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <select
                            value={l.unit}
                            onChange={(e) => changeUnit(l.lineId, e.target.value)}
                            className="cursor-pointer rounded-lg border border-surface-high bg-surface-lowest px-2 py-1.5 text-xs font-semibold outline-none focus:border-primary-container"
                            aria-label="Satuan"
                          >
                            {p?.units.map((u) => (
                              <option key={u.name} value={u.name}>
                                {u.name}
                              </option>
                            ))}
                          </select>
                          <div className="flex items-center rounded-lg border border-surface-high bg-surface-lowest">
                            <button
                              type="button"
                              onClick={() => changeQty(l.lineId, -1)}
                              className="flex h-8 w-8 cursor-pointer items-center justify-center text-on-surface-variant hover:bg-surface-container"
                              aria-label="Kurangi"
                            >
                              <span className="material-symbols-outlined text-[17px]">remove</span>
                            </button>
                            <span className="w-8 text-center font-mono text-sm font-bold">{l.qty}</span>
                            <button
                              type="button"
                              onClick={() => changeQty(l.lineId, 1)}
                              className="flex h-8 w-8 cursor-pointer items-center justify-center text-on-surface-variant hover:bg-surface-container"
                              aria-label="Tambah"
                            >
                              <span className="material-symbols-outlined text-[17px]">add</span>
                            </button>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-mono text-sm font-bold">{formatRupiah(l.price * l.qty)}</p>
                          <p className="font-mono text-[10px] text-on-surface-variant">@{formatRupiah(l.price)}</p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="mt-4 grid gap-2.5 border-t border-dashed border-surface-high pt-3.5 sm:grid-cols-2">
              <div>
                <label className="label text-xs" htmlFor="posCustomer">
                  Pelanggan {isCredit ? '(wajib piutang)' : '(opsional)'}
                </label>
                <input
                  id="posCustomer"
                  className="input py-2 text-[13px]"
                  placeholder="Nama pelanggan"
                  value={customer}
                  onChange={(e) => setCustomer(e.target.value)}
                />
              </div>
              {variant === 'bengkel' ? (
                <div>
                  <label className="label text-xs" htmlFor="posPlate">Plat Nomor</label>
                  <input
                    id="posPlate"
                    className="input py-2 font-mono text-[13px] uppercase"
                    placeholder="B 1234 XYZ"
                    value={plate}
                    onChange={(e) => setPlate(e.target.value.toUpperCase())}
                  />
                </div>
              ) : variant === 'apotek' ? (
                <label className="flex cursor-pointer items-end gap-2 pb-1 text-[13px] font-semibold">
                  <input
                    type="checkbox"
                    checked={prescription}
                    onChange={(e) => setPrescription(e.target.checked)}
                    className="h-4 w-4 accent-[#1e40af]"
                  />
                  Ada resep dokter
                </label>
              ) : (
                <div className="flex items-end pb-1">
                  <p className="text-[11px] leading-4 text-on-surface-variant">
                    Konversi satuan otomatis saat mengganti satuan item di keranjang.
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="border-t border-surface-high bg-surface-lowest p-4">
            <div className="space-y-1.5 text-[13px]">
              <div className="flex justify-between text-on-surface-variant">
                <span>Subtotal</span>
                <span className="font-mono">{formatRupiah(subtotal)}</span>
              </div>
              <label className="flex cursor-pointer items-center justify-between text-on-surface-variant">
                <span className="flex items-center gap-1.5">
                  <input type="checkbox" checked={vatOn} onChange={(e) => setVatOn(e.target.checked)} className="h-3.5 w-3.5 accent-[#1e40af]" />
                  PPN 11%
                </span>
                <span className="font-mono">{formatRupiah(vat)}</span>
              </label>
              <div className="flex items-baseline justify-between border-t border-surface-high pt-2">
                <span className="text-sm font-bold">TOTAL</span>
                <span className="font-mono text-[24px] leading-7 font-extrabold text-primary">{formatRupiah(total)}</span>
              </div>
            </div>

            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-surface-high bg-surface px-3 py-2 text-xs font-semibold">
                <input type="checkbox" checked={isCredit} onChange={(e) => setIsCredit(e.target.checked)} className="h-3.5 w-3.5 accent-[#e11d48]" />
                Piutang (bayar nanti)
              </label>
              {isCredit ? (
                <div className="flex items-center rounded-lg border border-tertiary/15 bg-amber-surface px-3 py-2 text-xs font-semibold text-tertiary">
                  <span className="material-symbols-outlined mr-1.5 text-[16px]">receipt_long</span>
                  Dicatat sebagai piutang pelanggan
                </div>
              ) : (
                <select
                  value={method}
                  onChange={(e) => setMethod(e.target.value as 'Tunai' | 'QRIS' | 'Transfer')}
                  className="cursor-pointer rounded-lg border border-surface-high bg-surface px-3 py-2 text-xs font-semibold outline-none focus:border-primary-container"
                  aria-label="Metode bayar"
                >
                  <option value="Tunai">Tunai</option>
                  <option value="QRIS">QRIS</option>
                  <option value="Transfer">Transfer</option>
                </select>
              )}
            </div>

            {!isCredit && method === 'Tunai' && (
              <div className="mt-2.5">
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPaidInput(String(total))}
                    className="cursor-pointer rounded-full bg-surface-container px-3 py-1.5 text-[11px] font-bold text-primary hover:bg-surface-high"
                  >
                    Uang Pas
                  </button>
                  {[50000, 100000, 150000, 200000].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setPaidInput(String(v))}
                      className="cursor-pointer rounded-full bg-surface-container px-3 py-1.5 text-[11px] font-bold text-on-surface-variant hover:bg-surface-high"
                    >
                      {v / 1000} rb
                    </button>
                  ))}
                </div>
                <div className="mt-2 flex items-center gap-3">
                  <div className="flex flex-1 items-center rounded-lg border border-surface-high bg-surface-lowest px-3 focus-within:border-primary-container">
                    <span className="text-xs font-semibold text-on-surface-variant">Rp</span>
                    <input
                      type="number"
                      min={0}
                      inputMode="numeric"
                      className="w-full bg-transparent px-2 py-2 text-right font-mono text-sm font-bold outline-none"
                      placeholder="0"
                      value={paidInput}
                      onChange={(e) => setPaidInput(e.target.value)}
                      aria-label="Jumlah bayar"
                    />
                  </div>
                  <div className="min-w-[108px] text-right">
                    {shortfall > 0 ? (
                      <>
                        <p className="text-[10px] font-bold tracking-wide text-status-rose uppercase">Kurang</p>
                        <p className="font-mono text-sm font-bold text-status-rose">{formatRupiah(shortfall)}</p>
                      </>
                    ) : (
                      <>
                        <p className="text-[10px] font-bold tracking-wide text-on-surface-variant uppercase">Kembali</p>
                        <p className="font-mono text-sm font-bold text-status-emerald">{formatRupiah(change)}</p>
                      </>
                    )}
                  </div>
                </div>
              </div>
            )}

            <div className="mt-3.5 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => void doCheckout(false)} className="btn btn-outline py-3">
                <span className="material-symbols-outlined text-[18px]">save</span>
                Simpan
                <span className="kbd hidden sm:inline-flex">F12</span>
              </button>
              <button type="button" onClick={() => void doCheckout(true)} className="btn btn-primary py-3">
                <span className="material-symbols-outlined text-[18px]">print</span>
                Cetak Struk
                <span className="kbd hidden border-white/20 bg-white/10 text-white sm:inline-flex">F10</span>
              </button>
            </div>
          </div>
        </section>
      </main>

      {receiptTx && (
        <div className="fade-in fixed inset-0 z-50 flex items-center justify-center bg-brand-navy/70 p-4 backdrop-blur-sm">
          <div className="modal-in w-full max-w-sm rounded-2xl bg-surface-lowest p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-[20px] leading-7 font-bold">Struk Penjualan</h3>
                <p className="font-mono text-[11px] text-on-surface-variant">{receiptTx.invoiceNo}</p>
              </div>
              <button
                type="button"
                onClick={() => setReceiptTx(null)}
                className="cursor-pointer rounded-lg p-1.5 text-on-surface-variant hover:bg-surface-container"
                aria-label="Tutup"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
            <div className="mt-3 flex max-h-[50vh] justify-center overflow-auto rounded-xl bg-surface-container p-4">
              <div dangerouslySetInnerHTML={{ __html: receiptHtml }} />
            </div>
            <div className="mt-4 flex items-center justify-between gap-2">
              <div className="flex rounded-lg bg-surface-container p-0.5 text-[11px] font-bold">
                {([58, 80] as const).map((w) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => setWidth(w)}
                    className={`cursor-pointer rounded-md px-2.5 py-1.5 ${paperWidth === w ? 'bg-surface-lowest text-primary shadow-sm' : 'text-on-surface-variant'}`}
                  >
                    {w}mm
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setReceiptTx(null);
                    notify('Transaksi selesai. Siap untuk pelanggan berikutnya.');
                  }}
                  className="btn btn-outline"
                >
                  Selesai
                </button>
                <button
                  type="button"
                  onClick={() => printThermal(receiptHtml, paperWidth, 'Struk Penjualan')}
                  className="btn btn-primary"
                >
                  <span className="material-symbols-outlined text-[18px]">print</span>
                  Cetak
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showHistory && (
        <div className="fade-in fixed inset-0 z-50 flex items-center justify-center bg-brand-navy/70 p-4 backdrop-blur-sm" onClick={() => setShowHistory(false)}>
          <div className="modal-in w-full max-w-2xl rounded-2xl bg-surface-lowest p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-[20px] leading-7 font-bold">Riwayat Transaksi</h3>
                <p className="text-xs text-on-surface-variant">Tersimpan lokal di perangkat (50 transaksi terakhir).</p>
              </div>
              <button type="button" onClick={() => setShowHistory(false)} className="cursor-pointer rounded-lg p-1.5 text-on-surface-variant hover:bg-surface-container" aria-label="Tutup">
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>
            <div className="mt-4 max-h-[60vh] space-y-2 overflow-y-auto">
              {history.length === 0 ? (
                <p className="py-8 text-center text-sm text-on-surface-variant">Belum ada transaksi tersimpan.</p>
              ) : (
                history.map((t) => (
                  <div key={t.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-surface-high bg-surface px-3.5 py-2.5">
                    <div className="min-w-0">
                      <p className="font-mono text-[12px] font-bold">{t.invoiceNo}</p>
                      <p className="text-[11px] text-on-surface-variant">
                        {timeHM(t.createdAt)} · {t.cashier} · {t.isCredit ? 'Piutang' : t.method} · {t.items.length} item
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-bold">{formatRupiah(t.total)}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setShowHistory(false);
                          setReceiptTx(t);
                        }}
                        className="btn btn-outline px-2.5 py-1.5"
                      >
                        <span className="material-symbols-outlined text-[16px]">receipt_long</span>
                        Struk
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {showClose && activeShift && (
        <div className="fade-in fixed inset-0 z-50 flex items-center justify-center bg-brand-navy/70 p-4 backdrop-blur-sm">
          <div className="modal-in w-full max-w-md rounded-2xl bg-surface-lowest p-6 shadow-2xl">
            <h3 className="text-[20px] leading-7 font-bold">Tutup Shift</h3>
            <p className="mt-1 text-sm text-on-surface-variant">
              {activeShift.cashier} · shift dibuka {timeHM(activeShift.openedAt)}
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2.5 text-sm">
              {[
                ['Transaksi', `${closeStats.count}x`],
                ['Total Penjualan', formatRupiah(closeStats.total)],
                ['Tunai', formatRupiah(closeStats.cash)],
                ['Piutang', formatRupiah(closeStats.credit)],
              ].map(([l, v]) => (
                <div key={l} className="rounded-xl bg-surface p-3">
                  <p className="text-[10px] font-bold tracking-wide text-on-surface-variant uppercase">{l}</p>
                  <p className="mt-1 font-mono text-[15px] font-bold">{v}</p>
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs leading-5 text-on-surface-variant">
              Modal awal di laci: <span className="font-semibold text-on-surface">{formatRupiah(activeShift.cashFloat)}</span>. Setelah ditutup, kasir berikutnya akan membuka shift baru.
            </p>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setShowClose(false)} className="btn btn-outline py-3">Batal</button>
              <button type="button" onClick={confirmCloseShift} className="btn btn-danger py-3">Tutup Shift</button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div
          className={`fade-in fixed right-4 bottom-4 z-[60] flex max-w-sm items-start gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-xl ${
            toast.kind === 'error' ? 'bg-status-rose' : 'bg-status-emerald'
          }`}
        >
          <span className="material-symbols-outlined text-[19px]">{toast.kind === 'error' ? 'error' : 'check_circle'}</span>
          {toast.msg}
        </div>
      )}
    </div>
  );
}
