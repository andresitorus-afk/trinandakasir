'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { browserDb, hasSupabaseBrowser } from '@/lib/supabaseBrowser';
import { formatRupiah, getPlan } from '@/lib/plans';
import { getVariant } from '@/lib/variants';
import type { LicenseRow, OrderRow } from '@/lib/supabase';

type Tab = 'overview' | 'licenses' | 'invoices' | 'support';
type Phase = 'loading' | 'noauth' | 'dashboard' | 'lookup';

const WA = process.env.NEXT_PUBLIC_WA_NUMBER || '6281234567890';

function formatDate(iso: string | null): string {
  if (!iso) return 'Seumur hidup';
  return new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

function licStatus(l: LicenseRow): { label: string; cls: string } {
  if (l.expires_at && new Date(l.expires_at).getTime() < Date.now()) {
    return { label: 'Kedaluwarsa', cls: 'bg-error-container text-error' };
  }
  if (!l.device_hash) return { label: 'Belum Terikat', cls: 'bg-amber-surface text-tertiary' };
  return { label: 'Aktif · Terikat', cls: 'bg-status-emerald/10 text-status-emerald' };
}

const ORDER_STATUS: Record<string, { label: string; cls: string }> = {
  paid: { label: 'Lunas', cls: 'bg-status-emerald/10 text-status-emerald' },
  pending: { label: 'Menunggu', cls: 'bg-amber-surface text-tertiary' },
  failed: { label: 'Gagal', cls: 'bg-error-container text-error' },
  expired: { label: 'Kedaluwarsa', cls: 'bg-surface-container text-on-surface-variant' },
};

function LicenseCard({
  lic,
  canReset,
  busy,
  onReset,
  origin,
  onCopy,
}: {
  lic: LicenseRow;
  canReset: boolean;
  busy: boolean;
  onReset?: (l: LicenseRow) => void;
  origin: string;
  onCopy: (key: string) => void;
}) {
  const v = getVariant(lic.variant);
  const plan = getPlan(lic.plan_id);
  const st = licStatus(lic);
  const qrTarget = `${origin}/pos/${lic.variant}?key=${lic.key}`;
  const resetsLeft = Math.max(0, 3 - lic.reset_count);

  return (
    <div className="card p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="pill bg-surface-container text-primary">
              <span className="material-symbols-outlined text-[13px]">{v?.icon ?? 'key'}</span>
              {v?.name ?? lic.variant}
            </span>
            <span className="pill bg-surface text-on-surface-variant ring-1 ring-surface-high">Paket {plan?.name ?? lic.plan_id}</span>
            <span className={`pill ${st.cls}`}>
              <span className="h-1.5 w-1.5 rounded-full bg-current" />
              {st.label}
            </span>
          </div>
          <p className="mt-3 font-mono text-[19px] leading-6 font-bold tracking-[0.08em] text-primary">{lic.key}</p>
          <p className="mt-1.5 text-xs text-on-surface-variant">
            {lic.store_name || 'Toko Anda'} · Berlaku s/d <span className="font-semibold text-on-surface">{formatDate(lic.expires_at)}</span>
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-center gap-1">
          {origin && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={`https://api.qrserver.com/v1/create-qr-code/?size=104x104&margin=0&data=${encodeURIComponent(qrTarget)}`}
              alt={`QR aktivasi ${lic.key}`}
              width={104}
              height={104}
              className="rounded-lg border border-surface-high bg-white p-1"
            />
          )}
          <span className="font-mono text-[10px] text-on-surface-variant">QR binding</span>
        </div>
      </div>

      <div className="mt-4 grid gap-2 rounded-xl bg-surface p-3.5 text-xs sm:grid-cols-3">
        <div>
          <span className="block text-[10px] font-bold tracking-wide text-on-surface-variant uppercase">Terminal Terikat</span>
          <span className="mt-0.5 block truncate font-semibold">{lic.device_name ?? 'Belum ada perangkat'}</span>
        </div>
        <div>
          <span className="block text-[10px] font-bold tracking-wide text-on-surface-variant uppercase">SHA-256 Hash</span>
          <span className="mt-0.5 block truncate font-mono">{lic.device_hash ? `${lic.device_hash.slice(0, 16)}…` : '—'}</span>
        </div>
        <div>
          <span className="block text-[10px] font-bold tracking-wide text-on-surface-variant uppercase">Kuota Reset Hardware</span>
          <span className="mt-0.5 block font-semibold">
            {lic.reset_count}/3 terpakai · <span className="text-status-emerald">{resetsLeft}x tersisa</span>
          </span>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={() => onCopy(lic.key)} className="btn btn-outline">
          <span className="material-symbols-outlined text-[17px]">content_copy</span>
          Salin Kunci
        </button>
        <Link href={`/pos/${lic.variant}?key=${lic.key}`} className="btn btn-outline">
          <span className="material-symbols-outlined text-[17px]">open_in_new</span>
          Buka Kasir
        </Link>
        {canReset && onReset && (
          <button
            type="button"
            onClick={() => onReset(lic)}
            disabled={busy || lic.reset_count >= 3 || !lic.device_hash}
            className="btn btn-danger"
            title={!lic.device_hash ? 'Belum ada perangkat terikat' : lic.reset_count >= 3 ? 'Kuota reset habis' : ''}
          >
            <span className="material-symbols-outlined text-[17px]">restart_alt</span>
            {busy ? 'Mereset...' : 'Reset Hardware'}
          </button>
        )}
      </div>
      {!canReset && lic.device_hash && (
        <p className="mt-3 text-xs text-on-surface-variant">
          Masuk dengan email pembelian untuk melakukan reset hardware mandiri (maks. 3x).
        </p>
      )}
    </div>
  );
}

