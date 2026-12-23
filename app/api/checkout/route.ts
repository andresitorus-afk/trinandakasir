import { NextResponse } from 'next/server';
import { adminDb } from '@/lib/supabase';
import { getPlan } from '@/lib/plans';
import { getVariant } from '@/lib/variants';
import { hasMidtrans, midtransSnap } from '@/lib/midtrans';

export async function POST(req: Request) {
  try {
    const b = (await req.json()) as Record<string, unknown>;
    const plan = getPlan(String(b.planId ?? ''));
    const variant = getVariant(String(b.variant ?? ''));
    const storeName = String(b.storeName ?? '').trim();
    const ownerName = String(b.ownerName ?? '').trim();
    const email = String(b.email ?? '').trim().toLowerCase();
    const whatsapp = String(b.whatsapp ?? '').trim();

    if (!plan || !variant) {
      return NextResponse.json({ error: 'Paket atau varian tidak valid.' }, { status: 400 });
    }
    if (!storeName || !ownerName || !whatsapp) {
      return NextResponse.json({ error: 'Lengkapi nama toko, nama pemilik, dan WhatsApp.' }, { status: 400 });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Email tidak valid.' }, { status: 400 });
    }
    if (!hasMidtrans()) {
      return NextResponse.json(
        { error: 'Midtrans belum dikonfigurasi. Isi MIDTRANS_SERVER_KEY dan NEXT_PUBLIC_MIDTRANS_CLIENT_KEY.' },
        { status: 503 },
      );
    }

    const db = adminDb();
    const orderId = `TRN-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

    const { error } = await db.from('orders').insert({
      order_id: orderId,
      plan_id: plan.id,
      variant: variant.id,
      store_name: storeName,
      owner_name: ownerName,
      email,
      whatsapp,
      amount: plan.price,
      status: 'pending',
    });
    if (error) throw new Error(`Gagal menyimpan order: ${error.message}`);

    const site = (process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin).replace(/\/$/, '');
    const snap = midtransSnap();
    (snap as unknown as { httpClient: { http_client: { defaults: { headers: { common: Record<string, string> } } } } })
      .httpClient.http_client.defaults.headers.common['X-Override-Notification'] = `${site}/api/midtrans/webhook`;
    const tx = await snap.createTransaction({
      transaction_details: { order_id: orderId, gross_amount: plan.price },
      item_details: [
        {
          id: plan.id,
          price: plan.price,
          quantity: 1,
          name: `TrinandaKasir ${variant.name} - ${plan.name}`,
        },
      ],
      customer_details: {
        first_name: ownerName.slice(0, 40),
        email,
        phone: whatsapp,
      },
      enabled_payments: ['qris', 'bca_va', 'bni_va', 'bri_va', 'permata_va', 'indomaret', 'alfamart'],
      callbacks: { finish: `${site}/account?order=${orderId}` },
      expiry: { unit: 'hours', duration: 24 },
    });

    return NextResponse.json({ token: tx.token, orderId, redirectUrl: tx.redirect_url });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Gagal membuat transaksi.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
