# TrinandaKasir

Offline-first POS & B2B license distribution platform untuk **Material**, **Bengkel**, dan **Apotek**. Dibangun dengan Next.js 16 (App Router), Tailwind CSS v4, Supabase (Postgres + Auth), dan Midtrans Snap.

## Fitur

| Area | Route | Isi |
| :--- | :--- | :--- |
| Storefront | `/` | Hero + simulasi struk real-time, status offline engine, katalog 3 varian, download matrix, tabel harga |
| Katalog | `/products` | Perbandingan fitur, download PWA/APK, paket lisensi |
| Checkout | `/checkout/:planId` | Form order + Midtrans Snap (QRIS, VA, Gerai Retail) + modal kunci lisensi 16 karakter |
| Portal Pengelola | `/login`, `/account` | Supabase Auth (email + sandi), Quick License Lookup, KPI, manajemen lisensi, QR binding, reset hardware 3x, riwayat faktur, bantuan WhatsApp |
| Kasir Offline | `/pos/:variant`, `/app/:variant` | Aktivasi SHA-256 hardware lock, login kasir + cash float + PIN 6 digit, slip buka shift 58mm, katalog + konversi satuan, piutang, PPN 11%, quick pay, struk thermal 58/80mm, riwayat transaksi, tutup shift |

API: `/api/checkout`, `/api/midtrans/webhook` (verifikasi SHA-512), `/api/license` (lookup by key / order id + status sync), `/api/license/activate`, `/api/license/reset`.

## 1. Setup Supabase

1. Buat project di [supabase.com](https://supabase.com).
2. Buka **SQL Editor** → jalankan isi [`supabase/schema.sql`](supabase/schema.sql).
3. (Opsional) **Authentication → Providers → Email** → nonaktifkan *Confirm email* agar pengguna langsung bisa masuk setelah daftar.
4. Salin dari **Project Settings → API**:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (hanya server, jangan pernah expose ke browser)

## 2. Setup Midtrans Sandbox

1. Login [dashboard.sandbox.midtrans.com](https://dashboard.sandbox.midtrans.com) → **Settings → Access Keys** → salin *Client Key* dan *Server Key*.
2. Isi `MIDTRANS_SERVER_KEY` dan `MIDTRANS_IS_PRODUCTION=false` (wajib). `NEXT_PUBLIC_MIDTRANS_CLIENT_KEY` opsional: jika diisi, checkout membuka popup Snap; jika kosong, checkout memakai redirect ke halaman Snap hosted.
3. Setelah deploy ke Vercel, daftarkan **Payment Notification URL**:
   `https://<domain-vercel-anda>/api/midtrans/webhook`
4. Untuk simulasi pembayaran sandbox, bayar via Snap lalu selesaikan transaksi di [simulator.sandbox.midtrans.com](https://simulator.sandbox.midtrans.com) (atau halaman Snap sandbox). Webhook akan menandai order `paid` dan menerbitkan lisensi; halaman akun juga melakukan polling status (`/api/license?order_id=`) sebagai fallback meski webhook belum didaftarkan.

## 3. Environment

```bash
cp .env.example .env.local
```

Isi semua variabel di `.env.local` (lihat `.env.example`). `NEXT_PUBLIC_SITE_URL` dipakai untuk callback finish Midtrans.

## 4. Jalankan Lokal

```bash
npm install
npm run dev
```

Buka `http://localhost:3000`.

Verifikasi:

```bash
npx tsx scripts/check.ts        # format kunci, struk, status pembayaran
node scripts/e2e-mock.mjs       # 20 cek API: webhook SHA-512, lisensi, aktivasi, reset 3x
node scripts/e2e-real.mjs       # 14 cek end-to-end vs Supabase + Midtrans asli (spawn server di :3102)
node scripts/e2e-prod.mjs      # 8 cek smoke terhadap deployment produksi (default https://trinandakasir-app.vercel.app)
npm run build                   # production build + typecheck
```

## Deployment Aktif

- Produksi: **https://trinandakasir-app.vercel.app** (Vercel project `trinandakasir-app`, akun `andresitorus-afk`, Node 26.x)
- Supabase project: `hmhrwjmjwtbqzqxfznit` (schema + RLS + grants sudah diterapkan, email auto-confirm aktif, `site_url` = domain produksi)
- Midtrans: server key sandbox aktif; setiap transaksi Snap mengirim header `X-Override-Notification: https://trinandakasir-app.vercel.app/api/midtrans/webhook`. Pengiriman webhook dari Midtrans sandbox belum terverifikasi (simulator tidak memicu notifikasi ke endpoint), jadi status pembayaran disinkronkan lewat `GET /api/license?order_id=` (polling di halaman akun) dan endpoint `/api/midtrans/webhook` tetap siap menerima notifikasi asli (setting Notification URL di dashboard Midtrans disarankan untuk produksi).
- Harga: Bulanan Rp 49.000, Tahunan Rp 490.000, Perpetual Rp 499.000 (`lib/plans.ts`).
- Auto-deploy GitHub → Vercel membutuhkan koneksi login GitHub di akun Vercel (Account Settings → Login Connections → Connect GitHub), lalu `npx vercel git connect`. Tanpa itu, deploy manual dengan `npx vercel --prod --yes --scope andresitorus-afk`.

## 5. Deploy ke Vercel

1. Push repo ini ke GitHub/GitLab.
2. Di [vercel.com/new](https://vercel.com/new), import repo (framework terdeteksi otomatis: Next.js).
3. Tambahkan semua environment variable dari `.env.local` di **Project Settings → Environment Variables** (wajib ada saat build karena variabel `NEXT_PUBLIC_*` di-inline).
4. Deploy. Atau via CLI:

```bash
npx vercel login
npx vercel --prod
```

5. Update `NEXT_PUBLIC_SITE_URL=https://<domain-vercel-anda>` lalu redeploy, dan daftarkan webhook Midtrans ke `/api/midtrans/webhook`.

## Catatan PWA / APK

- Service worker (`public/sw.js`) aktif di production dan menyimpan app shell + aset untuk pemakaian offline. Setelah aktivasi lisensi, kasir berjalan penuh tanpa internet.
- Tombol **Android (.APK)** mengarah ke `/app/:variant` (PWA installable / WebAPK). Untuk file `.apk` asli, bungkus URL tersebut sebagai TWA dengan PWABuilder atau Bubblewrap.
- Lisensi mengikat 1 perangkat via SHA-256; aktivasi pertama butuh internet, setelah itu tersimpan lokal di IndexedDB.
- Footer wajib `--- POS powered by Trinanda ---` tercetak di setiap struk dan slip shift.
