import { NextResponse } from 'next/server';
import { adminDb, type LicenseRow } from '@/lib/supabase';
import { isValidKeyFormat, normalizeKey } from '@/lib/license';

export async function POST(req: Request) {
  try {
    const b = (await req.json()) as Record<string, string>;
    const key = normalizeKey(String(b.key ?? ''));
    const deviceHash = String(b.deviceHash ?? '');
    const deviceName = String(b.deviceName ?? 'Perangkat').slice(0, 80);

    if (!isValidKeyFormat(key)) {
      return NextResponse.json({ error: 'Format kunci lisensi tidak valid (XXXX-XXXX-XXXX-XXXX).' }, { status: 400 });
    }
    if (!/^[a-f0-9]{64}$/i.test(deviceHash)) {
      return NextResponse.json({ error: 'Device hash tidak valid.' }, { status: 400 });
    }

    const db = adminDb();
    const { data, error } = await db.from('licenses').select('*').eq('key', key).maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return NextResponse.json({ error: 'Lisensi tidak ditemukan.' }, { status: 404 });
    const lic = data as LicenseRow;

    if (lic.expires_at && new Date(lic.expires_at).getTime() < Date.now()) {
      return NextResponse.json({ error: 'Lisensi sudah kedaluwarsa. Silakan perpanjang.' }, { status: 410 });
    }

    if (lic.device_hash && lic.device_hash !== deviceHash) {
      return NextResponse.json(
        { error: 'Lisensi sudah terikat pada perangkat lain. Reset hardware melalui Portal Pengelola (maks. 3x).' },
        { status: 409 },
      );
    }

    if (!lic.device_hash) {
      const { data: updated, error: upErr } = await db
        .from('licenses')
        .update({ device_hash: deviceHash, device_name: deviceName, bound_at: new Date().toISOString() })
        .eq('key', key)
        .is('device_hash', null)
        .select('*')
        .maybeSingle();
      if (upErr) throw new Error(upErr.message);
      if (!updated) {
        return NextResponse.json(
          { error: 'Lisensi baru saja terikat pada perangkat lain. Coba muat ulang.' },
          { status: 409 },
        );
      }
      return NextResponse.json({ license: updated });
    }

    return NextResponse.json({ license: lic });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Aktivasi gagal.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
