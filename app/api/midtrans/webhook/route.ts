import { NextResponse } from 'next/server';
import { createHash, timingSafeEqual } from 'crypto';
import { adminDb, type OrderRow } from '@/lib/supabase';
import { fulfillOrder, isPaidStatus } from '@/lib/orders';

export async function POST(req: Request) {
  try {
    const serverKey = process.env.MIDTRANS_SERVER_KEY;
    if (!serverKey) return NextResponse.json({ error: 'Midtrans belum dikonfigurasi.' }, { status: 503 });

    const n = (await req.json()) as Record<string, string>;
    const { order_id, status_code, gross_amount, signature_key, transaction_status, fraud_status } = n;
    console.log('[midtrans-webhook]', order_id ?? '-', transaction_status ?? '-');
    if (!order_id || !status_code || !gross_amount || !signature_key) {
      return NextResponse.json({ error: 'Payload tidak lengkap.' }, { status: 400 });
    }

    const expected = createHash('sha512')
      .update(`${order_id}${status_code}${gross_amount}${serverKey}`)
      .digest('hex');
    const a = Buffer.from(expected);
    const b = Buffer.from(signature_key.toLowerCase());
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      return NextResponse.json({ error: 'Signature tidak valid.' }, { status: 403 });
    }

    const db = adminDb();
    const { data, error } = await db.from('orders').select('*').eq('order_id', order_id).maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return NextResponse.json({ error: 'Order tidak ditemukan.' }, { status: 404 });
    const order = data as OrderRow;

    if (isPaidStatus(transaction_status, fraud_status)) {
      await fulfillOrder(db, order);
    } else if (['deny', 'cancel', 'expire'].includes(transaction_status) && order.status === 'pending') {
      await db
        .from('orders')
        .update({ status: transaction_status === 'expire' ? 'expired' : 'failed' })
        .eq('order_id', order_id)
        .eq('status', 'pending');
    }

    return NextResponse.json({ ok: true });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Webhook error.';
    console.error('[midtrans-webhook]', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