export default function AccountClient() {
  const [phase, setPhase] = useState<Phase>('loading');
  const [tab, setTab] = useState<Tab>('overview');
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [licenses, setLicenses] = useState<LicenseRow[]>([]);
  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [quickLic, setQuickLic] = useState<LicenseRow | null>(null);
  const [quickOrders, setQuickOrders] = useState<OrderRow[]>([]);
  const [quickKeyInput, setQuickKeyInput] = useState('');
  const [origin, setOrigin] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyKey, setBusyKey] = useState('');
  const [orderChecking, setOrderChecking] = useState(false);

  const loadOwner = useCallback(async (userEmail: string) => {
    const db = browserDb();
    const em = userEmail.toLowerCase();
    const [licRes, ordRes] = await Promise.all([
      db.from('licenses').select('*').eq('email', em).order('created_at', { ascending: false }),
      db.from('orders').select('*').eq('email', em).order('created_at', { ascending: false }),
    ]);
    if (licRes.error) throw new Error(licRes.error.message);
    if (ordRes.error) throw new Error(ordRes.error.message);
    setLicenses((licRes.data as LicenseRow[]) ?? []);
    setOrders((ordRes.data as OrderRow[]) ?? []);
  }, []);

  const loadLookup = useCallback(async (key: string) => {
    setError('');
    try {
      const res = await fetch(`/api/license?key=${encodeURIComponent(key.trim().toUpperCase())}`, { cache: 'no-store' });
      const j = (await res.json()) as { license?: LicenseRow; orders?: OrderRow[]; error?: string };
      if (!res.ok || !j.license) throw new Error(j.error || 'Lisensi tidak ditemukan.');
      setQuickLic(j.license);
      setQuickOrders(j.orders ?? []);
      setPhase('lookup');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat lisensi.');
      setPhase('noauth');
    }
  }, []);

  useEffect(() => {
    setOrigin(window.location.origin);
    const sp = new URLSearchParams(window.location.search);
    const orderParam = sp.get('order');
    const keyParam = sp.get('key');

    (async () => {
      let emailForLoad = '';
      if (hasSupabaseBrowser()) {
        try {
          const { data } = await browserDb().auth.getSession();
          if (data.session?.user?.email) {
            emailForLoad = data.session.user.email;
            setEmail(emailForLoad);
            setToken(data.session.access_token);
          }
        } catch {
          // ignore
        }
      }

      if (orderParam) {
        setOrderChecking(true);
        setNotice(`Memeriksa status pembayaran order ${orderParam}...`);
        let resolved = false;
        try {
          for (let i = 0; i < 10; i++) {
            const res = await fetch(`/api/license?order_id=${encodeURIComponent(orderParam)}`, { cache: 'no-store' });
            if (res.ok) {
              const j = (await res.json()) as { order?: { status: string; license_key: string | null } };
              if (j.order?.status === 'paid' && j.order.license_key) {
                setNotice(`Pembayaran berhasil! Kunci lisensi Anda: ${j.order.license_key}`);
                resolved = true;
                break;
              }
              if (j.order && j.order.status !== 'pending') {
                setNotice(`Order ${orderParam} berstatus: ${j.order.status}.`);
                resolved = true;
                break;
              }
            }
            await new Promise((r) => setTimeout(r, 2000));
          }
        } catch {
          resolved = true;
          setNotice(`Order ${orderParam} sedang diproses. Muat ulang halaman ini beberapa saat lagi.`);
        }
        if (!resolved) {
          setNotice(
            `Pembayaran order ${orderParam} masih menunggu. Setelah selesai, masuk dengan email pembelian untuk melihat lisensi Anda.`,
          );
        }
        setOrderChecking(false);
        window.history.replaceState(null, '', '/account');
      }

      try {
        if (emailForLoad) {
          await loadOwner(emailForLoad);
          setPhase('dashboard');
        } else if (keyParam) {
          await loadLookup(keyParam);
        } else {
          setPhase('noauth');
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Gagal memuat data akun.');
        setPhase(emailForLoad ? 'dashboard' : 'noauth');
      }
    })();
  }, [loadLookup, loadOwner]);

  const copyKey = useCallback(async (key: string) => {
    try {
      await navigator.clipboard.writeText(key);
      setNotice(`Kunci ${key} tersalin ke clipboard.`);
    } catch {
      setNotice(`Kunci: ${key}`);
    }
  }, []);

  const resetDevice = async (lic: LicenseRow) => {
    if (!window.confirm(`Reset hardware lisensi ${lic.key}?\nSisa kuota setelah reset: ${2 - lic.reset_count}x.`)) return;
    setBusyKey(lic.key);
    setError('');
    try {
      const res = await fetch('/api/license/reset', {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
        body: JSON.stringify({ key: lic.key }),
      });
      const j = (await res.json()) as { license?: LicenseRow; error?: string };
      if (!res.ok || !j.license) throw new Error(j.error || 'Reset gagal.');
      setLicenses((ls) => ls.map((l) => (l.key === lic.key ? j.license! : l)));
      setNotice(`Hardware untuk ${lic.key} berhasil di-reset. Perangkat baru kini bisa diaktivasi.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reset gagal.');
    } finally {
      setBusyKey('');
    }
  };

  const logout = async () => {
    try {
      await browserDb().auth.signOut();
    } catch {
      // ignore
    }
    window.location.href = '/';
  };

  const submitLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const k = quickKeyInput.trim().toUpperCase();
    if (!/^TRN8-[A-Z]{3}\d-\d{4}-[A-Z0-9]{4}$/.test(k)) {
      setError('Format kunci lisensi: TRN8-MAT7-9921-KP94.');
      return;
    }
    setError('');
    loadLookup(k);
  };

  const kpi = useMemo(() => {
    const bound = licenses.filter((l) => l.device_hash).length;
    const resets = licenses.reduce((a, l) => a + l.reset_count, 0);
    const paid = orders.filter((o) => o.status === 'paid').reduce((a, o) => a + o.amount, 0);
    return [
      { label: 'Total Lisensi', value: String(licenses.length), icon: 'key', hint: 'Lisensi milik akun ini' },
      { label: 'Terminal Terikat', value: String(bound), icon: 'devices', hint: 'Perangkat aktif dengan SHA-256' },
      { label: 'Reset Terpakai', value: `${resets}/3`, icon: 'restart_alt', hint: 'Kuota reset per lisensi' },
      { label: 'Total Belanja Lunas', value: formatRupiah(paid), icon: 'payments', hint: `${orders.filter((o) => o.status === 'paid').length} faktur Midtrans` },
    ];
  }, [licenses, orders]);

  const navItems: { id: Tab; label: string; icon: string }[] = [
    { id: 'overview', label: 'Dashboard', icon: 'dashboard' },
    { id: 'licenses', label: 'Lisensi & Perangkat', icon: 'key' },
    { id: 'invoices', label: 'Faktur Midtrans', icon: 'receipt_long' },
    { id: 'support', label: 'Bantuan 24/7', icon: 'support_agent' },
  ];

  if (phase === 'loading') {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <span className="h-7 w-7 animate-spin rounded-full border-2 border-primary/20 border-t-primary" />
      </div>
    );
  }

  if (phase === 'noauth') {
    return (
      <div className="mx-auto max-w-xl space-y-4">
        {notice && (
          <div className="fade-in flex items-start gap-2 rounded-xl border border-status-emerald/20 bg-status-emerald/10 px-4 py-3 text-sm font-medium text-status-emerald">
            <span className="material-symbols-outlined text-[19px]">verified</span>
            <span className="break-all">{notice}</span>
          </div>
        )}
        {error && (
          <div className="flex items-start gap-2 rounded-xl bg-error-container px-4 py-3 text-sm font-medium text-error">
            <span className="material-symbols-outlined text-[19px]">error</span>
            {error}
          </div>
        )}
        <div className="card p-7 text-center">
          <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-container text-primary">
            <span className="material-symbols-outlined text-[30px]">lock</span>
          </span>
          <h1 className="mt-4 text-[24px] leading-8 font-bold">Portal Pengelola</h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-on-surface-variant">
            Masuk dengan email bisnis Anda untuk melihat lisensi, faktur, dan mereset hardware. Atau cek lisensi cepat dengan kunci 16 karakter.
          </p>
          <Link href="/login" className="btn btn-primary mt-5 px-6 py-3">
            <span className="material-symbols-outlined text-[18px]">login</span>
            Masuk / Daftar
          </Link>
          <div className="my-6 flex items-center gap-3 text-[11px] font-bold tracking-widest text-on-surface-variant uppercase">
            <span className="h-px flex-1 bg-surface-high" />
            atau
            <span className="h-px flex-1 bg-surface-high" />
          </div>
          <form onSubmit={submitLookup} className="text-left">
            <label className="label" htmlFor="quickKey">Quick License Lookup</label>
            <div className="flex gap-2">
              <input
                id="quickKey"
                className="input font-mono tracking-[0.08em] uppercase"
                placeholder="TRN8-MAT7-9921-KP94"
                value={quickKeyInput}
                onChange={(e) => setQuickKeyInput(e.target.value.toUpperCase())}
                maxLength={19}
              />
              <button type="submit" className="btn btn-outline shrink-0">Cek</button>
            </div>
            {error && <p className="mt-3 text-sm font-medium text-error">{error}</p>}
          </form>
        </div>
      </div>
    );
  }

  if (phase === 'lookup' && quickLic) {
    return (
      <div className="mx-auto max-w-3xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-mono text-xs font-semibold tracking-widest text-primary uppercase">Quick License Lookup</p>
            <h1 className="mt-1 text-[26px] leading-8 font-bold">Detail Lisensi</h1>
          </div>
          <div className="flex gap-2">
            <Link href="/account" className="btn btn-outline">Cek Kunci Lain</Link>
            <Link href="/login" className="btn btn-primary">Masuk untuk Reset</Link>
          </div>
        </div>
        {notice && <div className="rounded-lg bg-surface-container px-4 py-3 text-sm font-medium text-primary">{notice}</div>}
        {error && <div className="rounded-lg bg-error-container px-4 py-3 text-sm font-medium text-error">{error}</div>}
        <LicenseCard lic={quickLic} canReset={false} busy={false} origin={origin} onCopy={copyKey} />
        <InvoicesTable orders={quickOrders} />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {notice && (
        <div className="fade-in flex items-start gap-2 rounded-xl border border-status-emerald/20 bg-status-emerald/10 px-4 py-3 text-sm font-medium text-status-emerald">
          <span className="material-symbols-outlined text-[19px]">verified</span>
          <span className="break-all">{notice}</span>
        </div>
      )}
      {error && (
        <div className="flex items-start gap-2 rounded-xl bg-error-container px-4 py-3 text-sm font-medium text-error">
          <span className="material-symbols-outlined text-[19px]">error</span>
          {error}
        </div>
      )}
      {orderChecking && (
        <div className="flex items-center gap-2 rounded-xl bg-surface-container px-4 py-3 text-sm font-medium text-primary">
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-primary/20 border-t-primary" />
          Memeriksa status pembayaran...
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-[236px_1fr]">
        <aside className="card h-fit p-3 lg:sticky lg:top-24">
          <div className="hidden items-center gap-2.5 px-2 py-2 lg:flex">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-surface-container text-primary">
              <span className="material-symbols-outlined text-[20px]">storefront</span>
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold">Portal Pengelola</p>
              <p className="truncate text-[11px] text-on-surface-variant">{email}</p>
            </div>
          </div>
          <nav className="mt-1 flex gap-1 overflow-x-auto lg:flex-col">
            {navItems.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => setTab(n.id)}
                className={`flex shrink-0 cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 text-left text-[13px] font-semibold transition ${
                  tab === n.id ? 'bg-primary-container text-on-primary' : 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface'
                }`}
              >
                <span className="material-symbols-outlined text-[19px]">{n.icon}</span>
                {n.label}
              </button>
            ))}
          </nav>
          <button type="button" onClick={logout} className="mt-1 flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 text-[13px] font-semibold text-on-surface-variant hover:bg-error-container hover:text-error">
            <span className="material-symbols-outlined text-[19px]">logout</span>
            Keluar
          </button>
        </aside>

        <div className="min-w-0 space-y-5">
          {tab === 'overview' && (
            <>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {kpi.map((k) => (
                  <div key={k.label} className="card p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold tracking-wide text-on-surface-variant uppercase">{k.label}</span>
                      <span className="material-symbols-outlined text-[19px] text-primary-container">{k.icon}</span>
                    </div>
                    <p className="mt-2 text-[22px] leading-7 font-extrabold tracking-tight">{k.value}</p>
                    <p className="mt-0.5 text-[11px] text-on-surface-variant">{k.hint}</p>
                  </div>
                ))}
              </div>

              <div className="card overflow-hidden">
                <div className="flex items-center justify-between border-b border-surface-high px-5 py-4">
                  <div>
                    <h2 className="text-[18px] leading-6 font-semibold">Lisensi Terbaru</h2>
                    <p className="text-xs text-on-surface-variant">Pantau status ikatan perangkat Anda.</p>
                  </div>
                  <button type="button" onClick={() => setTab('licenses')} className="btn btn-outline">
                    Semua lisensi
                  </button>
                </div>
                <div className="space-y-4 p-5">
                  {licenses.length === 0 ? (
                    <EmptyLicenses />
                  ) : (
                    licenses.slice(0, 2).map((l) => (
                      <LicenseCard key={l.key} lic={l} canReset busy={busyKey === l.key} onReset={resetDevice} origin={origin} onCopy={copyKey} />
                    ))
                  )}
                </div>
              </div>
            </>
          )}

          {tab === 'licenses' && (
            <div>
              <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h1 className="text-[24px] leading-8 font-bold">Lisensi &amp; Perangkat</h1>
                  <p className="text-sm text-on-surface-variant">Setiap lisensi mengikat 1 perangkat via SHA-256.</p>
                </div>
              </div>
              <div className="space-y-4">
                {licenses.length === 0 ? <div className="card p-6"><EmptyLicenses /></div> : licenses.map((l) => (
                  <LicenseCard key={l.key} lic={l} canReset busy={busyKey === l.key} onReset={resetDevice} origin={origin} onCopy={copyKey} />
                ))}
              </div>
            </div>
          )}

          {tab === 'invoices' && (
            <div>
              <div className="mb-4">
                <h1 className="text-[24px] leading-8 font-bold">Riwayat Faktur Midtrans</h1>
                <p className="text-sm text-on-surface-variant">Semua transaksi pembelian lisensi akun ini.</p>
              </div>
              <InvoicesTable orders={orders} />
            </div>
          )}

          {tab === 'support' && (
            <div className="card p-6 md:p-8">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-status-emerald/10 text-status-emerald">
                <span className="material-symbols-outlined text-[26px]">support_agent</span>
              </span>
              <h1 className="mt-4 text-[24px] leading-8 font-bold">Bantuan Teknisi 24/7</h1>
              <p className="mt-2 max-w-xl text-sm leading-6 text-on-surface-variant">
                Butuh bantuan aktivasi, ganti perangkat di luar kuota reset, atau pemulihan akun? Tim teknisi kami siap via WhatsApp kapan saja.
              </p>
              <a
                href={`https://wa.me/${WA}?text=${encodeURIComponent(`Halo teknisi TrinandaKasir, saya butuh bantuan. Email akun: ${email}`)}`}
                target="_blank"
                rel="noreferrer"
                className="btn btn-emerald mt-5 px-5 py-3"
              >
                <span className="material-symbols-outlined text-[19px]">chat</span>
                Chat Teknisi via WhatsApp
              </a>
              <div className="mt-8 grid gap-4 border-t border-surface-high pt-6 md:grid-cols-3">
                {[
                  ['1', 'Beli lisensi', 'Pilih paket dan bayar melalui Midtrans Snap (QRIS/VA/Gerai).'],
                  ['2', 'Aktivasi kasir', 'Buka /pos/{varian}, masukkan kunci, perangkat otomatis terkunci SHA-256.'],
                  ['3', 'Reset mandiri', 'Ganti perangkat? Klik Reset Hardware di portal, maksimal 3x per lisensi.'],
                ].map(([n, t, d]) => (
                  <div key={n} className="rounded-xl bg-surface p-4">
                    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary-container font-mono text-xs font-bold text-white">{n}</span>
                    <p className="mt-2.5 text-sm font-bold">{t}</p>
                    <p className="mt-1 text-xs leading-5 text-on-surface-variant">{d}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function EmptyLicenses() {
  return (
    <div className="py-4 text-center">
      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-container text-on-surface-variant">
        <span className="material-symbols-outlined text-[26px]">key_off</span>
      </span>
      <p className="mt-3 text-sm font-bold">Belum ada lisensi</p>
      <p className="mx-auto mt-1 max-w-sm text-xs leading-5 text-on-surface-variant">
        Beli lisensi dengan email ini, atau gunakan Quick License Lookup jika membeli dengan email lain.
      </p>
      <Link href="/products#harga" className="btn btn-primary mt-4">
        Lihat Paket Lisensi
      </Link>
    </div>
  );
}

function InvoicesTable({ orders }: { orders: OrderRow[] }) {
  if (orders.length === 0) {
    return (
      <div className="card p-8 text-center text-sm text-on-surface-variant">
        Belum ada faktur Midtrans untuk akun ini.
      </div>
    );
  }
  return (
    <div className="card overflow-x-auto">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead className="bg-surface-container text-[11px] font-bold tracking-wide text-on-surface-variant uppercase">
          <tr>
            <th className="px-4 py-3">Order ID</th>
            <th className="px-4 py-3">Tanggal</th>
            <th className="px-4 py-3">Paket</th>
            <th className="px-4 py-3">Varian</th>
            <th className="px-4 py-3 text-right">Jumlah</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3">Lisensi</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-surface-high">
          {orders.map((o) => {
            const st = ORDER_STATUS[o.status] ?? ORDER_STATUS.pending;
            return (
              <tr key={o.order_id}>
                <td className="px-4 py-3 font-mono text-xs font-semibold">{o.order_id}</td>
                <td className="px-4 py-3 text-xs text-on-surface-variant">{formatDate(o.created_at)}</td>
                <td className="px-4 py-3">{getPlan(o.plan_id)?.name ?? o.plan_id}</td>
                <td className="px-4 py-3">{getVariant(o.variant)?.name ?? o.variant}</td>
                <td className="px-4 py-3 text-right font-semibold">{formatRupiah(o.amount)}</td>
                <td className="px-4 py-3"><span className={`pill ${st.cls}`}>{st.label}</span></td>
                <td className="px-4 py-3 font-mono text-xs">{o.license_key ?? '—'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
