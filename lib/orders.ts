import type { SupabaseClient } from '@supabase/supabase-js';
import type { LicenseRow, OrderRow } from './supabase';
import { adminDb } from './supabase';
import { generateLicenseKey } from './license';
import { getPlan } from './plans';
import { hasMidtrans, midtransTransactionStatus } from './midtrans';

export async function fulfillOrder(db: SupabaseClient, order: OrderRow): Promise<OrderRow> {
  if (order.license_key) return order;
  const plan = getPlan(order.plan_id);
  if (!plan) throw new Error(`Plan tidak dikenal: ${order.plan_id}`);

  const key = generateLicenseKey(order.variant as 'material' | 'bengkel' | 'apotek');
  const expiresAt = plan.durationDays
    ? new Date(Date.now() + plan.durationDays * 86400_000).toISOString()
    : null;

  const { error: licErr } = await db.from('licenses').insert({
    key,
    plan_id: plan.id,
    variant: order.variant,
    email: order.email,
    store_name: order.store_name,
    expires_at: expiresAt,
  });
  if (licErr) throw new Error(`Gagal membuat lisensi: ${licErr.message}`);

  const { data, error } = await db
    .from('orders')
    .update({ status: 'paid', license_key: key, paid_at: new Date().toISOString() })
    .eq('order_id', order.order_id)
    .select('*')
    .single();
  if (error) throw new Error(`Gagal memperbarui order: ${error.message}`);
  return data as OrderRow;
}

export function isPaidStatus(transactionStatus: string, fraudStatus?: string): boolean {
  if (transactionStatus === 'settlement') return true;
  if (transactionStatus === 'capture') return fraudStatus !== 'challenge' && fraudStatus !== 'deny';
  return false;
}

export async function syncOrderWithMidtrans(db: SupabaseClient, order: OrderRow): Promise<OrderRow> {
  if (order.status !== 'pending' || !hasMidtrans()) return order;
  try {
    const status = await midtransTransactionStatus(order.order_id);
    const ts = status.transaction_status ?? '';
    if (isPaidStatus(ts, status.fraud_status)) {
      return fulfillOrder(db, order);
    }
    if (['deny', 'cancel', 'expire'].includes(ts)) {
      const next = ts === 'expire' ? 'expired' : 'failed';
      const { data } = await db
        .from('orders')
        .update({ status: next })
        .eq('order_id', order.order_id)
        .eq('status', 'pending')
        .select('*')
        .maybeSingle();
      if (data) return data as OrderRow;
    }
  } catch (e) {
    // ponytail: status sync is best-effort; webhook remains the source of truth
    console.error('[midtrans-sync]', e instanceof Error ? e.message : e);
  }
  return order;
}

export async function getOrder(orderId: string): Promise<OrderRow | null> {
  const db = adminDb();
  const { data, error } = await db.from('orders').select('*').eq('order_id', orderId).maybeSingle();
  if (error) throw new Error(error.message);
  return (data as OrderRow) ?? null;
}

export type { LicenseRow };
