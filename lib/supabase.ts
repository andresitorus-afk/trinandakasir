import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export function hasSupabaseAdmin(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export function adminDb(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error('Supabase belum dikonfigurasi. Isi NEXT_PUBLIC_SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY.');
  }
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export interface OrderRow {
  order_id: string;
  plan_id: string;
  variant: string;
  store_name: string;
  owner_name: string;
  email: string;
  whatsapp: string;
  amount: number;
  status: 'pending' | 'paid' | 'failed' | 'expired';
  license_key: string | null;
  created_at: string;
  paid_at: string | null;
}

export interface LicenseRow {
  key: string;
  plan_id: string;
  variant: string;
  email: string;
  store_name: string;
  expires_at: string | null;
  max_devices: number;
  reset_count: number;
  device_hash: string | null;
  device_name: string | null;
  bound_at: string | null;
  created_at: string;
}
