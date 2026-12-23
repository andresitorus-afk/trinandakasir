# DESIGN.md — TrinandaKasir
**Offline-First POS & B2B License Distribution Platform**
*Varian: Material · Bengkel · Apotek*

---

## 1. Brand Identity
- **Nama Produk:** TrinandaKasir
- **Tagline Utama:** *"Tiga berkat untuk toko Anda."* / *"Kasir Jalan Terus Walau Internet Putus."*
- **Logo:** Tile rounded `16px`, dasar navy `#0f172a` / `#0A192F` dengan 3 facet geometris membentuk huruf **T** + petir:
  - Sayap kiri `#38bdf8` (Material)
  - Sayap kanan `#60a5fa` (Bengkel/Jasa)
  - Pilar tengah + petir `#ffffff` (Apotek & kekuatan offline standalone)
- **Footer Struk (Mandatory):** `--- POS powered by Trinanda ---`

---

## 2. Color Tokens
| Token | Hex | Pemakaian |
| :--- | :--- | :--- |
| `primary` | `#00288e` | Aksen utama, judul, CTA utama |
| `primary-container` | `#1e40af` | Tombol utama, badge, highlight |
| `on-primary` | `#ffffff` | Teks di atas tombol primary |
| `surface` | `#faf8ff` | Latar halaman |
| `surface-container-lowest` | `#ffffff` | Kartu & panel konten |
| `surface-container` | `#eaedff` | Strip, pill, bingkai ringan |
| `surface-container-high` | `#e2e7ff` | Hover, highlight panel |
| `secondary` | `#006a61` | Varian Bengkel, aksen sukses |
| `secondary-container` | `#86f2e4` | Background khusus Bengkel |
| `tertiary` | `#4c2e00` | Varian Apotek, amber promo |
| `status-emerald` | `#10B981` | Status aktif / offline-ready / sukses |
| `status-rose` | `#E11D48` | Indikator terminal / error ringan |
| `status-amber-surface` | `#FFFBEB` | Banner promo, lisensi unused |
| `brand-navy-950` | `#0A192F` | Topbar POS, modal overlay |
| `surface-offline` | `#334155` | Terminal header, badge offline |
| `error` / `error-container` | `#ba1a1a` / `#ffdad6` | Aksi destruktif (reset perangkat) |
| `on-surface` | `#131b2e` | Teks utama |
| `on-surface-variant` | `#444653` | Teks sekunder |

---

## 3. Typography
- **UI Font:** `Plus Jakarta Sans` (weights 300–800)
- **Monospace / Code Font:** `JetBrains Mono` (weights 400–700) — untuk kunci lisensi, SKU, hash SHA-256, dan status teknis.

| Token | Size / Line-Height / Weight | Pemakaian |
| :--- | :--- | :--- |
| `headline-xl` | `40px / 48px / 800` (`-0.02em`) | Hero desktop |
| `headline-lg` | `32px / 40px / 700` | Judul section |
| `headline-md` | `22px / 28px / 700` | Judul panel |
| `headline-sm` | `18px / 24px / 600` | Judul kartu |
| `body-lg` | `16px / 26px / 400` | Deskripsi hero |
| `body-md` | `14px / 22px / 400` | Body utama |
| `body-sm` | `12px / 18px / 400` | Caption, metadata |
| `label-ui` | `13px / 16px / 600` | Tombol & label |
| `label-key` | `14px / 20px / 600` (`0.08em`) | Kunci lisensi 16-karakter |

---

## 4. Spacing, Radius & Iconography
- **Spacing Scale:** `xs: 4px`, `sm: 8px`, `md: 16px`, `lg: 24px`, `xl: 40px`
- **Container:** `max-w-7xl` (`80rem`), gutter `24px` (desktop) / `16px` (mobile)
- **Border Radius:** `DEFAULT: 4px`, `lg: 8px` (tombol), `xl: 12px` (kartu), `full: 9999px` (pill/badge)
- **Icons:** `Material Symbols Outlined` (`bolt`, `download`, `verified`, `barcode_scanner`, `foundation`, `garage`, `medication`, `receipt_long`, `key`, `qr_code_2`, `print`, `security`)

---

## 5. Layout & Screen Architecture
1. **Storefront & Katalog (`/`, `/products`):**
   - Header navbar fixed (`bg-surface/90` + blur), Offline Engine Status Strip, Hero 7/5 dengan simulasi struk real-time, Katalog 3 Varian (Material, Bengkel, Apotek), Matriks Download (PWA Desktop & APK Android), dan Tabel Paket Lisensi (Bulanan Rp 49.000, Tahunan Rp 490.000, Perpetual Rp 499.000).
2. **Checkout & Delivery (`/checkout/:planId`):**
   - Form order + metode pembayaran Midtrans Snap (QRIS, VA, Gerai Retail) + Modal Sukses menampilkan 16-digit License Key (`TRN8-MAT7-9921-KP94`).
3. **Portal Pengelola (`/login`, `/account`):**
   - Login ganda (Email/WA + Sandi Master & Quick License Lookup) dan Dashboard Side Navbar (KPI, Manajemen Lisensi & Reset Hardware 3x, Riwayat Faktur Midtrans, Bantuan 24/7).
4. **Aplikasi Kasir Offline (`/pos/:variant`, `/app/:variant`):**
   - **Login Kasir & Buka Shift:** Pemilihan profil kasir, input Cash Float, keypad PIN 6-digit, dan Modal Cetak Slip Buka Shift (preview 58mm + tanda tangan Kasir & Supervisor).
   - **Workspace Kasir POS:** Topbar `brand-navy-950`, panel kiri katalog & konversi satuan (`[F2]`), panel kanan keranjang, piutang, PPN 11%, dan cetak struk thermal (`[F10]`) dengan footer wajib `--- POS powered by Trinanda ---`.

---

## 6. States & Micro-Interactions
- **Tombol:** Hover `primary-container → primary`, `active:translate-y-px` (desktop), `active:scale-95` (mobile).
- **Status Offline/Aktif:** Indikator titik `animate-pulse` emerald (`#10B981`).
- **Toast & Modal:** Toast kanan-bawah (1.5–4 detik); modal menggunakan backdrop blur + `fade-in zoom-in`.
- **Keyboard Shortcuts (POS):** `F2` (Cari/Scan), `F10` (Cetak Struk), `F12` (Simpan Transaksi).