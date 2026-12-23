import type { Metadata } from 'next';
import { SiteFooter, SiteHeader } from '../components/Brand';
import LoginClient from './LoginClient';

export const metadata: Metadata = {
  title: 'Masuk Portal Pengelola',
};

export default function LoginPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-6xl px-4 py-10 md:px-6 md:py-16">
        <LoginClient />
      </main>
      <SiteFooter />
    </>
  );
}
