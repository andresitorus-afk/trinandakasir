import type { Metadata } from 'next';
import { SiteFooter, SiteHeader } from '../components/Brand';
import AccountClient from './AccountClient';

export const metadata: Metadata = {
  title: 'Portal Pengelola',
};

export default function AccountPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-7xl px-4 py-8 md:px-6 md:py-12">
        <AccountClient />
      </main>
      <SiteFooter />
    </>
  );
}
