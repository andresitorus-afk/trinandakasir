import type { Metadata, Viewport } from 'next';
import { Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import PwaRegister from './components/PwaRegister';

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700', '800'],
  variable: '--font-jakarta',
  display: 'swap',
});

const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jetbrains',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'TrinandaKasir — Kasir Offline-First untuk Material, Bengkel & Apotek',
    template: '%s · TrinandaKasir',
  },
  description:
    'POS offline-first untuk UMKM Indonesia: Material, Bengkel, dan Apotek. Kasir jalan terus walau internet putus. Lisensi sekali bayar, cetak struk thermal 58mm/80mm.',
  applicationName: 'TrinandaKasir',
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, title: 'TrinandaKasir', statusBarStyle: 'black-translucent' },
};

export const viewport: Viewport = {
  themeColor: '#0A192F',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${jakarta.variable} ${jetbrains.variable}`}>
      <head>
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=swap"
        />
      </head>
      <body>
        {children}
        <PwaRegister />
      </body>
    </html>
  );
}
