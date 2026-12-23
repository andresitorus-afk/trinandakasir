import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import PosApp from './PosApp';
import { getVariant } from '@/lib/variants';

export function variantMetadata(variantParam: string): Metadata {
  const v = getVariant(variantParam);
  if (!v) return { title: 'Aplikasi Kasir' };
  return {
    title: `Kasir ${v.name} Offline`,
    description: `Aplikasi kasir offline TrinandaKasir varian ${v.name}: ${v.tagline}.`,
    manifest: `/manifest-${v.id}.webmanifest`,
  };
}

export default function PosShell({ variantParam }: { variantParam: string }) {
  const v = getVariant(variantParam);
  if (!v) notFound();
  return <PosApp variant={v.id} />;
}
