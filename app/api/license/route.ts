import { NextResponse } from 'next/server';
import { adminDb, type LicenseRow, type OrderRow } from '@/lib/supabase';
import { getOrder, syncOrderWithMidtrans } from '@/lib/orders';
import { normalizeKey } from '@/lib/license';

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const orderId = url.searchParams.get('order_id');
    const key = url.searchParams.get('key');

    if (orderId) {
      const db = adminDb();
      let order = await getOrder(orderId);
      if (!order) return NextResponse.json({ error: 'Order tidak ditemukan.' }, { status: 404 });
      order = await syncOrderWithMidtrans(db, order);
      return NextResponse.json({
        order: {
          order_id: order.order_id,
          status: order.status,
          license_key: order.license_key,
          plan_id: order.plan_id,
          variant: order.variant,
          store_name: order.store_name,
          amount: order.amount,
        },
      });
    }

    if (key) {
      const db = adminDb();
      const { data: license, error } = await db
        .from('licenses')
        .select('*')
        .eq('key', normalizeKey(key))
        .maybeSingle();
      if (error) throw new Error(error.message);
      if (!license) return NextResponse.json({ error: 'Lisensi tidak ditemukan.' }, { status: 404 });

      const lic = license as LicenseRow;
      const email = lic.email?.toLowerCase();
      let orders: OrderRow[] = [];
      if (email) {
        const { data } = await db
          .from('orders')
          .select('*')
          .ilike('email', email)
          .order('created_at', { ascending: false })
          .limit(20);
        orders = (data as OrderRow[]) ?? [];
      }
      return NextResponse.json({ license: lic, orders });
    }

    return NextResponse.json({ error: 'Sertakan parameter key atau order_id.' }, { status: 400 });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Gagal memuat data.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
