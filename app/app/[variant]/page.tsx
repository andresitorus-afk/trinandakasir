import type { Metadata } from 'next';
import PosShell, { variantMetadata } from '../../components/PosShell';

export async function generateMetadata({ params }: { params: Promise<{ variant: string }> }): Promise<Metadata> {
  const { variant } = await params;
  return variantMetadata(variant);
}

export default async function AndroidVariantPage({ params }: { params: Promise<{ variant: string }> }) {
  const { variant } = await params;
  return <PosShell variantParam={variant} />;
}
