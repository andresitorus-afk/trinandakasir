import Link from 'next/link';

export function Logo({ className = 'h-10 w-10' }: { className?: string }) {
  return (
    <span className={`inline-flex shrink-0 items-center justify-center rounded-2xl bg-brand-navy ${className}`}>
      <svg viewBox="0 0 32 32" className="h-[72%] w-[72%]" aria-hidden="true">
        <rect x="5" y="6" width="9" height="7" rx="1.5" fill="#38bdf8" />
        <rect x="18" y="6" width="9" height="7" rx="1.5" fill="#60a5fa" />
        <rect x="13" y="6" width="6" height="20" rx="1.5" fill="#ffffff" />
        <path d="M17.4 10.2 13.6 17.2h2.8l-1.1 5.4 4.3-7.6h-2.8z" fill="#0A192F" />
      </svg>
    </span>
  );
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-surface-high/70 bg-surface/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 md:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <Logo className="h-9 w-9" />
          <span className="text-[17px] font-extrabold tracking-tight">
            Trinanda<span className="text-primary-container">Kasir</span>
          </span>
        </Link>
        <nav className="hidden items-center gap-1 text-[13px] font-semibold text-on-surface-variant md:flex">
          <Link href="/" className="rounded-lg px-3 py-2 hover:bg-surface-container hover:text-on-surface">
            Beranda
          </Link>
          <Link href="/products" className="rounded-lg px-3 py-2 hover:bg-surface-container hover:text-on-surface">
            Katalog &amp; Harga
          </Link>
          <Link href="/products#download" className="rounded-lg px-3 py-2 hover:bg-surface-container hover:text-on-surface">
            Download
          </Link>
        </nav>
        <div className="flex items-center gap-2">
          <Link href="/login" className="btn btn-outline hidden sm:inline-flex">
            <span className="material-symbols-outlined text-[18px]">cloud</span>
            Portal Pengelola
          </Link>
          <Link href="/products#harga" className="btn btn-primary">
            Beli Lisensi
          </Link>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-surface-high bg-surface-lowest">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 md:grid-cols-[1.4fr_1fr_1fr] md:px-6">
        <div>
          <div className="flex items-center gap-2.5">
            <Logo className="h-10 w-10" />
            <span className="text-lg font-extrabold">TrinandaKasir</span>
          </div>
          <p className="mt-3 max-w-sm text-sm leading-6 text-on-surface-variant">
            Tiga berkat untuk toko Anda. Kasir offline-first untuk Material, Bengkel, dan Apotek — tanpa internet pun jalan terus.
          </p>
          <p className="mt-4 font-mono text-xs font-semibold text-primary">--- POS powered by Trinanda ---</p>
        </div>
        <div>
          <p className="text-[13px] font-bold tracking-wide text-on-surface">Produk</p>
          <ul className="mt-3 space-y-2 text-sm text-on-surface-variant">
            <li><Link href="/products" className="hover:text-primary">Katalog Varian</Link></li>
            <li><Link href="/products#harga" className="hover:text-primary">Paket Lisensi</Link></li>
            <li><Link href="/products#download" className="hover:text-primary">Download PWA / APK</Link></li>
            <li><Link href="/pos/material" className="hover:text-primary">Aplikasi Kasir</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-[13px] font-bold tracking-wide text-on-surface">Pengelola</p>
          <ul className="mt-3 space-y-2 text-sm text-on-surface-variant">
            <li><Link href="/login" className="hover:text-primary">Masuk Portal</Link></li>
            <li><Link href="/account" className="hover:text-primary">Dashboard Lisensi</Link></li>
            <li><span className="text-on-surface-variant/70">Dukungan teknis 24/7 via WhatsApp</span></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-surface-high px-4 py-5 text-center text-xs text-on-surface-variant md:px-6">
        © 2026 TrinandaKasir. Offline-first POS &amp; B2B License Distribution Platform.
      </div>
    </footer>
  );
}
