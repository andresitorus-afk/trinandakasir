import { randomInt } from 'crypto';
import type { VariantId } from './variants';

const CODE: Record<VariantId, string> = { material: 'MAT', bengkel: 'BKS', apotek: 'APT' };

export function generateLicenseKey(variant: VariantId): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const pick = (n: number) => Array.from({ length: n }, () => chars[randomInt(chars.length)]).join('');
  const digits = String(randomInt(1000, 10000));
  return `TRN8-${CODE[variant]}${randomInt(10)}-${digits}-${pick(4)}`;
}

export function normalizeKey(key: string): string {
  return key.trim().toUpperCase();
}

export function isValidKeyFormat(key: string): boolean {
  return /^TRN8-[A-Z]{3}\d-\d{4}-[A-Z0-9]{4}$/.test(normalizeKey(key));
}
