import midtransClient from 'midtrans-client';

function config() {
  const serverKey = process.env.MIDTRANS_SERVER_KEY;
  if (!serverKey) {
    throw new Error('Midtrans belum dikonfigurasi. Isi MIDTRANS_SERVER_KEY.');
  }
  return {
    isProduction: process.env.MIDTRANS_IS_PRODUCTION === 'true',
    serverKey,
    clientKey: process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY || '',
  };
}

export function midtransSnap() {
  return new midtransClient.Snap(config());
}

export function hasMidtrans(): boolean {
  return Boolean(process.env.MIDTRANS_SERVER_KEY);
}

export function snapScriptUrl(): string {
  return process.env.MIDTRANS_IS_PRODUCTION === 'true'
    ? 'https://app.midtrans.com/snap/snap.js'
    : 'https://app.sandbox.midtrans.com/snap/snap.js';
}

export async function midtransTransactionStatus(
  orderId: string,
): Promise<{ transaction_status?: string; fraud_status?: string }> {
  const serverKey = process.env.MIDTRANS_SERVER_KEY;
  if (!serverKey) throw new Error('Midtrans belum dikonfigurasi.');
  const base =
    process.env.MIDTRANS_IS_PRODUCTION === 'true'
      ? 'https://api.midtrans.com'
      : 'https://api.sandbox.midtrans.com';
  const res = await fetch(`${base}/v2/${encodeURIComponent(orderId)}/status`, {
    headers: {
      accept: 'application/json',
      authorization: `Basic ${Buffer.from(`${serverKey}:`).toString('base64')}`,
    },
    cache: 'no-store',
  });
  const body = (await res.json().catch(() => null)) as {
    transaction_status?: string;
    fraud_status?: string;
  } | null;
  if (!res.ok || !body) throw new Error(`Midtrans status gagal (HTTP ${res.status}).`);
  return body;
}
