'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { browserDb, hasSupabaseBrowser } from '@/lib/supabaseBrowser';

type Tab = 'login' | 'register' | 'lookup';

export default function LoginPage() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [key, setKey] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    if (!hasSupabaseBrowser()) {
      setChecking(false);
      return;
    }
    browserDb()
      .auth.getSession()
      .then(({ data }) => {
        if (data.session) router.replace('/account');
        else setChecking(false);
      })
      .catch(() => setChecking(false));
  }, [router]);

  const submitAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfo('');
    if (!email.trim() || password.length < 6) {
      setError('Masukkan email valid dan kata sandi minimal 6 karakter.');
      return;
    }
    if (!hasSupabaseBrowser()) {
      setError('Supabase belum dikonfigurasi. Isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY.');
      return;
    }
    setBusy(true);
    try {
      const db = browserDb();
      if (tab === 'login') {
        const { error: err } = await db.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
        if (err) throw new Error(err.message);
        router.replace('/account');
      } else {
        const { data, error: err } = await db.auth.signUp({ email: email.trim().toLowerCase(), password });
        if (err) throw new Error(err.message);
        if (data.session) {
          router.replace('/account');
        } else {
          setInfo('Pendaftaran berhasil! Cek email untuk konfirmasi, lalu masuk. (Atau minta admin menonaktifkan konfirmasi email di Supabase Auth.)');
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Autentikasi gagal.';
      setError(
        msg.toLowerCase().includes('invalid login')
          ? 'Email atau kata sandi salah.'
          : msg.toLowerCase().includes('already registered')
            ? 'Email sudah terdaftar. Silakan masuk.'
            : msg,
      );
    } finally {
      setBusy(false);
    }
  };

  const submitLookup = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const k = key.trim().toUpperCase();
    if (!/^TRN8-[A-Z]{3}\d-\d{4}-[A-Z0-9]{4}$/.test(k)) {
      setError('Format kunci lisensi: TRN8-MAT7-9921-KP94.');
      return;
    }
    router.push(`/account?key=${encodeURIComponent(k)}`);
  };

  if (checking) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <span className="h-6 w-6 animate-spin rounded-full border-2 border-primary/20 border-t-primary" />
      </div>
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_1.05fr]">
      <div className="hidden flex-col justify-between rounded-2xl bg-brand-navy p-8 text-white lg:flex">
        <div>
          <span className="pill bg-white/10 text-sky-300">
            <span className="material-symbols-outlined text-[14px]">cloud</span>
            Portal Pengelola
          </span>
          <h2 className="mt-4 text-[30px] leading-9 font-extrabold tracking-tight">
            Kelola lisensi &amp; terminal kasir dari satu tempat.
          </h2>
          <p className="mt-3 text-sm leading-6 text-white/70">
            Pantau perangkat terikat, reset hardware hingga 3x, dan lihat riwayat faktur Midtrans Anda.
          </p>
        </div>
        <ul className="space-y-3 text-sm text-white/80">
          {[
            ['key', 'Quick License Lookup via 16 karakter kunci'],
            ['devices', 'Binding SHA-256 & reset hardware mandiri 3x'],
            ['receipt_long', 'Riwayat faktur Midtrans lengkap'],
            ['support_agent', 'Bantuan teknisi 24/7 via WhatsApp'],
          ].map(([icon, text]) => (
            <li key={icon} className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10">
                <span className="material-symbols-outlined text-[18px]">{icon}</span>
              </span>
              {text}
            </li>
          ))}
        </ul>
      </div>

      <div className="card p-6 md:p-8">
        <div className="flex rounded-lg bg-surface-container p-1">
          {(
            [
              ['login', 'Masuk'],
              ['register', 'Daftar'],
              ['lookup', 'Quick Lookup'],
            ] as [Tab, string][]
          ).map(([t, label]) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                setTab(t);
                setError('');
                setInfo('');
              }}
              className={`flex-1 cursor-pointer rounded-md px-3 py-2 text-[13px] font-semibold transition ${
                tab === t ? 'bg-surface-lowest text-primary shadow-sm' : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {!hasSupabaseBrowser() && (
          <div className="mt-5 rounded-lg bg-amber-surface px-4 py-3 text-[13px] leading-5 text-tertiary ring-1 ring-tertiary/10">
            Supabase belum dikonfigurasi. Isi <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code>,{' '}
            <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>, dan{' '}
            <code className="font-mono">SUPABASE_SERVICE_ROLE_KEY</code> di environment.
          </div>
        )}

        {tab === 'lookup' ? (
          <form onSubmit={submitLookup} className="mt-6">
            <h1 className="text-[22px] leading-7 font-bold">Cek Lisensi Cepat</h1>
            <p className="mt-1 text-sm text-on-surface-variant">
              Masukkan 16 karakter kunci lisensi untuk melihat status perangkat dan riwayat faktur.
            </p>
            <label className="label mt-5" htmlFor="licenseKey">Kunci Lisensi</label>
            <input
              id="licenseKey"
              className="input font-mono tracking-[0.08em] uppercase"
              placeholder="TRN8-MAT7-9921-KP94"
              value={key}
              onChange={(e) => setKey(e.target.value.toUpperCase())}
              maxLength={19}
            />
            {error && <p className="mt-3 text-sm font-medium text-error">{error}</p>}
            <button type="submit" className="btn btn-primary mt-5 w-full py-3">
              <span className="material-symbols-outlined text-[18px]">search</span>
              Lihat Lisensi
            </button>
            <p className="mt-3 text-xs text-on-surface-variant">
              Untuk reset hardware, masuk dengan email yang dipakai saat pembelian.
            </p>
          </form>
        ) : (
          <form onSubmit={submitAuth} className="mt-6">
            <h1 className="text-[22px] leading-7 font-bold">{tab === 'login' ? 'Masuk ke Portal' : 'Buat Akun Pengelola'}</h1>
            <p className="mt-1 text-sm text-on-surface-variant">
              {tab === 'login'
                ? 'Gunakan email bisnis dan kata sandi master Anda.'
                : 'Gunakan email yang sama dengan saat checkout agar lisensi otomatis terhubung.'}
            </p>
            <div className="mt-5">
              <label className="label" htmlFor="email">Email Bisnis</label>
              <input id="email" type="email" className="input" placeholder="budi@tokojaya.id" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
            </div>
            <div className="mt-4">
              <label className="label" htmlFor="password">Kata Sandi Master</label>
              <input
                id="password"
                type="password"
                className="input"
                placeholder="Minimal 6 karakter"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
              />
            </div>
            {error && <p className="mt-3 text-sm font-medium text-error">{error}</p>}
            {info && <p className="mt-3 text-sm font-medium text-primary">{info}</p>}
            <button type="submit" disabled={busy} className="btn btn-primary mt-5 w-full py-3">
              {busy ? 'Memproses...' : tab === 'login' ? 'Masuk ke Portal' : 'Daftar Sekarang'}
            </button>
            <p className="mt-4 text-center text-xs text-on-surface-variant">
              Belum punya akun?{' '}
              <button type="button" className="cursor-pointer font-semibold text-primary underline-offset-2 hover:underline" onClick={() => setTab(tab === 'login' ? 'register' : 'login')}>
                {tab === 'login' ? 'Daftar di sini' : 'Masuk di sini'}
              </button>
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
