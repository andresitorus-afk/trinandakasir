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

export function midtransCore() {
  return new midtransClient.Core(config());
}

export function hasMidtrans(): boolean {
  return Boolean(process.env.MIDTRANS_SERVER_KEY);
}

export function snapScriptUrl(): string {
  return process.env.MIDTRANS_IS_PRODUCTION === 'true'
    ? 'https://app.midtrans.com/snap/snap.js'
    : 'https://app.sandbox.midtrans.com/snap/snap.js';
}
