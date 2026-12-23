import fs from 'node:fs';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { createClient } = require('@supabase/supabase-js');

const env = {};
for (const line of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
  if (m) env[m[1]] = m[2];
}
const APP = process.argv[2] || 'https://trinandakasir-app.vercel.app';
const URL_DB = env.NEXT_PUBLIC_SUPABASE_URL;
const SERVER_KEY = env.MIDTRANS_SERVER_KEY;
const stamp = Date.now();
const email = `prod-e2e-${stamp}@trinanda.test`;
const password = 'Rahasia123!';
const admin = createClient(URL_DB, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
const results = [];
const check = (name, cond, extra = '') => {
  results.push({ name, ok: Boolean(cond) });
  console.log(`${cond ? 'PASS' : 'FAIL'} ${name}${cond ? '' : ' :: ' + extra}`);
};
const sign = (orderId, statusCode, gross) =>
  crypto.createHash('sha512').update(`${orderId}${statusCode}${gross}${SERVER_KEY}`).digest('hex');

async function api(path, opts = {}) {
  const r = await fetch(APP + path, { ...opts, headers: { 'content-type': 'application/json', ...(opts.headers || {}) } });
  let j = null;
  try { j = await r.json(); } catch {}
  return { status: r.status, json: j };
}

let userId = null;
async function cleanup() {
  try {
    await admin.from('licenses').delete().eq('email', email);
    await admin.from('orders').delete().eq('email', email);
    if (userId) await admin.auth.admin.deleteUser(userId);
  } catch (e) {
    console.error('cleanup warn:', e.message);
  }
}

try {
  const home = await fetch(APP + '/');
  const html = await home.text();
  check('production home 200 + footer', home.status === 200 && html.includes('POS powered by Trinanda'));

  const co = await api('/api/checkout', {
    method: 'POST',
    body: JSON.stringify({
      planId: 'perpetual',
      variant: 'bengkel',
      storeName: 'Bengkel Prod E2E',
      ownerName: 'Owner Prod',
      email,
      whatsapp: '08123456789',
    }),
  });
  check('prod checkout creates real Midtrans Snap', co.status === 200 && Boolean(co.json?.token) && String(co.json?.redirectUrl).includes('midtrans.com'), JSON.stringify(co));
  const orderId = co.json?.orderId;
  if (!orderId) throw new Error('no orderId');

  const wh = await api('/api/midtrans/webhook', {
    method: 'POST',
    body: JSON.stringify({
      order_id: orderId,
      status_code: '200',
      gross_amount: '499000.00',
      signature_key: sign(orderId, '200', '499000.00'),
      transaction_status: 'settlement',
      fraud_status: 'accept',
      payment_type: 'qris',
    }),
  });
  check('prod webhook settlement 200', wh.status === 200 && wh.json?.ok === true, JSON.stringify(wh));

  const lk = await api(`/api/license?order_id=${orderId}`);
  const key = lk.json?.order?.license_key;
  check('prod order paid, perpetual license issued (TRN8-BKS#)', lk.json?.order?.status === 'paid' && /^TRN8-BKS\d-\d{4}-[A-Z0-9]{4}$/.test(key || ''), JSON.stringify(lk));

  const { data: licRow } = await admin.from('licenses').select('*').eq('key', key).maybeSingle();
  check('perpetual license has no expiry', licRow && licRow.expires_at === null, JSON.stringify(licRow));

  const act = await api('/api/license/activate', { method: 'POST', body: JSON.stringify({ key, deviceHash: 'c'.repeat(64), deviceName: 'Prod E2E Terminal' }) });
  check('prod activate binds device', act.status === 200 && act.json?.license?.device_hash === 'c'.repeat(64), JSON.stringify(act));

  const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  userId = created.data?.user?.id ?? null;
  const anon = createClient(URL_DB, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  const li = await anon.auth.signInWithPassword({ email, password });
  if (li.error) throw new Error('signIn: ' + li.error.message);
  const token = li.data.session.access_token;

  const rs = await api('/api/license/reset', { method: 'POST', headers: { authorization: `Bearer ${token}` }, body: JSON.stringify({ key }) });
  check('prod reset with real session -> 200', rs.status === 200 && rs.json?.license?.reset_count === 1 && rs.json?.license?.device_hash === null, JSON.stringify(rs));

  const lookup = await api(`/api/license?key=${key}`);
  check('prod quick lookup returns license + invoice', lookup.status === 200 && lookup.json?.license?.key === key && lookup.json?.orders?.length === 1, JSON.stringify(lookup));

  const failed = results.filter((x) => !x.ok);
  console.log(`\n${results.length - failed.length}/${results.length} production checks passed`);
  process.exitCode = failed.length ? 1 : 0;
} catch (e) {
  console.error('PROD E2E FAILED:', e.message);
  process.exitCode = 1;
} finally {
  await cleanup();
  setTimeout(() => process.exit(process.exitCode || 0), 200);
}
