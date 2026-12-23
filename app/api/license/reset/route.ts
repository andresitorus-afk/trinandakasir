import { NextResponse } from 'next/server';
import { adminDb, type LicenseRow } from '@/lib/supabase';
import { normalizeKey } from '@/lib/license';

export async function POST(req: Request) {
  try {
    const auth = req.headers.get('authorization') ?? '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
    if (!token) return NextResponse.json({ error: 'Silakan masuk terlebih dahulu.' }, { status: 401 });

    const db = adminDb();
    const { data: userData, error: userErr } = await db.auth.getUser(token);
    if (userErr || !userData.user?.email) {
      return NextResponse.json({ error: 'Sesi tidak valid. Silakan login ulang.' }, { status: 401 });
    }

    const b = (await req.json()) as Record<string, string>;
    const key = normalizeKey(String(b.key ?? ''));
    const { data, error } = await db.from('licenses').select('*').eq('key', key).maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) return NextResponse.json({ error: 'Lisensi tidak ditemukan.' }, { status: 404 });
    const lic = data as LicenseRow;

    if (lic.email.toLowerCase() !== userData.user.email.toLowerCase()) {
      return NextResponse.json({ error: 'Lisensi ini tidak terdaftar pada akun Anda.' }, { status: 403 });
    }
    if (lic.reset_count >= 3) {
      return NextResponse.json(
        { error: 'Kuota reset hardware (3x) sudah habis. Hubungi teknisi via WhatsApp.' },
        { status: 429 },
      );
    }

    const { data: updated, error: upErr } = await db
      .from('licenses')
      .update({
        device_hash: null,
        device_name: null,
        bound_at: null,
        reset_count: lic.reset_count + 1,
      })
      .eq('key', key)
      .eq('reset_count', lic.reset_count)
      .select('*')
      .maybeSingle();
    if (upErr) throw new Error(upErr.message);
    if (!updated) return NextResponse.json({ error: 'Reset bentrok, coba lagi.' }, { status: 409 });

    return NextResponse.json({ license: updated });
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Reset gagal.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
